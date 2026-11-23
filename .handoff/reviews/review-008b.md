# Review 008b
Verdict: ACCEPT (supersedes review-008 BLOCKED-ENV)

## Evidence
- Register -> lands on `/`, restaurant name shown; DB row present with bcrypt hash; logout -> /login; duplicate email -> Bulgarian error; test row deleted and confirmed gone.
- Phase 1 self-check from CLAUDE.md (register -> login -> dashboard shell with navigation) is now met for register, logout and dashboard. Login with a fresh account and the phone-width check remain for the visual pass.

## Notes
- The dashboard showed real inventory numbers belonging to the admin account to a brand-new account (single-tenant data model, all users see the same data). This is a known, intentional design per lib/auth.ts, but it matters for production: every registered user would see the same inventory. Flag to the user.
