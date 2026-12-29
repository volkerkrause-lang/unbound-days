# Credential endpoint input limits

Development source only, 29 December 2026. The legacy Supabase Google and Box connection functions formerly read the entire request body into memory before enforcing its length (or, for Google, trusting the declared content length before reading). A deliberately slow or chunked request could consume an Edge Function's resources unnecessarily.

The handlers now require one well-formed Bearer credential and a verified user identity, accept JSON objects only, enforce their existing size ceilings as bytes (Google 16 KiB, Box 12,000 bytes), cancel reads exceeding those limits or a 3.5-second body deadline, and send generic no-store errors. Origin checks, encrypted token storage, exact authenticated user selection, provider endpoints and existing disconnect semantics remain unchanged. The object-body Supabase client invocation emits JSON; synthetic fixture now explicitly supplies that content type.

Tests in `tests/provider-connection-input.test.mjs` exercise both handlers with malformed authorization, wrong origins, oversized declared/actual streamed bodies, invalid UTF-8/JSON, wrong content types, cancellation, timeout, and successful account-bound disconnect. A mock Box exchange verifies encrypted refresh credentials and no exposed refresh token. Existing Google authenticated store/refresh and account-deletion tests are retained.

This is an input-resource bound, not distributed request rate limiting. Provider network and platform-level abuse limits still require separate review. The hosted Supabase functions are not deployed or tested here: actual authenticated checks require an isolated development project after the backend account service becomes available. No actual private accounts, credentials or data are used.
