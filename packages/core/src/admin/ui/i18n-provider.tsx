"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import { fill, type Vars } from "../i18n/section";

/* Back-office texts in the browser: the account's dictionary, passed by the server layout. */
const Context = createContext<Record<string, string>>({});

export function AdminI18nProvider({ messages, children }: { messages: Record<string, string>; children: ReactNode }) {
  return <Context.Provider value={messages}>{children}</Context.Provider>;
}

export function useAdminT() {
  const messages = useContext(Context);
  return useMemo(() => (key: string, vars?: Vars) => fill(messages[key] ?? key, vars), [messages]);
}
