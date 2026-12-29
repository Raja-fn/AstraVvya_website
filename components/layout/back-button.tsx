"use client";

import { useTranslations } from "next-intl";

import { IconButton } from "@/components/ui/buttons";
import { useRouter } from "@/i18n/navigation";

/** Goes back within this site, or to [backTo] when opened directly. */
export function useGoBack(backTo: string): () => void {
  const router = useRouter();
  return () => {
    const inside =
      window.history.length > 1 &&
      (document.referrer === "" ||
        new URL(document.referrer).origin === window.location.origin) &&
      window.sessionStorage.getItem("av:moved") === "1";
    if (inside) router.back();
    else router.push(backTo);
  };
}

export function BackButton({
  backTo = "/",
  bordered,
  className,
}: {
  backTo?: string;
  bordered?: boolean;
  className?: string;
}) {
  const t = useTranslations();
  const goBack = useGoBack(backTo);
  return (
    <IconButton
      icon="arrow_back_ios_new_rounded"
      size={18}
      label={t("commonBack")}
      bordered={bordered}
      onClick={goBack}
      className={className}
    />
  );
}
