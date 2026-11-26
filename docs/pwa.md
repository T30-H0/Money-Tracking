# PWA / splash

## Generate and build

Run `npm run pwa:generate` after changing the logo, splash dimensions, offline component or worker template. It also runs automatically before `npm run build`.

- Source logo: `src/app/icon.svg`.
- Supported iPhone CSS dimensions and pixel ratios: `src/lib/pwa/config.ts` (`IPHONE_SCREENS`). Each entry generates portrait and landscape images. The 13 entries cover 320×568 through 440×956, including 420×912. Unlisted sizes rely on the OS fallback; add the exact viewport and ratio before claiming coverage for another device. iPad splash images are not included.
- Generator: `scripts/generate-pwa.mjs`; uses already-installed Sharp, React server renderer, TypeScript and Tailwind. No new dependency.
- Offline component: `src/components/pwa/offline-document.tsx`, rendered with shared shadcn components to static bilingual HTML and Tailwind CSS. No JavaScript, web font or authenticated data.
- Generated files are committed in `public/pwa/` and `public/sw.js`. Do not edit them directly.

## Cache and updates

The worker registers after page load, in production only. It precaches exactly `/pwa/offline.html`, `/pwa/offline.css`, `/pwa/icon-192.png`. It does not store app pages, API responses, RSC, Server Actions, sessions or transaction data.

Full-page GET navigation uses the network and falls back to offline HTML only when the fetch rejects. HTTP errors are preserved. In-app navigation/data errors retain the existing retry behavior. Retry on the offline page opens `/`, which checks the session normally when the network is available.

The cache version is a content hash of the worker template and offline resources. Updates wait for old controlled tabs to close; there is no `skipWaiting` or forced reload. Activation removes only previous caches with the `money-tracking-offline-` prefix. `/sw.js` is served with no-store headers. If registration/precache fails, the online app remains usable and registration is retried on a later full load.

Production installation requires HTTPS (localhost works for development checks). A first visit while offline cannot work before a successful online visit and worker installation. Native splash appears when launched from Home Screen; an ordinary browser tab does not show it.

## Verification performed

- Automated tests cover cache allowlist, activation cleanup, offline fallback, online recovery, preservation of HTTP errors, bypass of API/RSC/POST/external requests, generated image dimensions, and public PWA auth bypass.
- Local production HTTP checks: manifest, worker, offline files and icons return 200 without cookies; settings, detail and finance API still redirect unauthenticated users to login.
- Desktop Codex browser: login and offline page render; with the production server stopped, opening a new detail URL displays the cached offline page. After restarting the server, Retry returns to the normal login flow. The rendered production DOM contains the manifest link, Apple capable metadata and 26 startup image links.
- Build: production Webpack build, TypeScript and lint.

## Device acceptance still required

No physical iPhone/Android or authenticated test session was available for this implementation. Before release, use an HTTPS staging deployment:

1. Safari iPhone: Share → Add to Home Screen; Chrome Android: install from Settings/menu. Remove an older shortcut if metadata stays stale.
2. Cold-launch from the icon: check icon, splash, background transition, standalone mode and safe areas in portrait and landscape. Record device, OS and browser version.
3. Sign in, open Settings, add/edit a transaction and open its direct URL. Verify lazy-load requests still follow the active month/tab. Sign out and verify private screens cannot be reached.
4. After a successful online visit, go offline and reopen/reload: offline page and retry link must work. Restore connectivity and retry.
5. Inspect Cache Storage: only the three allowlisted resources. Deploy a changed offline version with a form open: no forced reload; close all app windows and reopen to activate the update.

The Settings installation UI is localized in Vietnamese and English. Browser install prompts only open after a user click; unsupported browsers receive menu instructions. Standalone windows show installed status.
