"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

import { env } from "@/lib/env";

export type Presence = "online" | "busy" | "offline";

const DOT: Record<Presence, string> = {
  online: "bg-online",
  busy: "bg-busy",
  offline: "bg-avatar-icon",
};

/** Round photo (or the app's placeholder) with an optional presence dot. */
export function Avatar({
  src,
  size = 48,
  status,
  label,
}: {
  src?: string | null;
  size?: number;
  status?: Presence;
  /** Who it is. Leave out when the name is written next to it. */
  label?: string;
}) {
  const t = useTranslations();
  const [failed, setFailed] = useState<string | null>(null);
  const dot = Math.min(16, Math.max(10, size * 0.26));
  const url = src && failed !== src ? src : "/images/avatar_placeholder.png";
  return (
    <span
      className="relative inline-block shrink-0"
      style={{ width: size, height: size }}
    >
      <Image
        src={url}
        alt={label ?? ""}
        width={size}
        height={size}
        // Photos from other hosts (Google accounts) are shown as they are.
        unoptimized={url.startsWith("http") && !url.startsWith(env.supabaseUrl)}
        onError={() => src && setFailed(src)}
        className="size-full rounded-full bg-avatar-bg object-cover"
      />
      {status && (
        <span
          className={`absolute right-0 bottom-0 rounded-full border-2 border-surface ${DOT[status]}`}
          style={{ width: dot, height: dot }}
        >
          <span className="sr-only">{t("presence", { status })}</span>
        </span>
      )}
    </span>
  );
}
