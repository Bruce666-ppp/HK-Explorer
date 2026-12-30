# Security and privacy

Please use the repository's private vulnerability reporting channel when available. Do not publish credentials or personal information in issues or logs.

The static client has no account backend or automatic reservations. Search criteria, chat turns and manually entered origins are held in browser memory. Local storage holds only UI preferences, selected event IDs, plan edits, saved status, tags and manually confirmed links. Clear or export these in Settings. An export can contain private information. Never enter a signed or private link as a community suggestion.

The service worker caches same-origin app files and public data only. Public map tiles load on a map view. The HKO forecast is requested for outdoor searches. Following an external directions link shares a selected station or previous stop and destination (never typed origin text) with the map provider. No automatic device geolocation is requested. Submitted links are parsed locally and never fetched by the importer. Data collection uses fixed HTTPS endpoints, rejects redirects and DTDs, and restricts payload size.

Optional local explanations require an existing [Ollama](https://docs.ollama.com/faq) service with `OLLAMA_NO_CLOUD=1`. Keep it on loopback. From the locally served app, choose Settings → Check local models, then select a model and request an explanation on a detail page. The app sends only rule labels to 127.0.0.1. No model can change event data, price or ticket status. Inference is unavailable on the public site. No wildcard CORS or public model endpoint is needed.
