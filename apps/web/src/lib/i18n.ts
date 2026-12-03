/**
 * Minimal locale helpers for the skeleton stage. Full i18n (message catalogs,
 * auto-detection, manual switcher) is a later stage per LOCALIZATION.md.
 */
export const RTL_LOCALES = new Set(["fa", "ar", "he", "ur", "ps", "ckb"]);

export const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? "en";

export function dirFor(locale: string): "rtl" | "ltr" {
  const base = locale.toLowerCase().split("-")[0];
  return RTL_LOCALES.has(base) ? "rtl" : "ltr";
}
