# Local SQL migration isolation gate

Run `npm ci` in the repository and then:

```sh
node scripts/rls-local-isolation-audit.mjs
```

The test imports the locked PGlite development dependency and applies every
checked-in Supabase migration in filename order to a disposable **in-memory**
PostgreSQL database. It makes no network calls and needs no account, token,
Supabase CLI, secret, real record, or hosted database. A synthetic auth schema
models `auth.users`, `auth.uid()`, `auth.role()`, and the three database roles;
permissive legacy default grants deliberately exercise the migrations' explicit
revocations. Only the test administrator seeds and deletes the synthetic A/B
accounts. The script logs migration content hashes, catalog table names, and
test outcomes; its fixtures are fictional.

The acceptance gate requires all 20 named application tables to have RLS, and
checks direct INSERT/UPDATE/DELETE denial for anon and two authenticated users,
authenticated owner-only SELECT and incremental notebook RPCs, service-role
grants, survey owner/draft/response isolation and deliberate public links, shared
notes, owner-only actions, membership revocation, token-scoped guest access,
photos/covers/undo, the anonymous SECURITY DEFINER execute allowlist, synthetic
account deletion cascades and B's survival. A simulated stale A identity cannot
read private rows or recreate the notebook after deletion. New or renamed
tables must be added to the explicit table guard and given appropriate access
and cascade fixtures before the gate passes.

This is a reproducible **local migration test**, not proof of the live service.
It does not verify deployed migration parity, hosted default grants or Data API
schema exposure, actual JWT issuance/verification/session revocation, auth
provider integration, Storage policies, Edge Function behaviour, or live account
deletion. Repeat the two-disposable-account end-to-end test against an isolated
verified development backend when its quota allows it; do not use real records.

Privacy/retention distinction: a deleted member's rows and pins are removed,
while content already placed in another owner's shared note is not necessarily
identifiable by author (entries have no author ID). Anonymous survey submissions
are likewise not attributable to a Ringbound account by user ID. Do not promise
that account deletion removes every previously shared contribution or survey
response. Confirm support and lawful deletion/retention handling before launch;
never delete someone else's shared note solely because one member leaves.
