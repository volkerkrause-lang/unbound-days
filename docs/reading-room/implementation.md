# The Reading Room — development
## Workflow
From Planning Tools (Learning or Planning & Projects), add an audiobook or
e-book by pasting a supported provider share link/ID and entering its title.
Set a calendar session (date, time, duration, recurrence, optional end date and
reminder). Tap an external-provider calendar entry to request the official
provider link; the provider controls playback, authentication, downloads,
DRM, exact chapter and resume. The app cannot report provider playback as
confirmed. Native-app launch depends on the operating system, installed
application, link and entitlement; the normal HTTPS provider website is the
fallback. Local audio and completed Ringbound Nightfall recordings use the
internal player with saved position, seek, speed, chapter markers and a sleep
timer. Only expressly approved meditation recordings appear. Local PDF/EPUB
files open via a download/reader handoff; record the page manually.

The Library includes search, favourites, filters, personal cover colours and
an optional compressed local photo, continue cards, completion, notes and
tags. Reading Plan lists upcoming sessions; recurring series definition,
exceptions and edits are retained in notebook calendar. Progress separately
logs actual audio listening minutes and manually entered minutes/pages;
weekly target and recent history are available. Export/merge import protects
existing records; it is metadata only, not a backup of large files.

## Storage and privacy
Metadata and player bookmarks are account/device-scoped browser storage.
Personal files and attached cover images stay in IndexedDB. No media is
uploaded to Supabase, no provider API key or password is requested, and
no separate paid service or database is required. File pickers can access
customer-owned cloud files where the OS permits. Audio users may need to
reattach the original file on a different device; file bytes are not part
of the private sync. Personal Drive sync is explicitly opt-in and transfers
only small verified immutable per-book, log and calendar session records.
Conflicting records are preserved rather than silently overwritten; sync
is checked on opening the Reading Room, changes and network recovery while
the tool is in use. The existing calendar has its usual small notebook sync.
A synced calendar entry can recover a minimal provider reference when the
book's library record has not arrived yet. Deleting a scheduled item creates
an explicit tombstone. No real provider content is fetched.

## Limitations
* Audible/Kindle/Libby and other services handle their own progress; their
  link may open the provider page rather than the exact player. Direct
  Spotify commercial streaming is restricted by Spotify policy.
* Browser-based background/lock-screen/headphone controls depend on OS
  support. Native Android/iOS physical-device verification is outstanding.
* Closed-app notifications are not claimed; the private development reminder
  service is provisioned but disabled pending authenticated backend verification. Existing foreground
  reminder setting is preserved. No action automatically opens an external
  app without a user tap.
* Private Drive sync uses the existing authorised personal Drive connection;
  the mocked incremental sync tests verify records and no media bytes;
  real-account opt-in still needs user testing.
* Metadata export is not a recovery copy of personal files; keep the original
  file in your local/personal cloud storage.

## Sources
- [Audible sync](https://www.audible.fr/help/article/listen-in-the-app?language=en_GB)
- [Amazon Kindle sync](https://digprjsurvey.amazon.co.uk/csad/help/node/GGFEXXS8Z7DPJSTN)
- [Libby progress sync](https://help.libbyapp.com/en-us/6137.htm)
- [Spotify commercial streaming restrictions](https://developer.spotify.com/business/documentation/web-playback-sdk/tutorials/getting-started)
- [Google Books API](https://developers.google.com/books/docs/v1/getting_started)

## Tests
`node --test tests/reading-room.test.mjs`: official provider link validation,
input sanitisation, calendar recurrence/midnight/skip, history, import, player
resume/seek/sleep and private incremental metadata sync using a fake Drive.
`node scripts/reading-room-browser-smoke.mjs`: six responsive desktop/iPad/phone
layouts, real local WAV playback and position across reload, provider handoff
with provider network mocked, calendar scheduling, manual progress, search
and preserved unrelated entries. Desktop also opens a scheduled local file
and an original Ringbound Nightfall recording. `READING_OFFLINE=1
READING_TEST_WIDTHS=390` uses the real service worker and network disconnect.
SVG/WebP artwork original, all existing app pictures preserved.
Account deletion targets only the matching device-scoped local library and media
records, including its private sync cache; server deletion and real account cleanup
remain subject to authenticated end-to-end verification.


## Simpler book connection

Choose the service first. Open its official library, select the individual title,
and use its Share / Copy link action. Return to Ringbound and paste the link
(explicit clipboard button where supported), or share to the installed Ringbound
PWA and choose **Add to Reading Room** in the existing Quick Preview. The book
title can be taken from supplied share text or a readable link slug; otherwise
enter an optional reminder label. No provider password, OAuth scope, catalogue
scrape or paid API is needed. The picker cannot browse a private provider library
inside Ringbound. The external service handles account access, playback and resume.

**Add & schedule** opens a short date/time/repeat form with an at-start reminder
and a 30-minute default. Author, narrator, cover, notes, tags, duration and
advanced scheduling options remain available in closed disclosures. Local files
and Ringbound audio use the same simple path. A known duplicate book link reuses
the shelf record. Individual provider links are required, not the library
homepage. Provider short links are opaque and are saved for direct opening, not
expanded by Ringbound. Actual native app handoffs on physical devices remain
unverified, and the web share target is available only on supporting installed
PWAs.

At-start reading reminders now participate in the existing private Web Push
delivery projection when that service is enabled. Earlier lead-time reminders
remain foreground-only because moving a monthly occurrence across midnight is
not a valid recurrence transform. The development push service is still disabled
while real authenticated verification is blocked; no closed-device alert is
claimed. No media or provider content is fetched, uploaded or streamed by
Ringbound for external books.

Official guidance for sharing: [Audible](https://www.audible.co.uk/help/article/share-a-title),
[Spotify](https://support.spotify.com/authors/article/finding-audiobook-url/),
[Libby](https://help.libbyapp.com/en-us/6210.htm),
[Apple Books](https://support.apple.com/guide/books/share-book-or-audiobook-information-ibks3b8c08a0/mac).

## Concurrent local edits

Local shelf saves now rebase changed records against the latest stored library. Disjoint edits from two tabs preserve both records and history; when the same record has changed, a conflicting draft remains visible and the saved library is left intact. Explicit deleted records cannot return through an older import, a stale calendar reference or a conflicting private revision. Browser localStorage is not a transactional multi-tab database: simultaneous cross-process writes remain a limitation, and physical-device/personal-cloud testing is pending. The synthetic browser regression tests sequential interleaved saves and conflicting drafts.
