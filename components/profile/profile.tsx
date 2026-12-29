"use client";

import { useLocale, useTranslations } from "next-intl";
import { Suspense, useState } from "react";

import { LanguageSheet, languageName } from "@/components/layout/language-sheet";
import { profilesKey, useBirthProfiles } from "@/components/session/profiles";
import { useSession } from "@/components/session/session-provider";
import { IconButton, SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { MenuGroup, MenuTile } from "@/components/ui/misc";
import { BrandHeader } from "@/components/ui/night-sky";
import { ConfirmSheet } from "@/components/ui/sheet";
import { EmptyView, QueryView, SkeletonList } from "@/components/ui/states";
import { Link, useRouter } from "@/i18n/navigation";
import { deleteAccount } from "@/lib/auth";
import { deleteBirthProfile, type BirthProfile } from "@/lib/birth-profiles";
import { formatDob, formatTob } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { fetchApplicationStatus, fetchWalletBalance } from "@/lib/profile";
import { ADMIN_URL } from "@/lib/support";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { setQuery, useQuery } from "@/lib/use-query";

import { useLogOut } from "./log-out";

function AccountHeader({ me }: { me?: BirthProfile }) {
  const t = useTranslations();
  const { user } = useSession();
  const name = me?.name ?? t("profileYourAccount");
  const contact = user?.phone ? formatPhone(user.phone) : user?.email;
  return (
    <BrandHeader>
      <div className="page pt-3 pb-7 text-center">
        <div className="flex items-center">
          <IconButton
            href="/"
            icon="arrow_back_ios_new_rounded"
            size={18}
            label={t("commonBack")}
            className="bg-white/20 hover:bg-white/30 md:invisible"
          />
          <h1 className="t-app-bar flex-1">{t("profileTitle")}</h1>
          <span className="w-11" />
        </div>
        <div
          aria-hidden
          className="mx-auto mt-4 grid size-[92px] place-items-center rounded-full border-4 border-white/45 bg-accent-tint font-serif text-[38px] font-semibold text-accent"
        >
          {[...name][0]?.toUpperCase()}
        </div>
        <p className="t-screen-title mt-3">{name}</p>
        {contact && (
          <p className="t-caption-small mx-auto mt-2 w-fit max-w-full truncate rounded-pill border border-white/30 bg-white/15 px-3 py-1.5 font-semibold">
            {contact}
          </p>
        )}
      </div>
    </BrandHeader>
  );
}

function People({ people }: { people: BirthProfile[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const showError = useShowError();
  const { user } = useSession();
  const [removing, setRemoving] = useState<BirthProfile | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!removing || !user) return;
    setBusy(true);
    try {
      await deleteBirthProfile(removing.id);
      setQuery<BirthProfile[]>(profilesKey(user.id), (list) =>
        list?.filter((p) => p.id !== removing.id),
      );
      showToast(t("cartRemoved", { name: removing.name }));
    } catch (e) {
      showError(e);
    }
    setBusy(false);
    setRemoving(null);
  };

  if (people.length === 0) {
    return (
      <AppCard>
        <EmptyView title={t("profileNoOne")} message={t("profileNoOneBody")} />
      </AppCard>
    );
  }
  return (
    <>
      <ul className="divide-y divide-divider overflow-hidden rounded-card border border-border bg-surface shadow-soft">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-1 pr-2 hover:bg-accent-tint">
            <Link
              href={`/birth-profiles/${p.id}/edit`}
              className="min-w-0 flex-1 py-3 pl-4 -outline-offset-2"
            >
              <span className="flex items-center gap-2">
                <span className="t-body-strong truncate text-text-primary">
                  {p.name}
                </span>
                {p.isPrimary && (
                  <span className="t-caption-small rounded-chip bg-accent-soft px-1.5 py-px font-semibold text-accent">
                    {t("profileYou")}
                  </span>
                )}
              </span>
              <span className="t-caption-small mt-0.5 block text-text-secondary">
                {formatDob(p.dob, locale)} · {formatTob(p.tob, locale)}
                <br />
                {p.placeName}
              </span>
            </Link>
            <IconButton
              icon="edit_outlined"
              size={20}
              label={`${t("profileEdit")}: ${p.name}`}
              href={`/birth-profiles/${p.id}/edit`}
            />
            {/* Your own details can be changed, but not removed. */}
            {!p.isPrimary && (
              <IconButton
                icon="delete_outline"
                size={20}
                label={`${t("profileRemove")}: ${p.name}`}
                className="text-danger"
                onClick={() => setRemoving(p)}
              />
            )}
          </li>
        ))}
      </ul>
      <ConfirmSheet
        open={removing !== null}
        title={t("profileRemoveTitle", { name: removing?.name ?? "" })}
        body={t("profileRemoveBody")}
        confirmLabel={t("profileRemove")}
        danger
        busy={busy}
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}

export function Profile() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const showError = useShowError();
  const logOut = useLogOut();
  const { user, role } = useSession();
  const profiles = useBirthProfiles();
  const [language, setLanguage] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const id = user?.id;
  const balance = useQuery(id ? `wallet:${id}` : null, () =>
    fetchWalletBalance(id!),
  );
  const application = useQuery(id ? `pandit-status:${id}` : null, () =>
    fetchApplicationStatus(id!),
  );

  const removeAccount = async () => {
    setBusy(true);
    try {
      await deleteAccount();
      showToast(t("profileDeleted"));
      router.replace("/login");
    } catch (e) {
      showError(e);
    }
    setBusy(false);
    setDeleting(false);
  };

  return (
    <>
      <AccountHeader me={profiles.data?.find((p) => p.isPrimary)} />
      <div className="page grid grid-cols-1 gap-7 py-7 md:grid-cols-2">
        <div className="space-y-7">
          <section>
            <h2 className="t-eyebrow mb-2.5 px-1 text-text-secondary">
              {t("profileBirthProfiles")}
            </h2>
            <QueryView
              query={profiles}
              loading={<SkeletonList count={1} className="" itemClassName="h-24 rounded-card" />}
            >
              {(people) => <People people={people} />}
            </QueryView>
            <SecondaryButton
              className="mt-3.5"
              icon="person_add_alt_outlined"
              label={t("profileAddPerson")}
              href="/birth-profiles/new"
            />
          </section>
          <MenuGroup title={t("profilePanditSection")}>
            {role === "astrologer" ? (
              <MenuTile
                icon="dashboard_outlined"
                tint="bg-tile-butter text-icon-gold"
                title={t("profileDashboard")}
                href="/astrologer"
              />
            ) : (
              <MenuTile
                icon="temple_hindu_outlined"
                tint="bg-tile-butter text-icon-gold"
                title={t("profileBecomePandit")}
                trailingLabel={
                  application.data
                    ? t("panditStatusShort", { status: application.data })
                    : undefined
                }
                href="/profile/pandit"
              />
            )}
            {role === "admin" && (
              <MenuTile
                icon="admin_panel_settings_outlined"
                title={t("adminOpen")}
                href={ADMIN_URL}
              />
            )}
          </MenuGroup>
        </div>
        <div className="space-y-7">
          <MenuGroup title={t("profileApp")}>
            <MenuTile
              icon="translate"
              tint="bg-tile-blue text-icon-blue"
              title={t("languageTitle")}
              trailingLabel={languageName(locale)}
              onClick={() => setLanguage(true)}
            />
            <MenuTile
              icon="receipt_long_outlined"
              tint="bg-tile-butter text-icon-gold"
              title={t("storeMyOrders")}
              href="/store/orders"
            />
            <MenuTile
              icon="temple_hindu_outlined"
              tint="bg-tile-peach text-icon-gold"
              title={t("poojaMyBookings")}
              href="/pooja/bookings"
            />
            <MenuTile
              icon="support_agent_outlined"
              tint="bg-tile-peach text-accent"
              title={t("profileHelp")}
              href="/profile/help"
            />
            <MenuTile
              icon="description_outlined"
              title={t("profileTerms")}
              href="/profile/terms"
            />
            <MenuTile
              icon="privacy_tip_outlined"
              tint="bg-tile-green text-icon-green"
              title={t("profilePrivacy")}
              href="/profile/privacy"
            />
          </MenuGroup>
          <MenuGroup title={t("profileAccount")}>
            <MenuTile
              icon="logout"
              title={t("profileLogOut")}
              destructive
              onClick={() => void logOut()}
            />
            <MenuTile
              icon="delete_forever_outlined"
              title={t("profileDeleteAccount")}
              destructive
              onClick={() => setDeleting(true)}
            />
          </MenuGroup>
        </div>
      </div>
      <Suspense>
        <LanguageSheet open={language} onClose={() => setLanguage(false)} />
      </Suspense>
      <ConfirmSheet
        open={deleting}
        title={t("profileDeleteTitle")}
        body={
          <>
            <p>{t("profileDeleteBody")}</p>
            {!!balance.data && balance.data > 0 && (
              <p>
                {t("profileDeleteBalance", {
                  amount: formatMoney(balance.data),
                })}
              </p>
            )}
            <p className="mt-3">{t("profileDeleteFinal")}</p>
          </>
        }
        confirmLabel={t("profileDeleteAccount")}
        danger
        busy={busy}
        onConfirm={removeAccount}
        onClose={() => setDeleting(false)}
      />
    </>
  );
}
