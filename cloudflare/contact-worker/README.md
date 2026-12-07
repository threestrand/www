# Contact form Worker

Backend for the contact form at threestrandpartners.com/contact. Deployed in the **3Strand Partners** Cloudflare account as the Worker `3strand-contact`, served at `https://forms.threestrandpartners.com/contact`.

Flow: browser form → `POST /contact` → origin check, rate limit, field checks, honeypot → Cloudflare Turnstile verification (action `contact`, approved hostnames) → email to hello@threestrandpartners.com through Cloudflare Email Service, with the visitor's address as Reply-To.

A second route, `POST /download`, backs the white paper panel on the Insights page: name and work email, Turnstile action `download`, then an email to hello@ ("White paper download: …"). On success the page unlocks the PDF. Papers are listed in `PAPERS` in `worker.js`.

## Settings on the Worker (not in this repo)

| Name | Kind | Value |
|---|---|---|
| `EMAIL` | send_email binding | locked to `hello@threestrandpartners.com` (a verified destination address) |
| `LIMITER` | rate limit binding | 5 requests per 60 seconds per visitor IP |
| `ALLOWED_ORIGINS` | plain text | `https://threestrandpartners.com,https://www.threestrandpartners.com` |
| `TURNSTILE_HOSTNAMES` | plain text | `threestrandpartners.com,www.threestrandpartners.com` |
| `TURNSTILE_SECRET` | secret | Turnstile widget secret (never committed) |

The Turnstile sitekey is public and lives in `src/pages/contact.html` and `src/pages/insights.html`.

## Cost

$0 on the Workers Free plan: requests are well under the free daily allowance, Turnstile is free, and email to a verified destination address is free.
