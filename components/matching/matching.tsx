"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

import { PersonList } from "@/components/kundli/person-list";
import { TopBar } from "@/components/layout/top-bar";
import { useBirthProfiles } from "@/components/session/profiles";
import { Avatar } from "@/components/ui/avatar";
import { PrimaryButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { QueryView } from "@/components/ui/states";
import { expectPerson } from "@/lib/added-person";
import type { BirthProfile } from "@/lib/birth-profiles";
import { formatDob, formatTob } from "@/lib/dates";
import { matchForm, problemWith, ROLES, type Role } from "@/lib/matching";
import { showToast } from "@/lib/toast";

/** Pick, or add, the two people to compare. */
export function Matching() {
  const t = useTranslations();
  const lang = useLocale();
  const profiles = useBirthProfiles();
  const picked = matchForm.use();
  const [choosing, setChoosing] = useState<Role | null>(null);

  const pick = (role: Role, person: BirthProfile) => {
    const problem = problemWith(matchForm.get(), role, person);
    // Someone new is saved, but can't be matched without a birth time.
    if (problem) showToast(`${person.name}: ${t(problem)}`);
    else matchForm.set({ ...matchForm.get(), [role]: person });
  };
  return (
    <>
      <TopBar title={t("matchTitle")} narrow />
      <div className="page-narrow pt-2 pb-12">
        <div className="relative flex min-h-[150px] flex-col justify-center overflow-hidden rounded-card py-4 pr-[130px] pl-[18px] shadow-soft">
          <Image
            src="/images/banner_matching.webp"
            alt=""
            fill
            priority
            sizes="(min-width: 680px) 640px, 100vw"
            className="object-cover object-right"
          />
          <p className="t-eyebrow relative text-text-secondary">{t("matchEyebrow")}</p>
          <h2 className="t-section relative mt-1.5 text-text-primary">{t("matchHeading")}</h2>
        </div>
        <p className="t-caption mt-3.5 mb-4 text-text-secondary">{t("matchIntro")}</p>
        <QueryView query={profiles}>
          {(people) => {
            // Details may have changed, or someone been removed, since.
            const form = Object.fromEntries(
              ROLES.map((r) => [r, people.find((p) => p.id === picked[r]?.id && p.tob)]),
            ) as Partial<Record<Role, BirthProfile>>;
            return (
              <>
                {ROLES.map((role, i) => {
                  const p = form[role];
                  return (
                    <div key={role}>
                      {i > 0 && (
                        <span className="mx-auto my-1.5 grid size-[52px] place-items-center rounded-full border-[3px] border-surface bg-tile-pink shadow-soft">
                          <Image src="/images/ic_matching.png" alt="" width={34} height={34} />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setChoosing(role)}
                        className="pressable flex w-full items-center gap-3 rounded-card border border-border bg-surface p-4 text-left shadow-soft hover:shadow-card"
                      >
                        <Avatar size={52} />
                        <span className="min-w-0 flex-1">
                          <span className="t-eyebrow block text-text-secondary">
                            {t("matchRole", { role })}
                          </span>
                          <span
                            className={
                              p
                                ? "block truncate font-serif text-[18px] font-semibold text-text-primary"
                                : "t-card-title block truncate text-accent"
                            }
                          >
                            {p?.name ?? t("matchChoose")}
                          </span>
                          {p && (
                            <span className="t-caption-small block text-text-secondary">
                              {`${formatDob(p.dob, lang)} · ${formatTob(p.tob, lang)}`}
                            </span>
                          )}
                        </span>
                        <Icon name="chevron_right" className="text-text-tertiary" />
                      </button>
                    </div>
                  );
                })}
                <PrimaryButton
                  className="mt-6"
                  label={t("matchCheck")}
                  trailingIcon="favorite_rounded"
                  disabled={!form.groom || !form.bride}
                  href={
                    form.groom && form.bride
                      ? `/matching/result?groom=${form.groom.id}&bride=${form.bride.id}`
                      : undefined
                  }
                />
                <Sheet
                  open={choosing !== null}
                  onClose={() => setChoosing(null)}
                  title={choosing ? t("matchRole", { role: choosing }) : undefined}
                >
                  {choosing && (
                    <PersonList
                      people={people}
                      selectedId={form[choosing]?.id}
                      problemWith={(p) => {
                        const problem = problemWith(form, choosing, p);
                        return problem && t(problem);
                      }}
                      onPick={(p) => {
                        pick(choosing, p);
                        setChoosing(null);
                      }}
                      addLabel={t("matchNewDetails")}
                      addNext="/matching"
                      onAdd={() => expectPerson("/matching", (p) => pick(choosing, p))}
                    />
                  )}
                </Sheet>
              </>
            );
          }}
        </QueryView>
      </div>
    </>
  );
}

