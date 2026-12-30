# Account deletion: development validation

Account deletion is a sensitive operation. This change is source-only and must not be deployed to a production or shared Supabase project from a development branch.

The authenticated user and freshly password-verified user must have the same ID, and verification must return a fresh session. The server uses that session JWT to request Supabase global sign-out before deleting the authenticated Auth user. No caller-supplied user ID or JWT is used for revocation. If global sign-out is not confirmed, account deletion does not proceed. If user deletion is rejected after sign-out, the user may have to sign in again to retry. Do not erase local data on an unconfirmed response.

Global sign-out terminates refresh sessions; it does not immediately invalidate every previously issued access JWT. The actual deployment must verify session and user checks on security-sensitive endpoints, short access-token lifetime, owner-scoped RLS and cascade behavior. Supabase deletion and token revocation are not a substitute for these checks.

## Remaining gated validation

Use separate disposable synthetic users and an isolated development backend when it is available. Do not use the owner's actual planner or cloud account.

1. Open the same disposable account on two clients; retain a synthetic old session in the test harness.
2. Verify incorrect password, wrong account and unconfirmed global sign-out cannot trigger deletion.
3. Delete the disposable account after fresh verification. Verify all refresh attempts fail, owned server records are deleted, and the other disposable account remains intact.
4. Test outstanding access JWTs against each sensitive endpoint until expiry; require denied access, not a merely hidden UI.
5. Verify the connected Google provider grant is revoked only following informed confirmation of its project-wide scope. Independent Google broker, Box, reminder scheduler D1, personal cloud files and exports each need separate verification; none are claimed erased here.
6. Verify a failed or interrupted deletion preserves unsynced local records for export and recovery. Confirm browser cleanup only after an authenticated positive deletion response.

The existing handler's tests exercise identity binding, request bounds, fixed errors and the revocation-before-deletion ordering without network requests or real records. Live Supabase quota restrictions mean the backend is not deployed or verified.

References: [Supabase administrative sign-out](https://supabase.com/docs/reference/javascript/auth-admin-signout), [global sign-out and JWT limitations](https://supabase.com/docs/guides/auth/signout), [user management and deletion](https://supabase.com/docs/guides/auth/managing-user-data).
