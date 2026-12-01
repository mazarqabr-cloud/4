# LOCALIZATION

> i18n architecture, language detection, RTL support, and the supported-language list.

---

## 1. Principles
- All UI text uses **translation keys** — no hardcoded user-facing strings.
- Translations are **separate from application logic** (JSON/TS resource files).
- **English (`en`) is the fallback** for missing translations.
- Full Unicode support; locale-aware dates, times, numbers, currencies.

## 2. Language detection (first launch)
1. Detect device language/locale (browser `navigator.languages` / `navigator.language`).
2. If supported → use it.
3. If unsupported or undetectable → default to `en`.
4. Manual selection is always available and **takes priority** over auto-detection.
5. Manual choice is persisted and restored across sessions.
6. User can return to automatic detection at any time.

## 3. Extensibility
- Adding a language = adding a translation resource file + registering its locale in the supported-locales config. No change to core logic.

## 4. Supported languages (initial)
`af, sq, am, ar, hy, as, az, eu, be, bn, bs, bg, my, ca, zh-HK, zh-CN, zh-TW, hr, cs, da, nl, nl-BE, en, en-AU, en-CA, en-IN, en-GB, et, fil, fi, fr, fr-CA, gl, ka, de, el, gu, iw, hi, hu, is, id, it, ja, kn, kk, km, ko, ky, fa`

- `fa` (Persian), `ar` (Arabic), `iw` (Hebrew) are **RTL**.
- `zh-HK / zh-CN / zh-TW`, `en-AU / en-CA / en-IN / en-GB`, `nl-BE`, `fr-CA` are region variants sharing base translations with overrides.

### 4.1 Completeness & consistency
- This list is the **complete initial list** specified in PROJECT_MASTER.md and includes **Persian (`fa`)** and **Kyrgyz (`ky`)**.
- The list is extensible: adding a language requires only a new translation resource file + registering the locale in config — no core-logic changes.
- Automatic device-language detection, manual override (which takes priority), persistence across sessions, and the option to return to automatic detection are all specified in §2.

## 5. RTL support
- Complete RTL for Persian, Arabic, Hebrew.
- Adapt navigation, alignment, layouts, and text direction (CSS `direction: rtl`, logical properties, mirrored icons where needed).
- Test RTL for: landing, lobby, call UI, report UI, admin panel.

## 6. What must be localized
Errors, notifications, buttons, menus, settings, reports, moderation messages, admin UI, dates/numbers/currencies, empty states, accessibility labels.

## 7. Architecture
- Frontend: next-intl (or similar) with server/client locale resolution; locale in URL or cookie.
- Backend: error messages returned as codes; client localizes them (avoids sending localized strings from server).
- Translation resources versioned alongside the app.
