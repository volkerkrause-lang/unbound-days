# Google OAuth permissions and verification checkpoint

Development only, 29 December 2026. This is a reviewer preparation checklist, not verification approval or a public privacy policy. No Google account, live data, token, or secret is needed for the automated checks.

## Scope inventory and justification

The requested scope strings below use the prefix `https://www.googleapis.com/auth/` where indicated. Each sensitive scope must be justified and demonstrated using disposable synthetic accounts. Confirm classifications in the actual Google Auth Platform Data Access screen before submission.

| Scope | Purpose in Ringbound | Demo evidence |
|---|---|---|
| `openid email profile` | Identity-only account creation and sign-in. | Show signup without asking for calendar, tasks, contacts or Drive. |
| `userinfo.email` | Identity alias accepted by the independent broker; not an additional separately requested Workspace permission. | Confirm identity on consent and reconnect to the same account. |
| `calendar.events` | Read and edit appointments on a selected accessible calendar, including calendar fields required for planning. | Display a synthetic event, create/edit/delete a synthetic appointment on a permitted calendar; show the change in Google Calendar. |
| `calendar.calendarlist.readonly` | Let the user identify/select their available calendars without changing calendar sharing or subscription settings. | Choose among two synthetic calendars; confirm no sharing or calendar-list mutation. |
| `tasks` | Two-way Google Tasks integration, including task creation, completion, editing and deletion. | Create a synthetic Ringbound task; show it in Google Tasks, complete it and show the result in Ringbound. |
| `contacts.readonly` | Optional birthday/contact import, not general contacts editing. | Decline during initial connection, enable explicitly, preview/import a synthetic birthday only. |
| `drive.file` | Save and retrieve app-created or explicitly app-selected files for private personal backups and media. | Enable backup separately, create a synthetic backup and restore it; unrelated Drive files are not offered by Ringbound. |

The direct popup and independent broker request calendar and task access together; Drive is opt-in in these paths, and Contacts is opt-in in the independent broker. The legacy explicit Supabase Google integration requests limited Drive alongside calendar/tasks, with optional birthday contacts. Review whether the legacy route can be retired or narrowed **after** compatibility and real backup testing; do not remove existing users' access prematurely. Identity-only signup remains separate. There is no request for broad Drive, Gmail or unrestricted Calendar access in the three known authorization paths.

`tests/google-scope-contract.test.mjs` locks the exact outgoing identity, direct popup and broker scope sets, including optional flags and a synthetic attempted client scope injection. It intentionally fails if the scope contract changes. Scope additions require explicit purpose, privacy/consent review, current Google documentation and updates to this test. The test does not prove the Google Console configuration, existing OAuth grants, SDK defaults, separate project permissions or future new authorization paths.

## Before submitting

- Compare Branding, Audience, Data Access, Clients and Verification Center with this inventory, using the intended verified domain. Record only redacted screenshots, never tokens or client secrets. Separate development and production clients/projects and exact HTTPS origins/callbacks. Do not publish changes to production from this development checklist.
- Make the final verified-domain homepage, privacy policy, terms and support contact accessible without login. The privacy policy must accurately describe data accessed, storage/transfer, sharing, deletion and Google Limited Use compliance; do not publish draft legal claims before seller identity and actual behavior are confirmed.
- Record the complete consent flow in English, including the browser URL identifying the intended OAuth client, then each authorized feature above using invented appointments, tasks and contacts. Demonstrate denied optional consent gracefully, disconnect/reconnect, and deletion or revocation only with disposable accounts. Do not record passwords, access tokens, refresh tokens, genuine personal records or other accounts. Review the recording carefully before uploading it unlisted and providing its link to Google.
- Confirm project is intended for external users, all requested scopes are declared, and prepare scope explanations and demo link for review. Approval, production-mode behavior, actual token renewal and real cross-device integration remain unverified. Current backend quota restrictions prevent meaningful authenticated end-to-end testing.

## Official references

- [Sensitive scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)
- [OAuth policy compliance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)
- [Drive API scopes: per-file access](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [Calendar API scopes](https://developers.google.com/workspace/calendar/api/auth)
- [Tasks API scopes](https://developers.google.com/workspace/tasks/auth)
- [People API contact listing](https://developers.google.com/people/api/rest/v1/people.connections/list)
