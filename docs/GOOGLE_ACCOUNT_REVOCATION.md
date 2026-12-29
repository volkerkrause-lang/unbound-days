# Account deletion: Google revocation boundary

The new server-only legacy grant helper in `supabase/functions/_shared/google-revocation.js` is tested using synthetic identities and mock provider responses. It is not yet wired into or deployed to the current account deletion endpoint. No live grants have been revoked.

Google's documented HTTPS POST token revocation endpoint invalidates authorisation across clients within the same Google Cloud project ([Google developer documentation](https://developers.google.com/identity/protocols/oauth2/web-server#tokenrevoke)). Its effects are broader than signing out on one device, and propagation can take time.

A future account-deletion orchestrator must:

1. Verify the current Ringbound session and freshly reauthenticate the same user. Obtain explicit confirmation that removing Google access can affect every client within the associated Google project.
2. Load only that user's encrypted legacy connection row, selecting `user_id, google_sub, refresh_ciphertext` from `google_connections`. Require its Google subject to match the reauthenticated account's verified identity.
3. Decrypt on the trusted server, call the fixed revocation URL using a form body, not a query string, and accept only the documented success response. On failure, leave the encrypted grant intact for retry or safe manual resolution.
4. Delete only the exact row using conditional equality on all three selected fields. If a newer grant has replaced it, stop and reconcile; never delete the newer row or report that all Google access was revoked.
5. Separately address the account's direct-device and broker grants: no legacy row is not proof of no external authorisation. Do not use unrelated device cookies or a different Google subject. Provide a user-confirmed Google account permissions review when verified server revocation is impossible.
6. Delete per-account notification delivery projections and other personal server-side data as part of the same authorised deletion process, then verify final account deletion. Do not delete personal cloud backups or Google calendar/task files without a separate user decision.

Keep ordinary disconnect and sign-out unchanged. Live verification of Google revocation, fresh account identity, D1 purge, and Supabase cascade/session invalidation remains a release gate. Do not deploy the backend into a shared or production account for tests.

## Startup during a quota restriction

An expired local session previously waited for the Supabase SDK's retry window, leaving the desk blank for about 30 seconds under HTTP 402. Normal startup now has a 1.5-second local fallback deadline, only if the persisted identity and refresh/access values are still present and consistent and there is no OAuth callback or local deletion receipt. The fallback selects the existing device notebook; it never authorises online access. Notebook cloud synchronisation is suspended while authentication is unresolved. A late definitive sign-out or account identity change locks and reloads the correct scope. A user may reconnect Google independently without delaying first paint; its verification and the owner-only dashboard remain separate. Synthetic tests cover quota, revoked session and a late different-account response.
