import type { ReactNode } from "react";

/**
 * The bar at the bottom of a page with its main action. On phones it stays
 * on screen; the page needs room below for it (pb-28).
 */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.08)] md:static md:rounded-card md:border md:pb-0 md:shadow-soft">
      <div className="flex items-center gap-3 px-5 py-3 md:p-4">{children}</div>
    </div>
  );
}
