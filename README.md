# Netra Ecosystem (Web)

React + Vite + TypeScript web application rewritten from the Netra Ecosystem Android app (`prayagi-store-and-services/netra-eco-app` v1.3.4).

## Features
- **Apps (Google Play Store–style)**: Browse released Netra apps from the live catalog (`projects.json` with cached and bundled fallback), see a live Play Protect–style verification strip, latest release spotlight, search and multi-category filters, festival banners, community links, and app requests.
- **Netra Protect (Security Hub)**: Audit official catalog apps for trusted publisher identity, HTTPS GitHub release hosts, valid SHA-256 checksums, and Human Safety Hold status; check any app name, package ID, or download link against hacking tools, spyware, patchers, dual-use tools, and fake Netra lookalikes; inspect APK files locally (reading real `AndroidManifest.xml` permissions, dangerous combinations, signing entries, and SHA-256); and follow a guided Android phone scanning checklist.
- **Pre-Install Permission Disclosure**: Clicking **Install** or **Update** anywhere in the store opens a Play-style permission and safety modal explaining each permission in plain English, its impact level, why the app uses it, and publisher verification status before downloading.
- **Report Fake App / Hacking Tool**: Dedicated reporting flow with preview-before-send, FormSubmit delivery, copy-to-clipboard fallback, and daily rate limits—accessible from Netra Protect, App Details, and the pre-install modal.
- **Future**: View planned Netra apps sorted by IST release target date with live ticking countdowns.
- **Games**: Dedicated section separating current-catalog games from clearly labelled planned games (Ludo, Chess, Sudoku, Tic Tac Toe, Match-3).
- **Roadmap**: Interactive schedule view with search, status filter (`All`, `In progress`, `Planned`, `Released`), app filter, live countdowns, and expandable status details.
- **Updates**: Combines optional locally tracked installed versions (defaulting to `Unknown`) with the latest verified releases, expandable release notes, quick "Mark updated" controls, and reviewed APK downloads.
- **Settings**: Consolidated Light / Dark / System theme switch, PWA install and offline cache controls, local installed-version tracker summary/reset, standalone APK SHA-256 verifier, and utilities (Time Speak Out via Web Speech API with Hindi/English and 11 PM–6 AM quiet hours, opt-in anonymous usage count, opt-in manual crash report preview/send/copy, and permissions overview).
- **App Details**: Dedicated app page (`?app=<id>`) with version/size/min Android facts, optional local installed-version tracking, reviewed APK install, inline **Permissions before you install** breakdown, embedded client-side APK verifier, Report button, About, What's new, Data safety & privacy link, honest ratings state, next planned roadmap release countdown, community links, and screenshot-only previews (`media.json`).
- **Offline PWA Support**: Installable web app with manifest, generated app icons, service worker runtime caching, `localStorage` catalog/roadmap/release caching, and an offline status indicator.
- **Roadmap Ticker**: Scrolling black top ticker bar with pause-on-hover, a tap-to-open "Coming soon" schedule modal, and a shortcut to the full Roadmap tab.
- **Social Row**: Original-color YouTube, Instagram, Facebook, X, and Telegram links with verified today-only IST post count badges (`social-posts.json`).

## Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Web Limitations
- Web browsers cannot automatically inspect or scan apps already installed on your Android phone for privacy and sandboxing reasons. Use the **Netra Protect** checker for suspicious names/links/APKs, and run **Google Play Protect** inside the Play Store on your phone to scan installed apps.
- Untracked apps stay honestly marked as `Unknown` unless you optionally record an installed version locally in your browser.
- APK SHA-256 and `AndroidManifest.xml` inspection run entirely client-side in your browser with no file uploads.
- Time Speak Out runs while this browser tab stays open (no background OS alarms).
- Crash reports only capture unhandled JavaScript errors while using the web app.
