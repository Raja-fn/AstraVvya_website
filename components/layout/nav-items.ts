import type { IconName } from "@/components/ui/icon";

export const NAV = [
  { href: "/", label: "navHome", icon: "home_outlined", active: "home_rounded" },
  {
    href: "/chat",
    label: "navChat",
    icon: "chat_bubble_outline_rounded",
    active: "chat_bubble_rounded",
  },
  {
    href: "/store",
    label: "navStore",
    icon: "storefront_outlined",
    active: "storefront_rounded",
  },
  {
    href: "/poojas",
    label: "navPooja",
    icon: "temple_hindu_outlined",
    active: "temple_hindu",
  },
  {
    href: "/premium",
    label: "navPremium",
    icon: "workspace_premium_outlined",
    active: "workspace_premium",
  },
] as const satisfies readonly {
  href: string;
  label: string;
  icon: IconName;
  active: IconName;
}[];

/** Which of the five destinations a page belongs to, or -1. */
export function activeNav(path: string): number {
  if (path === "/") return 0;
  if (/^\/(chat|pandit)(\/|$)/.test(path)) return 1;
  if (/^\/store(\/|$)/.test(path)) return 2;
  if (/^\/poojas?(\/|$)/.test(path)) return 3;
  if (/^\/(get-)?premium$/.test(path)) return 4;
  return -1;
}
