# Ringbound content and dependency provenance checkpoint

29 December 2026, development only. This register is a release-review checklist, not a warranty that every asset or commercial use has been cleared. Original artwork and user data remain untouched.

| Group | Recorded evidence | Release review |
|---|---|---|
| Built-in notebook covers and atlas | `cover-art.md`, `cover-generation-prompts-20261026.json`, `cover-asset-manifest.json`, `recovered-cover-artwork.json` record generated designs, filenames and hashes. | Confirm the source/permission of recovered or user-supplied input artwork; do not assume a file hash proves ownership. |
| Desk, diary, tool-card, recipe and survey images | Repository asset folders; planning-library inventory preserves original tool artwork. | Complete provenance for image batches lacking a recorded creation/source receipt. No replacements or bulk deletion. |
| Founder portrait | Owner-requested About presentation. | Confirm permission for the final commercial publication, including any third-party photographer rights. |
| Nightfall | `nightfall/catalogue-inventory.json`, `cover-provenance.json`, `editorial-qa.md`, `soundscapes.md`, `narration-production.md`, `commercial-media-plan.md`. Original written content/illustrations, generated speech, procedural environmental sounds; preserve exact versions. | Check provider terms, any input licences and entitlement/media cost before selling. No exclusive copyright claim for generated artwork/voices. |
| Help narration and meditation | Existing audio assets and scripts/recording briefs. | Keep generation/provider receipts and ensure the user approves final meditation voice; no medical claims. |
| Species photos | `assets/plants/README.md` contains original Wikimedia credits, CC0 licence and exact source URLs. | Verify other external plant/photo searches per image; user attachments remain private and not default commercial artwork. |
| Local typefaces | Caveat, Patrick Hand, Kalam, Dancing Script and Playfair Display OFL files. | Retain notices; record source/version on any future font replacement. |
| Country and weather city datasets | `data/COUNTRIES_DATA_SOURCE.md`, `data/ODbL-1.0.txt`, `THIRD_PARTY_WEATHER_PLACES.md`; Natural Earth public-domain city index and MET Norway CC BY 4.0. | Check ODbL attribution/derivative database distribution obligations; provider's actual global weather traffic limit and terms at launch. |
| OCR, PDF, speech, authentication and QR libraries | Actual browser-bundle esbuild metadata and individual packaged runtime assets. Existing `THIRD_PARTY_*` documents. | Build now emits a consolidated `third-party-notices.txt`, accessible from About and offline; the Tesseract worker companion `.LICENSE.txt` is included byte-for-byte. Follow the actual notices on upgrades. |
| Imported user links, recipes, photos, external books and AI-generated material | User-provided or external provider content; app preserves references and separate personal storage. | Do not assert that imported material may be redistributed; no copying to shared default assets without permission. |

The English OCR wrapper's npm metadata declares MIT while upstream Naptha tessdata and Tesseract trained-data repositories state Apache 2.0. Both provenance facts are documented; the upstream licence and prebuilt wrapper/worker notices are kept. Upstream Buffer and ieee754 licence texts complement the exact worker companion notice. Files under `third-party-licenses/` were retrieved from official source repositories on 29 December 2026; these are supplementary source notices, not a claim that bundled versions have been independently legally audited. See https://github.com/naptha/tessdata and https://github.com/tesseract-ocr/tessdata_best, https://github.com/feross/buffer and https://github.com/feross/ieee754.

The generated notice inventory is based on packages that actually contribute bytes to browser builds, plus explicitly copied runtime assets; it is not an inventory of development-only tools or native packages that never ship to the browser. Any newly bundled package without local evidence fails the build rather than silently omitting its notice. The notice does not establish commercial rights for every third-party service, content source or all dependencies embedded inside prebuilt binaries. Final review remains required before paid launch.


## 30 December verification: country lookup and structured media evidence

The public country dataset contains 249 entries, and the deployed machine-readable
file was byte-identical to the development source. The data origin and complete
ODbL licence were both downloadable without sign-in; the About notices retain
both. The clarification in `data/COUNTRIES_DATA_SOURCE.md` expressly identifies
the adapted lookup dataset as ODbL and provides its machine-readable location.
It does not license any application or private customer content. See
https://opendatacommons.org/licenses/odbl/1-0/ (sections 4.4 and 4.6).

Of 351 tracked image/audio files under assets (excluding fonts), 118 have a
direct filename match in one or more of the four structured cover-generation,
recovered-artwork, and Nightfall cover provenance manifests. Every recorded
path existed and every recorded digest checked matched. The other 233 are not
thereby unlicensed: some have separate source records (for example plant
photos, narration, desk assets and soundscapes). Conversely, a filename or
digest match does not establish rights. Recovered images, the founder portrait
and undocumented default artwork need provenance/permission review before
commercial publication. Do not replace or delete the artwork merely to increase
the checklist percentage.

## 30 December: five new Planning Tools illustrations

The original generated contact sheet and each published WebP are identified by SHA-256 in `planning-tool-art-provenance.json`. These five new designs were created specifically for Ringbound (Build Your Own, Meditation, Reading Room, Shared Notes and Survey Studio), with no intentionally incorporated stock or competitor artwork. The [Europe Terms of Use](https://openai.com/policies/eu-terms-of-use/) were checked on 30 December 2026 for output ownership between the user and OpenAI, subject to applicable law. Generation provenance does not guarantee exclusive rights or clearance of arbitrary third-party claims. Older undocumented assets and the founder photograph remain subject to separate review.
