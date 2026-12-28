# Commercial audio delivery and source rights — 28 December 2026

## Measured assets, not projected storage
The current published build has 33 MP3s, 110,903,221 bytes (105.8 MiB). The Nightfall directory is approximately 101 MiB including covers; the other audio consists of the existing help narration and one meditation recording. All files are individually below the Pages 25 MiB limit, but volume of audio traffic is a separate commercial concern. No private diary, uploaded customer photo, voice recording, account data, model cache or work-in-progress manuscript is in the R2 migration allowlist.

The repository has a large amount of other artwork and optional on-device recognition model assets. They are not pretext for moving customer content to a company-owned bucket. Existing artwork, personal cloud and local-first flows remain untouched.

## Approved use of Cloudflare R2
Cloudflare's ordinary CDN service can restrict disproportionately audio-heavy delivery. Use an R2 Standard storage bucket specifically for released audio. The owner enabled R2 and created the private development bucket on 28 December 2026. All 33 approved recordings were verified byte-for-byte through the bound R2 routes before removing duplicate Pages output. This does not authorize further purchases. R2 is usage-billed, not an unconditional hard-spend-cap free service.

Current official R2 monthly included usage: 10 GB storage, 1m class A writes, 10m class B reads, free egress. Existing audio occupies roughly 0.111 GB (about 1.1% of the included storage). One upload per known content digest, no repeated uploads on ordinary app deploys. As of the announced January 2027 pricing change, additional Standard storage costs $0.0185/GB-month and reads $0.36/million beyond included usage (USD, rounded to billing units; tax/exchange excluded). Small beta should be within free usage. Example 40k monthly active × 20 listening days × 1 play × 3 object reads = 2.4m reads/month, within R2's included reads. Heavy usage 10 plays/day = 24m reads, $5.04 for excess R2 reads, not counting any other service. This is an illustrative scenario, not a guarantee; seek/playback varies by browser, and public abuse and all other account usage affect billing.

A same-origin Pages function with a private bucket keeps stable media URLs, range and seek compatibility, and existing offline verification. Each request invokes Pages Functions; their separately limited Free allowance and paid usage must be assessed before broad launch. Keep public free material and any future paid library distinct; the eventual paid module needs **server-enforced entitlement** before private media serving, not just a hidden UI button. Public original media may later be moved to a cached dedicated R2 custom domain if appropriate. Do not expose a public bucket, permissions for user content, or new billing without the agreed scope.

## Safe deployment sequence
1. Review and approve only the current explicit 33-file manifest. SHA-256 and length are pinned; no generated data, user uploads or untracked files are eligible. Verify Nightfall catalogue's existing integrity metadata agrees with the manifest. Preserve source assets and story IDs.
2. After approval, enable R2 Standard, create a dedicated private development bucket, upload by SHA-256 immutable object key, set content type audio/mpeg and custom SHA-256 metadata. Verify byte/hash/length of every object. Any missing/mismatched object blocks the release.
3. Bind bucket as RINGBOUND_AUDIO in the development Cloudflare Pages project, never the stable production project. The development fallback is existing static delivery while binding is absent. After verifying the bound routes, remove only those approved duplicate audio objects from the built Pages output, not the repository or local recordings. If a binding or object fails after transition, show unavailable rather than silently making premium material or private files public. Keep a known-good rollback that does not reintroduce unsafe history.
4. Test every story/sound, seeking, Safari/Android range requests, timers, offline verified download, offline restart, help narration, meditation and the approved media URLs. Test both full GET and byte ranges, HEAD, invalid range, corrupt/missing content. Monitor R2 reads and Pages invocation counts.
5. Before adding paying customers, settle paid-module catalogue and restrict downloads according to entitlement. Configure spend notifications and operational review; investigate at 70% allowance. No hard budget cap assumed. No new user-owned content in provider storage.

## Rights and attribution
The ten Nightfall manuscripts and visuals are original Ringbound content, as documented in the Nightfall editorial and cover-provenance records. Ten original procedurally generated environmental sounds contain no external samples or borrowed recognizable music. Finished story speech was generated in a one-off Gemini TTS workflow; existing catalogue is authoritative for Riko (four) and Algenib (six). Historical Kokoro documentation describes an earlier audition path, not the voices actually shipped. The Gemini terms say Google does not claim ownership over original generated content, while the operator is responsible for its use. One-off finished audio is distinct from selling live AI API access to UK users. Keep production manifests/receipts/voice and source hashes, record AI narration transparently, do not claim exclusive rights, and obtain legal review for launch and third-party inputs. Later lessons without approved recordings remain unrecorded. Do not send customer data to a narration API.

Sources checked:
- https://www.cloudflare.com/en-gb/service-specific-terms-application-services/
- https://developers.cloudflare.com/pages/platform/limits/
- https://developers.cloudflare.com/r2/pricing/
- https://developers.cloudflare.com/r2/get-started/
- https://ai.google.dev/gemini-api/terms
