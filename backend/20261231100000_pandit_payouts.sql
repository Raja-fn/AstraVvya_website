-- Pandit payouts: the 70/30 split and the details needed to pay a pandit.
--
-- Written for the website, but this belongs in the app's
-- supabase/migrations folder: both use the same database.
--
-- * Every paid chat and pooja is split: 30% company, 70% pandit. The share is
--   saved on each chat and booking when it is made, so changing it later never
--   changes past earnings. To change it, set company_commission_percent in
--   app_config; without that it is 30.
-- * Store orders are the company's own sales, so they have no pandit share.
-- * Premium minutes keep their fixed pay (premium_pandit_pay_paise): the user
--   pays a subscription, not the pandit's rate.
-- * A pandit can't be approved until their bank, PAN and Aadhaar details are in.

-- ------------------------------------------------------------------- split

create function public.company_commission_percent()
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select least(greatest(public.config_int('company_commission_percent', 30), 0), 100)::smallint
$$;

revoke all on function public.company_commission_percent() from public, anon, authenticated;
grant execute on function public.company_commission_percent() to service_role;

-- Chats made before this keep what the pandit was promised: the full rate.
alter table public.consultations
  add column commission_percent smallint not null default 0
    check (commission_percent between 0 and 100);
alter table public.consultations
  alter column commission_percent set default public.company_commission_percent();

-- charge_consultation_minute adds the full rate to payout_paise. Working it
-- out from the total instead means paise lost to rounding never add up.
create function public.split_consultation_payout()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.billing in ('wallet', 'pass', 'free') then
    new.payout_paise := new.billed_paise * (100 - new.commission_percent) / 100;
  end if;
  return new;
end;
$$;

revoke all on function public.split_consultation_payout() from public, anon, authenticated;

create trigger consultations_split_payout
  before update of billed_paise on public.consultations
  for each row execute function public.split_consultation_payout();

-- Pooja bookings had no pandit share at all, so earlier ones get 70% too.
alter table public.pooja_bookings
  add column commission_percent smallint not null default 30
    check (commission_percent between 0 and 100);
alter table public.pooja_bookings
  alter column commission_percent set default public.company_commission_percent();
alter table public.pooja_bookings
  add column payout_paise bigint
    generated always as (price_paise * (100 - commission_percent) / 100) stored;

-- Every payment and how it is split. Admins only.
create view public.admin_payment_splits
with (security_invoker = true) as
select 'chat' as kind, c.id, c.started_at as paid_at, c.astrologer_id,
       a.display_name as pandit, c.status::text as status,
       c.billed_paise as total_paise,
       c.billed_paise - c.payout_paise as company_paise,
       c.payout_paise as pandit_paise
  from public.consultations c
  left join public.astrologers a on a.id = c.astrologer_id
  where c.billed_paise > 0 and public.is_admin()
union all
select 'pooja', b.id, b.paid_at, b.astrologer_id, a.display_name, b.status::text,
       b.price_paise, b.price_paise - b.payout_paise, b.payout_paise
  from public.pooja_bookings b
  left join public.astrologers a on a.id = b.astrologer_id
  where b.status in ('paid', 'confirmed', 'completed') and public.is_admin()
union all
select 'store', o.id, o.paid_at, null, null, o.status::text,
       o.total_paise, o.total_paise, 0
  from public.store_orders o
  where o.status::text in ('paid', 'shipped', 'delivered') and public.is_admin();

revoke all on public.admin_payment_splits from public, anon, authenticated;
grant select on public.admin_payment_splits to authenticated;

-- ---------------------------------------------------------- payout details

-- Where to pay a pandit. Only admins can read this table; the pandit sees a
-- masked copy through my_payout_details. Only the last 4 digits of the Aadhaar
-- number are kept: storing the whole number needs a licensed Aadhaar vault.
create table public.pandit_payout_details (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  account_holder text not null check (char_length(btrim(account_holder)) between 2 and 100),
  account_number text not null check (account_number ~ '^[0-9]{9,18}$'),
  ifsc           text not null check (ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  pan            text not null check (pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
  aadhaar_last4  text not null check (aadhaar_last4 ~ '^[0-9]{4}$'),
  created_at     timestamptz not null default now(),
  -- Check a changed account with the pandit by phone before paying into it.
  updated_at     timestamptz not null default now()
);

alter table public.pandit_payout_details enable row level security;

revoke all on public.pandit_payout_details from public, anon, authenticated;
grant select on public.pandit_payout_details to authenticated;
grant select, insert, update, delete on public.pandit_payout_details to service_role;

create policy "Admins read payout details"
  on public.pandit_payout_details for select to authenticated
  using ((select public.is_admin()));

create function public.save_payout_details(
  p_account_holder text,
  p_account_number text,
  p_ifsc           text,
  p_pan            text,
  p_aadhaar_last4  text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = 'insufficient_privilege';
  end if;
  insert into public.pandit_payout_details
    (user_id, account_holder, account_number, ifsc, pan, aadhaar_last4)
  values
    (auth.uid(), btrim(p_account_holder), p_account_number, upper(p_ifsc), upper(p_pan), p_aadhaar_last4)
  on conflict (user_id) do update set
    account_holder = excluded.account_holder,
    account_number = excluded.account_number,
    ifsc           = excluded.ifsc,
    pan            = excluded.pan,
    aadhaar_last4  = excluded.aadhaar_last4,
    updated_at     = now();
end;
$$;

revoke all on function public.save_payout_details(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.save_payout_details(text, text, text, text, text) to authenticated;

-- The caller's own details, masked. No row when they haven't added any.
create function public.my_payout_details()
returns table (account_holder text, account_last4 text, ifsc text, pan_masked text, aadhaar_last4 text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.account_holder, right(d.account_number, 4), d.ifsc,
         'XXXXX' || right(d.pan, 5), d.aadhaar_last4
    from public.pandit_payout_details d
    where d.user_id = auth.uid()
$$;

revoke all on function public.my_payout_details() from public, anon, authenticated;
grant execute on function public.my_payout_details() to authenticated;

create function public.pandit_needs_payout_details()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.pandit_payout_details d where d.user_id = new.user_id) then
    raise exception 'The pandit has to add bank, PAN and Aadhaar details first'
      using errcode = 'check_violation', hint = 'payout_details_required';
  end if;
  return new;
end;
$$;

revoke all on function public.pandit_needs_payout_details() from public, anon, authenticated;

create trigger pandit_applications_need_payout_details
  before update of status on public.pandit_applications
  for each row
  when (new.status = 'approved' and old.status is distinct from 'approved')
  execute function public.pandit_needs_payout_details();
