"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { fetchRole, type SessionUser, type UserRole } from "@/lib/session";
import { supabase } from "@/lib/supabase/client";
import { clearQueries, useQuery } from "@/lib/use-query";

export interface Session {
  /** "loading" until the browser has read the saved session. */
  status: "loading" | "signedOut" | "signedIn";
  user: SessionUser | null;
  /** Undefined until known. */
  role: UserRole | undefined;
  roleError: unknown;
}

const SessionContext = createContext<Session>({
  status: "loading",
  user: null,
  role: undefined,
  roleError: undefined,
});

export const useSession = () => useContext(SessionContext);

/** The signed-in user's id, or null. */
export const useUserId = (): string | null => useSession().user?.id ?? null;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<{
    ready: boolean;
    user: SessionUser | null;
  }>({ ready: false, user: null });

  useEffect(() => {
    let last: string | null | undefined;
    const { data } = supabase().auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null;
      if (id === last) return; // Token refreshes don't change anything here.
      if (last) clearQueries();
      last = id;
      setAuth({
        ready: true,
        user: session
          ? {
              id: session.user.id,
              phone: session.user.phone || undefined,
              email: session.user.email || undefined,
            }
          : null,
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const id = auth.user?.id ?? null;
  const role = useQuery(id && `role:${id}`, () => fetchRole(id!));

  const value = useMemo<Session>(
    () => ({
      status: !auth.ready ? "loading" : auth.user ? "signedIn" : "signedOut",
      user: auth.user,
      role: id ? role.data : undefined,
      roleError: role.error,
    }),
    [auth, id, role.data, role.error],
  );
  return <SessionContext value={value}>{children}</SessionContext>;
}
