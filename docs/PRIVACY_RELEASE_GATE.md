# Ringbound privacy release gate

No real user records, financial figures, diary text, appointments, photos, credentials, exported notebooks or personal backups may be committed or placed in a public build. Use clearly fictional fixtures and generated demo media. Developer data is never example data.

Every commit and push from the development checkout should also be checked against the exact staged files or Git commit tree before publishing; install the private pre-commit and pre-push hooks on every authorised development computer. Do not bypass them. After a history cleanup, old development histories must never be pushed or merged back.

Every development and production build must pass the automated privacy tripwire before creating publishable output. It checks the exact neutral budget starter, tracked file names, common credential signatures (including Google OAuth client, access and refresh tokens, Stripe webhook signing secrets) and privileged Supabase keys. It is intentionally conservative; findings identify only the affected file and rule, never the matched secret. It cannot recognise all personal data, especially photographs, audio and arbitrary text. Review every new content asset and changed file for real personal information before committing.

For commercial readiness:
- Keep development, staging and production accounts and storage separate. Use minimum scopes and privileges.
- Test authenticated access with two synthetic accounts: cross-account reads, writes, exports, file links, deletion, session switching, offline cache and logout. Server-side row-level security is mandatory; the interface alone is not an access boundary.
- Exclude private content from logs, error reports, crash dumps and telemetry. Do not expose it through notifications.
- Keep private media in encrypted local or owner-controlled private storage, with tested backup/recovery and explicit export.
- Require reviewed privacy information, consent where appropriate, data-access/deletion/recovery and support processes before accepting paying customers.
- On a suspected disclosure: stop affected releases, contain public copies, preserve private evidence securely, assess the scope and impact, request provider cache removal if needed, and verify remediation. Review notification obligations promptly. Never repeat personal data in a public ticket.

Automated checks are a tripwire, not proof of anonymity, encryption, compliance or a complete security audit. A clean build must not be presented as commercial approval until all release gates are validated.
