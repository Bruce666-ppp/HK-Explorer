# Operations and handoff

[Production site](https://bruce666-ppp.github.io/HK-Explorer/) · [Build and release history](https://github.com/Bruce666-ppp/HK-Explorer/actions) · [Test record](PROGRESS.md)

## Release path

The target is the public repository Bruce666-ppp/HK-Explorer. Pages uses the GitHub Actions publishing source with HTTPS. The base in vite.config.ts is /HK-Explorer/. Upload the contents of dist, including index.html, 404.html, sw.js and data.json. Hash navigation uses #discover, #planner, #saved and #settings. Do not put another HK-Explorer folder inside the artifact.

Pushes to main run the Pages release from the tested repository snapshot. Daily and manual runs refresh official sources first. Only a successful build, parser tests, Node tests and browser checks reach deployment. The daily workflow does not write to Git. Use the standalone “Test public data sources” workflow to obtain a short-lived validation artifact without replacing the site. The browser's freshness indicator refers to the dataset, not the deployment date.

## Recovery

1. Inspect the failing step and source health. For a feed issue, check the official resource and its schema, particularly the Hong Kong batch date. A missing file or schema mismatch must not promote an old snapshot as fresh.
2. Reproduce with the README commands. Tests freeze the initial time to the snapshot date and keep running the browser clock. Desktop Chrome runs without credentials. Map tests intercept tile requests. Before changing the UI, preserve unknown-price and unknown-booking behavior.
3. Correct the source on a branch, rerun checks and merge through review. A failed deployment leaves the previous Pages artifact available. If necessary, use a normal revert commit under review, without rewriting Git history.
4. After publishing, request the root, asset URLs and data.json. Check the last success timestamp, compare a sample booking URL with its raw record, reload a saved event and inspect a mobile viewport. Test an offline refresh after the first connected visit.

## Remaining work

Real-time inventory, exact transit routing and automatic registration are outside this release. Some records have only an exhibition span. Some station references point to a nearby TD stop. Verify public data licensing before adding new feeds. Improve parser coverage for mixed-language exceptions, room-specific schedules and duplicate titles. Physical devices, live local AI inference and third-party checkout remain separate checks.

The original MIT licence is preserved. Raw downloads, user-specific state, credentials, Playwright traces and installed dependencies are excluded from the repository.
