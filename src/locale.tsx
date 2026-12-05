import { createContext, useContext, type ReactNode } from "react";

const HrefContext = createContext<(path: string) => string>((path) => path);

export function LocaleProvider({ locale, children }: { locale: string; children: ReactNode }) {
  const href = (path: string) => `${locale === "zh" ? "/zh" : ""}${path}`;
  return <HrefContext.Provider value={href}>{children}</HrefContext.Provider>;
}

export function useHref() {
  return useContext(HrefContext);
}
