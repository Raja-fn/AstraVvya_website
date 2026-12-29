"use client";

import { useState, type ReactNode } from "react";

import { BottomNavBar } from "@/components/layout/bottom-nav";
import { TopBar } from "@/components/layout/top-bar";
import { Avatar } from "@/components/ui/avatar";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  GoldButton,
  GradientPill,
  IconButton,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { AppChip, FilterChipRow } from "@/components/ui/chips";
import {
  AppCheckbox,
  AppSelect,
  AppTextArea,
  AppTextField,
} from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import {
  InfoBanner,
  MenuGroup,
  MenuTile,
  Pill,
  SectionHeader,
  StatusBanner,
  StepProgress,
  WalletChip,
} from "@/components/ui/misc";
import { BrandHeader, OrbitRings } from "@/components/ui/night-sky";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import {
  EmptyView,
  ErrorView,
  LoadingView,
  SkeletonList,
} from "@/components/ui/states";
import { UnderlineTabs } from "@/components/ui/tabs";
import { ZodiacIcon } from "@/components/ui/zodiac-icon";
import { formatMoney, perMinute } from "@/lib/money";
import { showToast } from "@/lib/toast";

const COLOURS = [
  ["accent", "bg-accent"],
  ["accentLight", "bg-accent-light"],
  ["accentBright", "bg-accent-bright"],
  ["accentSoft", "bg-accent-soft"],
  ["night", "bg-night"],
  ["ink", "bg-ink"],
  ["gold", "bg-gold"],
  ["goldDeep", "bg-gold-deep"],
  ["background", "bg-background"],
  ["border", "bg-border"],
  ["borderInput", "bg-border-input"],
  ["textPrimary", "bg-text-primary"],
  ["textBody", "bg-text-body"],
  ["textSecondary", "bg-text-secondary"],
  ["success", "bg-success"],
  ["successSoft", "bg-success-soft"],
  ["online", "bg-online"],
  ["busy", "bg-busy"],
  ["danger", "bg-danger"],
  ["verified", "bg-verified"],
  ["warningBg", "bg-warning-bg"],
  ["chatBackground", "bg-chat-background"],
  ["accentGradient", "bg-accent-gradient"],
  ["headerGradient", "bg-header-gradient"],
  ["nightCard", "bg-night-card"],
  ["goldGradient", "bg-gold-gradient"],
] as const;

const CHIPS = ["All", "Love", "Career", "Marriage", "Tarot", "Health"];
const PACKS = [
  [10000, 0],
  [20000, 5],
  [50000, 10],
  [100000, 15],
  [200000, 20],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3.5">
      <h2 className="t-section text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

/** Every shared component and its states, like the app's gallery screen. */
export function Gallery() {
  const [chip, setChip] = useState(0);
  const [tab, setTab] = useState(0);
  const [scrollTab, setScrollTab] = useState(1);
  const [nav, setNav] = useState(0);
  const [pack, setPack] = useState(2);
  const [checked, setChecked] = useState(true);
  const [loading, setLoading] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <TopBar
        title="Component gallery"
        actions={
          <>
            <WalletChip balancePaise={125050} />
            <IconButton icon="notifications_none" label="Notifications" />
          </>
        }
      />
      <div className="page grid grid-cols-1 gap-7 pt-5 pb-24 *:min-w-0 lg:grid-cols-2 lg:gap-x-10">
        <Section title="Colours">
          <ul className="flex flex-wrap gap-2">
            {COLOURS.map(([name, look]) => (
              <li key={name} className="w-[76px]">
                <div
                  className={`h-10 rounded-chip border border-border ${look}`}
                />
                <p className="t-caption-small mt-1 truncate text-text-secondary">
                  {name}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Typography">
          <div className="space-y-1 text-text-primary">
            <p className="t-display">Display</p>
            <p className="t-screen-title">Enter your birth details</p>
            <p className="t-app-bar">App bar title</p>
            <p className="t-section">Section heading</p>
            <p className="t-eyebrow text-text-secondary">Online now</p>
            <p className="t-card-title">Card title</p>
            <p className="t-body text-text-body">
              Body. Today brings clarity in matters of work.
            </p>
            <p className="t-body-strong">Body strong</p>
            <p className="t-caption text-text-secondary">Caption</p>
            <p className="t-caption-small text-text-secondary">Caption small</p>
            <p className="t-price text-accent">{formatMoney(179900)}</p>
            <p className="t-label">Input label</p>
          </div>
        </Section>

        <Section title="Buttons">
          <PrimaryButton label="Continue" />
          <PrimaryButton label="Send code" trailingIcon="arrow_forward_rounded" />
          <PrimaryButton
            label="Proceed to pay ₹500"
            isLoading={loading}
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 2000);
            }}
          />
          <PrimaryButton label="Disabled" disabled />
          <GoldButton label="Get Premium" icon="workspace_premium" />
          <SecondaryButton label="Download PDF" icon="download_outlined" />
          <SecondaryButton
            label="Ask a question about this chart"
            tone="accent"
          />
          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton label="Chat" tone="success" compact expand={false} />
            <SecondaryButton label="Wait 5m" compact expand={false} disabled />
            <SecondaryButton label="End chat" tone="danger" compact expand={false} />
            <SecondaryButton label="Apply" tone="accent" compact expand={false} />
            <GradientPill label="Chat" />
            <TextButton label="Change number" icon="edit_outlined" />
          </div>
        </Section>

        <Section title="Inputs">
          <AppTextField label="Full name" placeholder="e.g. Priya Sharma" />
          <AppTextField label="Date of birth" type="date" />
          <AppTextField
            aria-label="Search astrologers"
            placeholder="Search astrologers"
            prefixIcon="search"
          />
          <AppTextField
            label="Phone number"
            defaultValue="98765"
            error="Enter a valid 10-digit number"
          />
          <AppTextField label="Disabled" defaultValue="Read only" disabled />
          <AppSelect label="Gender">
            <option>Female</option>
            <option>Male</option>
          </AppSelect>
          <AppTextArea label="Note" placeholder="Anything we should know?" />
          <AppCheckbox
            label="I don't know my exact birth time"
            checked={checked}
            onChange={setChecked}
          />
        </Section>

        <Section title="Chips, pills and tabs">
          <FilterChipRow
            labels={CHIPS}
            selectedIndex={chip}
            onSelected={setChip}
            leading={
              <AppChip
                label="Filter"
                icon="tune"
                selected={false}
                onClick={() => {}}
              />
            }
          />
          <div className="flex flex-wrap gap-2">
            <Pill>Accent</Pill>
            <Pill tone="success" icon="check_circle">
              Paid
            </Pill>
            <Pill tone="danger">Declined</Pill>
            <Pill tone="warning">Waiting</Pill>
            <Pill tone="muted">Ended</Pill>
            <Pill tone="gold" icon="workspace_premium">
              Premium
            </Pill>
          </div>
          <UnderlineTabs
            label="Period"
            labels={["Today", "Tomorrow", "Weekly", "Yearly"]}
            selectedIndex={tab}
            onChange={setTab}
          />
          <UnderlineTabs
            label="Kundli"
            labels={["Basic", "Charts", "Planets", "Dasha", "Dosha"]}
            selectedIndex={scrollTab}
            onChange={setScrollTab}
            scrollable
          />
        </Section>

        <Section title="Cards">
          <AppCard>
            <p className="t-card-title text-text-primary">Aries · Today</p>
            <p className="t-caption mt-1 text-text-secondary">28 Nov 2026</p>
            <p className="mt-2">
              A steady day for finances. Avoid hasty decisions after sunset and
              make time for family.
            </p>
          </AppCard>
          <div className="grid grid-cols-3 gap-2">
            {PACKS.map(([paise, extra], i) => (
              <AppCard
                key={paise}
                selected={i === pack}
                onClick={() => setPack(i)}
              >
                <span className="t-card-title block text-center text-text-primary">
                  {formatMoney(paise)}
                </span>
                {extra > 0 && (
                  <span className="t-caption-small block text-center text-success">
                    +{extra}% extra
                  </span>
                )}
              </AppCard>
            ))}
          </div>
          <AppCard className="flex items-start gap-3">
            <div className="text-center">
              <Avatar size={64} status="online" />
              <p className="t-caption-small mt-1.5 text-text-secondary">
                ★ 4.8 · 12k
              </p>
            </div>
            <div className="min-w-0 flex-1">
              <p className="t-card-title flex items-center gap-1 text-text-primary">
                <span className="truncate">Acharya Rakesh</span>
                <Icon
                  name="verified"
                  size={16}
                  className="text-verified"
                  label="Verified"
                />
              </p>
              <p className="t-caption text-text-secondary">
                Vedic, Prashna, Vastu
              </p>
              <p className="t-caption text-text-secondary">Hindi, English</p>
              <p className="t-body-strong mt-1 text-text-primary">
                {perMinute(2500, "en")}
              </p>
            </div>
            <SecondaryButton label="Chat" tone="success" compact expand={false} />
          </AppCard>
        </Section>

        <Section title="Avatars, logo and signs">
          <div className="flex flex-wrap items-end gap-4">
            <Avatar size={56} status="online" label="Placeholder" />
            <Avatar size={48} status="busy" />
            <Avatar size={40} status="offline" />
            <Avatar size={32} />
            <BrandLogo size={56} />
          </div>
          <div className="flex flex-wrap gap-3 text-accent">
            {Array.from({ length: 12 }, (_, i) => (
              <ZodiacIcon key={i} sign={i + 1} />
            ))}
          </div>
        </Section>

        <Section title="Banners and progress">
          <StatusBanner
            message="Balance ₹40 · about 2 min left"
            actionLabel="Recharge"
          />
          <StatusBanner message="Edge-to-edge variant" edgeToEdge />
          <InfoBanner>Use the code from the latest SMS.</InfoBanner>
          <StepProgress step={2} total={3} />
          <div className="flex flex-wrap gap-3">
            <WalletChip balancePaise={125050} />
            <WalletChip balancePaise={4000} />
            <WalletChip balancePaise={null} />
          </div>
        </Section>

        <Section title="Menu and section header">
          <SectionHeader
            eyebrow="For your sign"
            title="Today's horoscope"
            href="/horoscope"
          />
          <MenuGroup title="Account">
            <MenuTile
              icon="translate_rounded"
              title="Language"
              subtitle="English"
            />
            <MenuTile icon="logout" title="Log out" destructive />
          </MenuGroup>
        </Section>

        <Section title="Sheets and messages">
          <SecondaryButton label="Open sheet" onClick={() => setSheet(true)} />
          <SecondaryButton
            label="Ask to confirm"
            onClick={() => setConfirm(true)}
          />
          <SecondaryButton
            label="Show message"
            onClick={() =>
              showToast("Rudraksha mala removed", {
                action: { label: "Undo", run: () => {} },
              })
            }
          />
          <Sheet
            open={sheet}
            onClose={() => setSheet(false)}
            title="Bottom sheet"
          >
            <p>Slides up on phones; a centred dialog on larger screens.</p>
          </Sheet>
          <ConfirmSheet
            open={confirm}
            title="End this chat?"
            body="Minutes that have started aren't refunded."
            confirmLabel="End chat"
            danger
            onConfirm={() => setConfirm(false)}
            onClose={() => setConfirm(false)}
          />
        </Section>

        <Section title="State views">
          <AppCard>
            <LoadingView message="Loading chart…" />
          </AppCard>
          <AppCard>
            <EmptyView
              title="No transactions yet"
              message="Recharges and chat charges will show here."
              actionLabel="Add money"
            />
          </AppCard>
          <AppCard>
            <ErrorView error={new Error("x")} onRetry={() => {}} />
          </AppCard>
          <SkeletonList
            count={2}
            className="grid gap-3"
            itemClassName="h-16 rounded-card"
          />
        </Section>

        <Section title="Night header and bottom bar">
          <BrandHeader>
            <div className="flex h-44 items-center justify-between px-5">
              <p className="t-display">Namaste</p>
              <OrbitRings size={160} />
            </div>
          </BrandHeader>
          <div
            className="pt-4"
            onClickCapture={(e) => {
              const li = (e.target as HTMLElement).closest("li");
              if (!li?.parentElement) return;
              e.preventDefault();
              e.stopPropagation();
              setNav([...li.parentElement.children].indexOf(li));
            }}
          >
            <BottomNavBar current={nav} />
          </div>
        </Section>
      </div>
    </>
  );
}
