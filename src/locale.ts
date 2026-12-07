import { getContext, setContext } from "svelte";

const HREF = Symbol("href");

export function provideLocale(getLocale: () => string) {
  const href = (path: string) => (getLocale() === "zh" ? "/zh" : "") + path;
  setContext(HREF, href);
}

export function useHref(): (path: string) => string {
  return getContext<(path: string) => string>(HREF) ?? ((path: string) => path);
}
