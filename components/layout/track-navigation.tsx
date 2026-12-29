"use client";

import { useEffect, useRef } from "react";

import { usePathname } from "@/i18n/navigation";

/** Notes that the visitor has moved within the site, for the back button. */
export function TrackNavigation() {
  const path = usePathname();
  const first = useRef(path);
  useEffect(() => {
    if (path !== first.current) sessionStorage.setItem("av:moved", "1");
  }, [path]);
  return null;
}
