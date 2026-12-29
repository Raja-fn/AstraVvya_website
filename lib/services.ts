import type { IconName } from "@/components/ui/icon";

/** Whether every word of the query appears somewhere in [fields]. */
export function searchMatches(
  query: string,
  fields: (string | null | undefined)[],
): boolean {
  const haystack = fields.filter(Boolean).join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((w) => haystack.includes(w));
}

/** Home's services, in the app's order, with the words people search for. */
export const SERVICES = [
  {
    name: "kundli", label: "serviceKundli", href: "/kundli",
    icon: "grid_view_rounded", tint: "bg-tile-peach text-accent", image: "ic_kundli",
    keywords: ["kundali", "janam", "birth chart", "chart", "कुंडली", "जन्म", "કુંડળી", "career", "love", "education"],
  },
  {
    name: "matching", label: "serviceMatching", href: "/matching",
    icon: "favorite_rounded", tint: "bg-tile-pink text-icon-rose", image: "ic_matching",
    keywords: ["milan", "guna", "compatibility", "मिलान", "ગુણ"],
  },
  {
    name: "wedding", label: "serviceWedding", href: "/wedding",
    icon: "diversity_1_rounded", tint: "bg-tile-pink text-icon-rose", image: null,
    keywords: ["shadi", "shaadi", "vivah", "marriage", "wedding", "शादी", "विवाह", "लग्न", "લગ્ન"],
  },
  {
    name: "aiAstrologer", label: "serviceAi", href: "/ai-astrologer",
    icon: "psychology_rounded", tint: "bg-tile-lilac text-icon-violet", image: "ic_ai",
    keywords: ["ai", "ask", "question", "सवाल", "प्रश्न"],
  },
  {
    name: "horoscope", label: "serviceHoroscope", href: "/horoscope",
    icon: "wb_sunny_rounded", tint: "bg-tile-butter text-icon-gold", image: "ic_horoscope",
    keywords: ["rashifal", "rashi", "zodiac", "राशिफल", "રાશિફળ"],
  },
  {
    name: "panchang", label: "servicePanchang", href: "/panchang",
    icon: "calendar_month_rounded", tint: "bg-tile-green text-icon-green", image: "ic_panchang",
    keywords: ["tithi", "rahu kaal", "nakshatra", "तिथि", "पंचांग", "પંચાંગ"],
  },
  {
    name: "muhurat", label: "serviceMuhurat", href: "/muhurat",
    icon: "event_available_rounded", tint: "bg-tile-blue text-icon-blue", image: null,
    keywords: ["muhurt", "shubh", "auspicious", "date", "griha pravesh", "मुहूर्त", "શુભ"],
  },
  {
    name: "numerology", label: "serviceNumerology", href: "/numerology",
    icon: "pin_rounded", tint: "bg-tile-lilac text-icon-violet", image: "ic_numerology",
    keywords: ["ank", "number", "अंक", "અંક"],
  },
  {
    name: "pooja", label: "servicePooja", href: "/poojas",
    icon: "temple_hindu_rounded", tint: "bg-tile-peach text-accent", image: null,
    keywords: ["puja", "pandit", "temple", "mandir", "havan", "hawan", "yagya", "festival", "पूजा", "मंदिर", "हवन", "પૂજા"],
  },
  {
    name: "live", label: "serviceLive", href: "/live",
    icon: "live_tv_rounded", tint: "bg-tile-pink text-icon-rose", image: null,
    keywords: ["live", "stream", "लाइव", "લાઇવ"],
  },
  {
    name: "store", label: "serviceStore", href: "/store",
    icon: "storefront_rounded", tint: "bg-tile-green text-icon-green", image: "ic_remedies",
    keywords: ["shop", "rudraksha", "kit", "gemstone", "product", "दुकान", "स्टोर"],
  },
] as const satisfies readonly {
  name: string;
  label: string;
  href: string;
  icon: IconName;
  tint: string;
  image: string | null;
  keywords: readonly string[];
}[];
export type Service = (typeof SERVICES)[number];

/** Pages that can be found by name from Home's search. */
export const SHORTCUTS = [
  { label: "searchCommunity", icon: "groups_outlined", href: "/community" },
  { label: "searchMyPoojas", icon: "receipt_long_outlined", href: "/pooja/bookings" },
  { label: "searchMyOrders", icon: "local_shipping_outlined", href: "/store/orders" },
  { label: "navPremium", icon: "workspace_premium_outlined", href: "/premium" },
  { label: "searchNotifications", icon: "notifications_none", href: "/notifications" },
  { label: "navChat", icon: "chat_bubble_outline", href: "/chat" },
] as const;

export interface HomeOffer {
  label: string;
  title: string;
  button: string;
}

/** The offer from app_config, or null when it's off or can't be filled in. */
export function homeOffer(config: Record<string, unknown>): HomeOffer | null {
  const o = config.home_offer as (HomeOffer & { enabled?: boolean }) | null | undefined;
  if (!o || typeof o !== "object" || !o.enabled || !o.title) return null;
  const offer = { label: o.label, title: o.title, button: o.button };
  if (!offer.title.includes("{minutes}")) return offer;
  const minutes = config.free_chat_minutes;
  if (!Number.isInteger(minutes) || (minutes as number) <= 0) return null;
  return { ...offer, title: offer.title.replaceAll("{minutes}", String(minutes)) };
}
