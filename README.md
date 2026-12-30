[**Open HK Explorer · 香港活動探索 ↗**](https://bruce666-ppp.github.io/HK-Explorer/)

# HK Explorer

Your City. Your Curiosity. Discover cultural events in Hong Kong, compare evidence, and turn selected sessions into a tentative itinerary. [中文使用說明](README_CN.md) · [Test log](docs/PROGRESS.md) · [Data and attribution](docs/DATA_SOURCES.md)

![HK Explorer discovery page](docs/screenshots/discover.png)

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

Windows uses installed Chrome by default. CI can set `HK_CHROME=1` to use Chrome. A failed refresh keeps the last coherent snapshot and reports an error. A record can contain dates with no known time. The feed is neither a seat inventory nor a guarantee of opening hours. Weather only appears on outdoor searches when available. Local rules work without AI. Optional Ollama explanations are restricted to loopback. See [privacy and operation](SECURITY.md) and [costs](docs/COSTS.md).

## Release

The [Pages workflow](.github/workflows/pages.yml) publishes the contents of `dist` at the repository site root. Main pushes publish the tested snapshot. Daily runs at 22:40 UTC (06:40 HKT the next day) and manual dispatch refresh the official feeds before validation and deployment. Failed runs leave the last successful release in place. See [operations](docs/HANDOFF.md) and [release notes](docs/RELEASE_NOTES.md).

## Acknowledgements

[DATA.GOV.HK](https://data.gov.hk/en/terms-and-conditions), the HKSAR Government, LCSD, Transport Department, MTR Corporation and the relevant organisations retain their respective data rights. [Map data © OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Source code uses the existing [MIT licence](LICENSE). Third-party libraries and datasets retain their own terms.
