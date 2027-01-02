-- Part payment for poojas at home, and cash on delivery in the store.
--
-- Run after 20261231100000_pandit_payouts.sql. Like that file, it belongs in
-- the app's supabase/migrations folder too. No server function changes: they
-- already charge the amount the database returns.
--
-- * A pooja at home: the company's share (30%) is paid online when booking, and
--   the rest to the pandit after the pooja. So the pandit already has their 70%
--   and nothing is left to transfer. Online and temple poojas are paid in full.
-- * Store orders up to store_cod_max_paise (₹2,000) can be paid on delivery.
--   Set it to 0 in app_config to turn this off.

-- ------------------------------------------------------- poojas: part payment

-- What is paid online when booking.
create function public.pooja_advance(p_kind text, p_price bigint, p_percent integer)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select case
    when p_kind = 'home' and p_percent between 1 and 99
      then p_price - p_price * (100 - p_percent) / 100
    else p_price
  end
$$;

revoke all on function public.pooja_advance(text, bigint, integer) from public, anon, authenticated;

-- Readable as a column of pooja_packages: select=advance_paise.
create function public.advance_paise(p public.pooja_packages)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select public.pooja_advance(p.kind, p.price_paise, public.company_commission_percent())
$$;

revoke all on function public.advance_paise(public.pooja_packages) from public;
grant execute on function public.advance_paise(public.pooja_packages) to anon, authenticated, service_role;

-- Bookings made before this were paid in full.
alter table public.pooja_bookings
  add column advance_paise bigint check (advance_paise > 0 and advance_paise <= price_paise);
update public.pooja_bookings set advance_paise = price_paise;
alter table public.pooja_bookings alter column advance_paise set not null;

create function public.set_pooja_advance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.advance_paise := public.pooja_advance(new.kind, new.price_paise, new.commission_percent);
  return new;
end;
$$;

revoke all on function public.set_pooja_advance() from public, anon, authenticated;

create trigger pooja_bookings_advance
  before insert on public.pooja_bookings
  for each row execute function public.set_pooja_advance();

-- As before, but asks for the advance instead of the whole price.
create or replace function public.create_pooja_booking(
  p_package_id   uuid,
  p_scheduled_at timestamptz,
  p_devotee_name text,
  p_phone        text,
  p_gotra        text default null,
  p_notes        text default null,
  p_address_id   uuid default null
)
returns table (booking_id uuid, amount_paise bigint, title text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user    uuid := auth.uid();
  v_package public.pooja_packages;
  v_address jsonb;
  v_booking uuid;
  v_due     bigint;
begin
  if v_user is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;

  select p.* into v_package from public.pooja_packages p
    left join public.astrologers a on a.id = p.astrologer_id
    where p.id = p_package_id and p.status = 'approved' and p.is_active
      and (p.astrologer_id is null or a.is_verified);
  if v_package.id is null then
    raise exception 'This pooja is not available'
      using errcode = 'check_violation', hint = 'unknown_package';
  end if;
  if v_package.astrologer_id = v_user then
    raise exception 'You cannot book your own pooja'
      using errcode = 'check_violation', hint = 'own_package';
  end if;

  if p_scheduled_at is null
     or p_scheduled_at < now() + interval '3 hours'
     or p_scheduled_at > now() + interval '180 days' then
    raise exception 'Pick a time at least 3 hours from now'
      using errcode = 'check_violation', hint = 'bad_time';
  end if;

  if char_length(btrim(coalesce(p_devotee_name, ''))) not between 2 and 80
     or coalesce(p_phone, '') !~ '^\+?[0-9]{10,15}$'
     or char_length(coalesce(p_gotra, '')) > 60
     or char_length(coalesce(p_notes, '')) > 500 then
    raise exception 'Check the devotee details'
      using errcode = 'check_violation', hint = 'bad_details';
  end if;

  if v_package.kind = 'home' then
    select jsonb_build_object(
             'name', a.name, 'phone', a.phone, 'line1', a.line1, 'line2', a.line2,
             'city', a.city, 'state', a.state, 'pincode', a.pincode)
      into v_address
      from public.user_addresses a
      where a.id = p_address_id and a.user_id = v_user;
    if v_address is null then
      raise exception 'Choose an address for the pooja at home'
        using errcode = 'check_violation', hint = 'bad_address';
    end if;
  end if;

  insert into public.pooja_bookings (
    user_id, package_id, astrologer_id, kind, title, temple_name, temple_city,
    price_paise, scheduled_at, address, devotee_name, gotra, phone, notes)
  values (
    v_user, v_package.id, v_package.astrologer_id, v_package.kind, v_package.title,
    v_package.temple_name, v_package.temple_city, v_package.price_paise,
    p_scheduled_at, v_address, btrim(p_devotee_name), nullif(btrim(p_gotra), ''),
    p_phone, nullif(btrim(p_notes), ''))
  returning id, advance_paise into v_booking, v_due;

  return query select v_booking, v_due, v_package.title;
end;
$$;

-- As before, but the payment has to match the advance.
create or replace function public.pay_pooja_booking(
  p_order_id     text,
  p_payment_id   text,
  p_amount_paise bigint
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.pooja_bookings;
begin
  select * into v_booking from public.pooja_bookings
    where gateway_order_id = p_order_id
    for update;
  if v_booking.id is null then
    return 'not_pooja';
  end if;

  if v_booking.gateway_payment_id is not null then
    if v_booking.gateway_payment_id = p_payment_id then
      return 'already_paid';
    end if;
    raise exception 'Booking already paid by another payment'
      using errcode = 'unique_violation';
  end if;

  if p_amount_paise <> v_booking.advance_paise then
    raise exception 'Paid amount does not match the booking'
      using errcode = 'check_violation';
  end if;

  -- A late payment for an attempt that failed still counts.
  update public.pooja_bookings
    set status = 'paid', gateway_payment_id = p_payment_id, paid_at = now()
    where id = v_booking.id;
  return 'paid';
end;
$$;

-- --------------------------------------------------- store: cash on delivery

alter table public.store_orders drop constraint store_orders_payment_gateway_check;
alter table public.store_orders add constraint store_orders_payment_gateway_check
  check (payment_gateway in ('razorpay', 'cashfree', 'cod'));

insert into public.app_config (key, value) values ('store_cod_max_paise', '200000')
on conflict (key) do nothing;

-- Places an order to be paid on delivery. It gets the status 'paid', which
-- customers see as "Confirmed"; payment_gateway 'cod' says cash is still due,
-- and paid_at stays empty until it's delivered.
create function public.place_cod_order(p_items jsonb, p_address_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order uuid;
  v_total bigint;
begin
  select o.order_id, o.total_paise into v_order, v_total
    from public.create_store_order(p_items, p_address_id) o;
  if v_total > public.config_int('store_cod_max_paise', 0) then
    raise exception 'This order is too large for cash on delivery'
      using errcode = 'check_violation', hint = 'cod_limit';
  end if;
  -- One person can't fill the order book without paying.
  perform pg_advisory_xact_lock(hashtext('cod:' || auth.uid()::text));
  if (select count(*) from public.store_orders
      where user_id = auth.uid() and payment_gateway = 'cod' and status in ('paid', 'shipped')) >= 3 then
    raise exception 'Too many unpaid orders'
      using errcode = 'check_violation', hint = 'cod_open_orders';
  end if;

  update public.store_orders set status = 'paid', payment_gateway = 'cod' where id = v_order;
  update public.store_products p
    set stock = greatest(p.stock - i.quantity, 0)
    from public.store_order_items i
    where i.order_id = v_order and i.product_id = p.id and p.stock is not null;
  return v_order;
end;
$$;

revoke all on function public.place_cod_order(jsonb, uuid) from public, anon, authenticated;
grant execute on function public.place_cod_order(jsonb, uuid) to authenticated;

create function public.cod_order_delivered()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.paid_at := coalesce(new.paid_at, now());
  return new;
end;
$$;

revoke all on function public.cod_order_delivered() from public, anon, authenticated;

create trigger store_orders_cod_delivered
  before update of status on public.store_orders
  for each row
  when (new.payment_gateway = 'cod' and new.status = 'delivered' and old.status <> 'delivered')
  execute function public.cod_order_delivered();

-- ------------------------------------------------------------------- splits

-- As before, plus what came in online, what was paid in cash, and what the
-- company still has to send the pandit.
create or replace view public.admin_payment_splits
with (security_invoker = true) as
select 'chat' as kind, c.id, c.started_at as paid_at, c.astrologer_id,
       a.display_name as pandit, c.status::text as status,
       c.billed_paise as total_paise,
       c.billed_paise - c.payout_paise as company_paise,
       c.payout_paise as pandit_paise,
       c.billed_paise as online_paise,
       0::bigint as cash_paise,
       c.payout_paise as owed_to_pandit_paise
  from public.consultations c
  left join public.astrologers a on a.id = c.astrologer_id
  where c.billed_paise > 0 and public.is_admin()
union all
select 'pooja', b.id, b.paid_at, b.astrologer_id, a.display_name, b.status::text,
       b.price_paise, b.price_paise - b.payout_paise, b.payout_paise,
       b.advance_paise, b.price_paise - b.advance_paise,
       greatest(b.payout_paise - (b.price_paise - b.advance_paise), 0)
  from public.pooja_bookings b
  left join public.astrologers a on a.id = b.astrologer_id
  where b.status in ('paid', 'confirmed', 'completed') and public.is_admin()
union all
select 'store', o.id, o.paid_at, null, null, o.status::text,
       o.total_paise, o.total_paise, 0,
       case when o.payment_gateway = 'cod' then 0 else o.total_paise end,
       case when o.payment_gateway = 'cod' then o.total_paise else 0 end, 0
  from public.store_orders o
  where o.status::text in ('paid', 'shipped', 'delivered')
    and o.paid_at is not null and public.is_admin();
