[**Open HK Explorer · 香港活動探索 ↗**](https://bruce666-ppp.github.io/HK-Explorer/)

# HK Explorer

Your City. Your Curiosity. Discover cultural events in Hong Kong, compare evidence, and turn selected sessions into a tentative itinerary. [中文使用說明](README_CN.md) · [Test log](docs/PROGRESS.md) · [Data and attribution](docs/DATA_SOURCES.md)

![HK Explorer discovery page](docs/screenshots/discover.png)

## V0.3 branch preview

[Release notes and preview](docs/v0.3/README.md) · [Source audit](docs/v0.3/SOURCES.md) · [Desktop](docs/v0.3/discovery.png) · [Mobile](docs/v0.3/mobile.png)

The production link above remains on V0.2. This review branch adds 11 manually reviewed institutions to the existing 6 automatic and 4 manual event providers. Under Interests, expand Event & exhibition dates to filter by type and exhibition phase. Closing and recent-opening sorts use explicit dates. Check the selected day's hours, entry cutoff and source before visiting. The branch snapshot contains 888 programmes, including 28 dated exhibitions.

## V0.2 baseline

The link above points to production. Review this branch locally with Node 24, `npm ci --ignore-scripts`, `npm run build` and `node scripts/serve.mjs`. Open [the local preview](http://127.0.0.1:4177/HK-Explorer/). [Changes, evidence and limitations](docs/v0.2/CHANGELOG.md) · [Screenshots and tests](docs/v0.2/TEST_REPORT.md).

Six automatic feeds (LCSD, URBTIX, DPO, HKSTP, CSTB and HKPL) are supplemented by dated HKDC, PMQ, Encompass HK and Meetup listings. Multilingual rules match multiple subjects using titles, source codes and specific phrases. Cards distinguish source provenance, freshness, registration requirements and unknown inventory. See Settings for refresh history.

Toggle regions or individual districts across all 18. Clear halts results. Select several modes, search the 97-station snapshot and choose a one-way time preference. Trip times remain unknown. Manual origins stay on the page. Discovery uses local data and offers external directories for scarce results. Future work includes source renewal and licensed transit routing.

## Explore

1. Use the calendar or write “tomorrow 14:00–19:00, art, HK$150” in the search box. Continue with “Hong Kong Island, cheaper, no booking”. Edit any chip. “Cheaper” lowers the current cap by 20%.
2. Select multiple time windows, weekly repeats, categories, region, origin, group size, cost scope and reservation requirements. The second section lists records needing verification. Categories match any selection. “Free only” requires evidence.
3. Open an event, select a date and check its evidence. Ticket pages open externally. The app never registers, pays, or claims live seat availability. Artwork is illustrative.
4. Save or compare up to three items at a time in comparison. Add sessions to Planner. Adjust dwell time, transfers, party fares and buffers. Reorder with buttons or dragging. Export a tentative ICS when timing checks pass.
5. View sources, refresh the published snapshot, or export and clear local data under Settings. Traditional Chinese, Simplified Chinese and English cover the interface. Some source material is available only in Chinese.

## Run locally

Use Node.js 24 or newer and Python 3.12 for refreshing data. The application has a checked-in snapshot. No key, account, paid API, cloud database or model is required.

```sh
npm ci --ignore-scripts
npm run dev
```

Use the terminal URL ending in `/HK-Explorer/`. For a production preview run `npm run build` then `node scripts/serve.mjs`. Open [local preview](http://127.0.0.1:4177/HK-Explorer/). On Windows the included `Start HK Explorer.cmd` launches the built site. A fresh clone requires a build first. The production service worker caches only this app's static assets and public snapshot after a successful visit. Network-only features include external maps, official links and outdoor weather.

## Data and tests

```sh
python scripts/refresh.py
python scripts/refresh.py --check
python -m unittest discover -s tests
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Windows uses installed Chrome by default. CI can set `HK_CHROME=1` to use Chrome. A failed feed retains eligible cached entries with a stale flag. Other feeds can still refresh. A record can contain dates with no known time. The feed is neither a seat inventory nor a guarantee of opening hours. Weather only appears on outdoor searches when available. Local rules work without AI. Optional Ollama explanations are restricted to loopback. See [privacy and operation](SECURITY.md) and [costs](docs/COSTS.md).

## Release

The [Pages workflow](.github/workflows/pages.yml) publishes the contents of `dist` at the repository site root. Main pushes publish the tested snapshot. Daily runs at 22:40 UTC (06:40 HKT the next day) and manual dispatch refresh the official feeds before validation and deployment. Failed runs leave the last successful release in place. See [operations](docs/HANDOFF.md) and [release notes](docs/RELEASE_NOTES.md).

## Acknowledgements

[DATA.GOV.HK](https://data.gov.hk/en/terms-and-conditions), the HKSAR Government, LCSD, Transport Department, MTR Corporation and the relevant organisations retain their respective data rights. [Map data © OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Source code uses the existing [MIT licence](LICENSE). Third-party libraries and datasets retain their own terms.
