# Development log · HK Explorer

## Round 01 — Verify sources and define discovery, evidence and planning contracts
PASS · Base e7245bb, MIT retained. Four document checks. Fetched and parsed five official XML feeds, checked 753 LCSD titles/IDs and URBTIX declared total 217. NOT RUN · UI and build pending scaffold.

## Round 02 — Build trilingual responsive discovery shell and editable filters
PASS · npm install, 3/3 node tests, TS and Vite production build, headless Chrome 1440→390 smoke verified date and category retained in mobile drawer. Data endpoint, populated views, intent interpretation and ranking follow in rounds 03–06.

## Round 03 — Ingest and validate LCSD, URBTIX, MTR and TD data with dated fallback
PASS · Live 2026-12-29 20:39:51 HKT. 749 LCSD + 216 URBTIX after input validation, 938 distinct records, 5075 date/session entries, 97 station names. Python 8/8 including failed refresh, snapshot validation and production build passed. NOT RUN · GitHub hosted schedule. Station reference points are nearby TD stops when matched.

## Round 04 — Connect multilingual intent patches, availability and explainable ranking
PASS · 8/8 Node tests including scenarios A–E, production build, Chrome search against real snapshot. Sequential Mandarin prompts retained art/design and 14:00–19:00 while narrowing to HK Island and reducing HK$150 to HK$120. Rule-based mode only. The 'cheaper' preset reduces the current cap by 20%.

## Round 05 — Add evidence details, interactive map, comparison and private bookmarks
PASS · TS/build, 12/12 Node tests. Chrome opened a real event, selected a marker among 17 coordinate groups with tiles intentionally blocked and retained a bookmark after reload. FAIL · Both sample URBTIX HEAD requests (event 15995, performance 71401) returned HTTP 567. Links are sourced from the official feed. NOT RUN · Live seat inventory or booking, interactive external ticket journey. User submissions parse URL fields locally, never fetch arbitrary pages.

## Round 06 — Plan session-based trips with editable transfers, costs and calendar export
PASS · 18/18 Node tests, TypeScript and Vite build. Chrome added a real exhibition, proposed three compatible next stops, downloaded HK-Explorer.ics and restored plan after reload. ICS uses tentative UTC events and folded UTF-8 lines. NOT RUN · External routing, live transit, ticket purchases or calendar account integration. Weather feed accessed during research, browser handles unavailability.

## Round 07 — Harden offline support, dialogue, accessible layouts and regression tests
PASS · 2026-12-30. Live pipeline at 09:55 HKT. 721 LCSD + 216 URBTIX → 910 records, 5,131 dates/sessions and 97 stations. 639 records with coordinates, 192 confirmed free. 22 Node, 8 Python, 12 Chrome tests all passed (42 total). Production build and TypeScript passed. Reproduced then corrected cropped marker popups, conflicting mobile controls and failed offline asset cache matches. Confirmed reload with Chromium offline. Added keyboard and WCAG A/AA subset checks for discovery in light/dark themes, conversation follow-up and multi-stop persistence. Browser tests use snapshot time, deliberately block tiles and inject only clearly synthetic error cases. No live model inference, real devices or third-party navigation verified. Browser suite uses Vite global setup to shut down cleanly on Windows.

## Round 08 — Prepare public Pages release, local launcher, screenshots and operations guides
PASS · Updated production data, build, 22 Node tests, 8 Python tests and Chrome 12/12 with the CI configuration. Verified published base path, local Node production server, README links, screenshots, local-only save/plan workflow and asset references. GitHub API confirmed Pages publishing source workflow and HTTPS for https://bruce666-ppp.github.io/HK-Explorer/. NOT RUN at commit time · Hosted CI, merge and live verification follow this commit. See the repository Actions history for current results. Limitations from round 05 still apply.
