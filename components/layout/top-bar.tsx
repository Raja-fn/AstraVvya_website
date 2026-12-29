"use client";

import type { ReactNode } from "react";

import { BackButton } from "./back-button";

/**
 * 56px bar with a round back button, the title and actions. [backTo] is
 * where back goes when the page was opened directly.
 */
export function TopBar({
  title,
  titleNode,
  actions,
  backTo = "/",
  showBack = true,
  narrow = false,
  className = "",
}: {
  title?: string;
  titleNode?: ReactNode;
  actions?: ReactNode;
  backTo?: string;
  showBack?: boolean;
  narrow?: boolean;
  /** For example the page's own max-w-*, to line up with its content. */
  className?: string;
}) {
  return (
    <div className="sticky top-0 z-30 bg-background/95 backdrop-blur md:static md:bg-transparent md:pt-6 md:backdrop-blur-none">
      <div
        className={`${narrow ? "page-narrow" : "page"} flex h-14 items-center gap-2 ${className}`}
      >
        {showBack && (
          <BackButton
            backTo={backTo}
            bordered
            className="-ml-2 text-text-primary md:ml-0"
          />
        )}
        {titleNode ?? (
          <h1 className="t-app-bar min-w-0 flex-1 truncate text-text-primary md:t-screen-title">
            {title}
          </h1>
        )}
        {actions}
      </div>
    </div>
  );
}
