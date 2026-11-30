# Netra Ecosystem (app)

Browse released and planned Netra apps, read descriptions and release notes, view real screenshots, and use download/install/update controls. Android still asks before installing. Current and Future lists are separate; unavailable data is labelled.

App previews are screenshot-only. There is no in-app video player, video poster, tap-to-play or autoplay. Website videos are unchanged. This supersedes older video-preview descriptions.

Part of Netra Ecosystem: https://prayagi-store-and-services.github.io/netra-eco/
Releases: https://github.com/prayagi-store-and-services/netra-eco-app/releases

## What's new in v1.3.0
Compact browsing opens a dedicated detail page with version/size, About, What's new, privacy and honest rating state. Known installed apps with verified newer releases appear in Updates; Update all queues verified downloads and Android still confirms each install. Failed/unknown package checks never become Not installed. Charge has its independently verified signer pin. No new permission or all-app inventory scan. Optional conditional automatic updating is a separate unreleased PR, not in1.3.0. CI and rendered UI checks do not prove physical-device acceptance.

## What's new in v1.2.46
Removed all in-app video preview paths and video metadata parsing. Screenshots retain display-sized decoding and a bounded cache. No new permission, dependency or network endpoint. Automated checks only, not phone-tested. See SECURITY.md for scope and limits.

## Description maintenance
Whenever shipped features or architecture change, update app/store/site/Eco descriptions, README and release notes to match verified behavior. Do not describe planned work as shipped or promise unmeasured battery savings.

## Historical v1.2.47 preparation note
Current release-time sorting, named available updates, observed new-app release notifications and Future target date/time ordering are under test. Notification delivery depends on Android permissions and background scheduling; not instant push. Manual self-update checks are removed in this candidate. Eco retains explicit download/install controls and Android confirmation.

## Community links

The Current tab includes five official Netra social profiles. Each released app card opens its own verified website, real community ratings/reviews, or a private contact form in a browser only after a tap. There is no automatic follow, rating prompt, reward, device identifier or new background upload. Only declared browser apps are eligible, preventing Eco app-link loops; if none exists, an error is shown. This uses an APP_BROWSER visibility query, not a new permission. Reviews are community submissions, not Google Play ratings. Phone model and any entered name or area are publicly stored; a copy is emailed through FormSubmit after the web form consent. Use the separate private contact form for private feedback. Private contact details are sent only through the website form after its separate consent; they are not public reviews. Browser/network failures do not imply a submission succeeded.

## Historical Games section preparation note
Dedicated Games entry separates live catalog games (including KBC when supplied by the current catalog) from clearly labelled plans. Ludo includes planned Snakes & Ladders in the same app; Chess, Sudoku and original match-3 are separate planned apps. Tic Tac Toe is awaiting confirmation. Planned entries have no download/install, release date, package or release link. No new permission, endpoint, telemetry or dependency. Owner preview and green checks required before public release.

## Historical v1.3.2 preparation note
Games-section UI approved by the owner on 11 Nov 2026. VersionCode68 / versionName1.3.2 was prepared at that time and later published. Owner separately approved retaining HTTPS user-tap crash-send on 11 Nov 2026. File-level E2EE is backlog and is not claimed implemented.

## Publication status checked 30 November 2026
Current published release: [v1.3.4](https://github.com/prayagi-store-and-services/netra-eco-app/releases/tag/v1.3.4), published 18 November 2026. The candidate sections above are historical preparation notes, not the current release status or proof of physical-device acceptance. Version 1.3.2 was subsequently published. Physical install/update acceptance and the unresolved Play Protect investigation remain separate gates; this note does not claim Play Protect clearance.
