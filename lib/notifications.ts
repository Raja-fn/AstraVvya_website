import type { SupabaseClient } from "@supabase/supabase-js";

import type { IconName } from "@/components/ui/icon";

import { query } from "./backend";
import { formatBookingTime } from "./dates";

/**
 * An update for this user, or an announcement for everyone. The site writes
 * the words for every kind but announcements, which carry their own.
 */
export interface AppNotification {
  id: string;
  kind: string;
  createdAt: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
export const notificationFromRow = (r: any): AppNotification => ({
  id: r.id,
  kind: r.kind,
  createdAt: r.created_at,
  title: r.title ?? "",
  body: r.body ?? "",
  data: r.data ?? {},
});

const COUNT = 50;
/** Newest first, whatever order they arrive in. */
export const newestFirst = (list: AppNotification[]) =>
  [...list]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, COUNT);

export async function fetchNotifications(client: SupabaseClient) {
  const rows = await query(() =>
    client
      .from("notifications")
      .select()
      .order("created_at", { ascending: false })
      .limit(COUNT),
  );
  return newestFirst((rows ?? []).map(notificationFromRow));
}

/** When the user last opened their notifications; null if never. */
export async function fetchSeenAt(client: SupabaseClient): Promise<string | null> {
  const row = await query(() =>
    client.from("notification_seen").select("seen_at").maybeSingle(),
  );
  return row?.seen_at ?? null;
}

/** Marks everything up to now as read. */
export const markSeen = (client: SupabaseClient) =>
  query(() => client.rpc("mark_notifications_seen"));

type Translate = (key: never, values?: Record<string, string>) => string;

/** What a notification says and where it leads. */
export function describeNotification(
  n: AppNotification,
  translate: Translate,
  lang: string,
): { icon: IconName; title: string; body: string; href: string | null } {
  const t = (key: string, values?: Record<string, string>) =>
    translate(key as never, values);
  const text = (key: string) => {
    const v = n.data[key];
    return typeof v === "string" && v.trim() ? v : null;
  };
  const title = text("title") ?? "";
  const at = text("scheduled_at");
  const time = at && !Number.isNaN(Date.parse(at)) ? formatBookingTime(at, lang) : "";
  const note = text("note");
  const withNote = (body: string) =>
    note ? `${body}\n${t("notifNote", { note })}` : body;
  const bookings = "/pooja/bookings";
  const orders = "/store/orders";
  const mine = "/astrologer/pooja";
  switch (n.kind) {
    case "order_shipped":
      return { icon: "local_shipping_outlined", title: t("notifOrderShipped"), body: t("notifOrderShippedBody"), href: orders };
    case "order_delivered":
      return { icon: "inventory_2_outlined", title: t("notifOrderDelivered"), body: t("notifOrderDeliveredBody"), href: orders };
    case "pooja_confirmed":
      return { icon: "event_available_outlined", title: t("notifPoojaConfirmed"), body: t("notifPoojaConfirmedBody", { title, time }), href: bookings };
    case "pooja_declined":
      return { icon: "event_busy_outlined", title: t("notifPoojaDeclined"), body: withNote(t("notifPoojaDeclinedBody", { title })), href: bookings };
    case "pooja_completed":
      return { icon: "temple_hindu_outlined", title: t("notifPoojaCompleted"), body: t("notifPoojaCompletedBody", { title }), href: bookings };
    case "pooja_booked":
      return { icon: "temple_hindu_outlined", title: t("notifPoojaBooked"), body: t("notifPoojaBookedBody", { title, time }), href: mine };
    case "package_approved":
      return { icon: "verified_outlined", title: t("notifPackageApproved"), body: t("notifPackageApprovedBody", { title }), href: mine };
    case "package_rejected":
      return { icon: "edit_note_outlined", title: t("notifPackageRejected"), body: withNote(t("notifPackageRejectedBody", { title })), href: mine };
    case "premium_active":
      return { icon: "workspace_premium_outlined", title: t("notifPremium"), body: t("notifPremiumBody"), href: "/get-premium" };
    case "application_approved":
      return { icon: "verified_user_outlined", title: t("notifApplicationApproved"), body: t("notifApplicationApprovedBody"), href: null };
    case "application_rejected":
      return { icon: "assignment_late_outlined", title: t("notifApplicationRejected"), body: withNote(t("notifApplicationRejectedBody")), href: "/profile/pandit" };
    case "new_post":
      return { icon: "forum_outlined", title: t("notifNewPost", { name: text("name") ?? "" }), body: text("preview") ?? t("notifNewPostBody"), href: "/community" };
    case "live_started": {
      const live = text("live_id");
      return { icon: "sensors", title: t("notifLive", { name: text("name") ?? "" }), body: title || t("notifLiveBody"), href: live ? `/live/${live}` : "/live" };
    }
    default:
      return { icon: "campaign_outlined", title: n.title, body: n.body, href: null };
  }
}
