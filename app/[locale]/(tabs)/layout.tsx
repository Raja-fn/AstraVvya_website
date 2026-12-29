import type { ReactNode } from "react";

import { BottomNav } from "@/components/layout/bottom-nav";

/** The app's five tabs: these keep the bottom bar on phones. */
export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="pb-[120px] md:pb-16">
      {children}
      <BottomNav />
    </div>
  );
}
