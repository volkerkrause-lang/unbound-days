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
