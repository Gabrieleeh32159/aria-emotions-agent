/**
 * i18n locale configuration for Aria.
 *
 * We use a cookie-based locale (no URL routing) so the immersive full-screen
 * experience never navigates away when the language changes.
 */
export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "ARIA_LOCALE";

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (LOCALES as readonly string[]).includes(value);
}
