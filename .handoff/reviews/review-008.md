# Review 008
Verdict: BLOCKED-ENV

## Evidence
- Server log: `POST /register 500`, Prisma P1017 ConnectionClosed at actions.ts:24.
- Direct database probes through Docker hang (60 s and 20 s, no output).
- Build and type checks are unaffected (`npm run build` exit 0 on 2026-10-22).

## Needed from the user
- Restart Docker Desktop (or `wsl --shutdown`, then reopen Docker). Do not restart it from the agent: it also runs another project's containers.

## After the restart
1. Re-run the test (fresh dev server, fresh fake account).
2. Query the User table for the test email, then delete that row. Confirm it is gone.
3. Also check a second sign-up with the same email shows the Bulgarian duplicate message.
4. Replace this review with an ACCEPT or REJECT review-008b.
