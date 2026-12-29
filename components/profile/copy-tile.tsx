"use client";

import { useTranslations } from "next-intl";

import { IconButton } from "@/components/ui/buttons";
import { Icon, type IconName } from "@/components/ui/icon";
import { showToast } from "@/lib/toast";

/** A contact detail to open or copy. */
export function CopyTile({
  icon,
  label,
  value,
  href,
}: {
  icon: IconName;
  label: string;
  value: string;
  href: string;
}) {
  const t = useTranslations();
  return (
    <div className="flex items-center gap-4 px-4 py-3">
      <Icon name={icon} className="text-accent" />
      <div className="min-w-0 flex-1">
        <p className="t-caption text-text-secondary">{label}</p>
        <a href={href} className="t-body-strong break-all text-text-primary hover:underline">
          {value}
        </a>
      </div>
      <IconButton
        icon="copy_outlined"
        size={20}
        label={t("supportCopy", { label })}
        className="text-text-tertiary"
        onClick={() =>
          navigator.clipboard
            .writeText(value)
            .then(() => showToast(t("supportCopied", { label })))
            .catch(() => {})
        }
      />
    </div>
  );
}
