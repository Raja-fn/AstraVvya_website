/** Groups every page needs: navigation, buttons, errors and sign-in. */
export const SHARED = [
  "app",
  "nav",
  "common",
  "button",
  "msg",
  "language",
  "presence",
  "step",
  "tab",
  "wallet",
  "web",
  "notificationsTitle",
  "homeAccount",
  "panditNewRequest",
  "panditOpenDashboard",
  "homeNotificationsUnread",
];

/** A key belongs to a group when its first word (or the whole key) is it. */
export function pickMessages(
  all: Record<string, string>,
  groups: string[],
): Record<string, string> {
  const wanted = new Set(groups);
  return Object.fromEntries(
    Object.entries(all).filter(
      ([key]) =>
        wanted.has(key) || wanted.has(/^[a-z0-9]+/.exec(key)?.[0] ?? ""),
    ),
  );
}
