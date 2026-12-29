# Physical-device acceptance checklist

Development only. Baseline 0.4.474, 29 December 2026; always record the exact version tested, rather than assuming an installed app has updated. Automated browser layouts are useful regression evidence, not proof of real touch, microphone, Apple Pencil, operating-system notifications or provider app behavior.

## Preparation and safe evidence

- Use https://unbound-development.pages.dev/ only. Keep production, the owner's real notebook, private cloud files, connected accounts and existing installed app data untouched.
- Use a separate test device or browser profile with a disposable notebook; for actual installed-PWA, storage and offline tests use a persistent isolated profile/device, not private browsing. If safe isolation is unavailable, leave the case unverified. Do not clear real browser data, remove the owner's existing app, sign their Google account out, or revoke permissions for a real account.
- Create only invented tasks, appointments, diary pages, recipes and harmless media. Use no patient, contact, financial, or other genuine personal data. For media playback use an original Ringbound recording or a synthetic/authorized local file; external book apps use the tester's legitimate access without copying the book.
- Record date/time, build, OS/browser version, viewport/orientation, installed or browser mode, connected/offline state, case ID, pass/fail/block and short observed result. Do not record tokens, private messages, login details or the contents of a real notebook.
- Mark each case passed only after direct observation on the named physical device, not after a simulated viewport or a provider accepting a request. A blocked case is not a failure of an unrelated feature.

## Pass A — guest/local features (no backend authentication required)

| Case | Steps and expected result | Devices |
|---|---|---|
| A1 Start and layout | Open the cover; navigate Today, Week, Month, Notes and Planning Tools; rotate; close/reopen. Cover and notebook reliably appear; no invisible action, horizontal overflow or overlapping controls. Confirm icons and Add button alignment, ritual disclosures and month toggle. | Android, iPhone, iPad, desktop |
| A2 Day workflow | Add one dated task, one ritual, one reminder, two invented meals and one shopping list. Open the Day and select priorities/intention; Close the Day and retire/postpone a priority, reflect, reopen day notes. Move shopping independently of meals. Check each saved item remains on the intended date, no duplicates after reload. | Android, iPad, desktop |
| A3 Dictation | In a disposable note, dictate a short invented phrase; stop; type a second phrase; resume dictation at the cursor; stop. Move to a new task, reminder, intention and diary page. Verify new text appears in the selected field only and pre-existing text stays intact. Test permission denial and recover with no repeated prompt; no raw audio stored. | Android Chrome/PWA, iPhone/iPad Safari/PWA, desktop |
| A4 Handwriting | In a disposable drawing note and diary page, select pen, make three strokes, use highlighter, lasso two strokes and move, undo/redo, switch to typing, add another page. Verify other strokes/pages unchanged; check stylus/finger and Apple Pencil where supported. | iPad/Apple Pencil; Android stylus/touch; desktop mouse |
| A5 Diary | Pick a cover, engraving, paper and ink, open book, add entry and page, attach an invented image, reload. Verify personalization, layout and content survive; optional lock remains optional. Do not enable or change locks on the owner's diary. A temporary PIN/password test belongs only in the isolated disposable notebook; biometric support must be observed on the real browser. | Android, iPhone, iPad, desktop |
| A6 Reading Room | Select provider, open official app or website, choose authorized book, explicitly share/copy its book link back, Add & schedule, open from the selected Day. Verify link takes the tester back to intended book; provider's app is responsible for progress/play. Separately test authorized local audio seek, close/reopen and resume. | Android, iPhone/iPad, desktop where provider supports |
| A7 Nightfall | Pick a story OR sound, seek, set short sleep timer, observe fade/end and locked-screen behavior; optional Bluetooth controls. Download original audio, enable airplane mode, confirm playback and timer. Test background behavior separately from in-app playback. | Android, iPhone, iPad |
| A8 Offline and share | Install/launch isolated PWA; open online once, create invented note then switch airplane mode, edit, close/reopen, restore connection. Verify durable local edit; actual cross-device sync belongs in Pass B. Share harmless link via OS share sheet, explicitly select destination and verify no automatic unintended sharing. | Android, iPhone/iPad; desktop where supported |
| A9 Accessibility | Navigate with keyboard and screen reader (TalkBack, VoiceOver or desktop equivalent), increase text size, rotate, use reduced motion, tap compact icons. Controls have meaningful names; content fits/scrolls, selected fields and focus remain clear. | Each supported physical device |

## Pass B — only after separate development backend and disposable accounts are verified

Do not run this pass against a quota-restricted or shared production backend. No paid upgrade, new provider purchase, real customer invitation or backend activation is authorised by this checklist.

| Case | Steps and expected result |
|---|---|
| B1 Account isolation | Use two separate disposable identities A and B on isolated development. Create synthetic records and attachments as A. Verify B cannot see, mutate or reference them via the UI or authenticated API; repeat in reverse. Verify actual live RLS and sync grants, not merely the migration files. |
| B2 Google connection | Start identity-only signup, decline and separately approve optional integrations. Show calendar and tasks two-way sync; verify per-file Drive and optional contacts, sign-out/reconnect and real day-1/day-8 token behavior. Record scope/consent evidence without credentials. |
| B3 Cross-device | Make changes in A on Android, iPad and desktop; test reconnect/offline edits and concurrent changes. Verify appointments, notes, rituals, diary and recipe changes arrive with no duplicate or lost record. Compare exact intended account IDs; do not merge real data. |
| B4 Personal backup | Create encrypted backup of disposable text/media, verify user-owned cloud storage and restore into fresh isolated environment without overwriting existing entries. Try interrupted upload, missing media and duplicate restoration; prove actual restoration. |
| B5 Device notifications | Only after the development scheduler, authentication, private subscription and opt-in are enabled by the separately approved pilot. Set a uniquely labelled synthetic reminder 2–3 minutes ahead. Close the app/tab and lock the device; observe OS notification and tap deep link, then repeat edit, delete, recurring, duplicate/multiple devices, quiet hours, DST and offline scheduling. Record actual time and receipt, not just a successful push response. iOS/iPadOS requires installed Home Screen web app and supported notification permission; test with Focus off and document platform restrictions. |
| B6 Account removal | Only delete a disposable development account after exporting its synthetic records. Verify provider revocation where explicitly authorized, session rejection, user rows/media/shared links and notification cleanup; other disposable account untouched. Confirm any offline device or personal cloud material limitations, with no attempt to wipe the owner's files. |

## Stop conditions

Any apparent cross-account exposure, unconfirmed data loss, real-notebook mutation, misleading privacy claim, or unintended provider transaction is a stop-and-investigate failure. Do not proceed to billing, public launch or actual beta invitations. Escalate a short redacted result, not a screenshot containing personal content. Keep commercial, OAuth, legal, hosted notifications and backend gates distinct in the owner dashboard.
