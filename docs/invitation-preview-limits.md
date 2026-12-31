# Public invitation preview resource protection

The guest invitation image is intentionally public for messaging and email preview
crawlers. It generates a PNG from the supplied display title only; the actual
access token stays in the URL fragment and is not sent to the preview endpoint.
A display title explicitly shared in an invitation may be visible to recipients,
their messaging preview providers, and infrastructure serving the link. This is
not an authenticated private notebook-data endpoint. Do not place sensitive
information in a shared invitation title.

Development adds bounded, in-memory limits before generating PNGs: up to 60
requests per edge client per minute, 180 total per Worker isolate per minute,
four image generations concurrently, and an 8192-character URL ceiling. The
bounded client map is reused from the existing preview and recipe-import
limiter. Limits are temporary, not stored in a database. No title or client IP
is logged by the new code. All results, including errors, are private/no-store
and noindex. Existing title sanitisation and illustration are unchanged.

This is a local resource safeguard, not a global abuse-control solution:
Cloudflare isolates can scale independently, and edge clients can be shared.
A commercial release still requires verification of account authentication rate
limits and, if warranted by actual traffic, a centrally coordinated protection
strategy across all public routes. Do not enable paid services solely on the
basis of this local change. Tests use synthetic clients and titles; no live
customer data or external messaging service was used.

## Shared public network-work budget (development candidate)

Link metadata and recipe import now share a short-lived per-isolate budget:
12 network jobs in flight and 180 admitted jobs per minute, in addition to
their existing per-client limits (30/min and 8/min). Requests from cross-origin
browser pages cannot trigger recipe imports. Both routes validate the
Cloudflare-supplied address before using it as a transient key, and release
their slot regardless of valid/invalid input or external request failure. No
URLs, IP addresses or recipe data are recorded by the budget. All tests use
mock fetch calls and invented requests. The guard keeps the existing response
limits, timeouts and host/redirect checks; it is not a proof of DNS pinning.

This is **not** a global rate limit or a new billing guarantee. For the
verified custom-domain production release, evaluate the single free-plan WAF
rate-limiting rule on these public API paths, and measure legitimate traffic
before setting thresholds; the current pages.dev development hostname and
Supabase authentication are separate boundaries. Keep the existing in-memory
guards regardless. No WAF configuration, paid feature, database binding or
provider change is part of this candidate. Sources: [Cloudflare WAF plan
features](https://developers.cloudflare.com/waf/), [rate-limit
rules](https://developers.cloudflare.com/waf/rate-limiting-rules/), [Pages
Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/).
