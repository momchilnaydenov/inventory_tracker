(Filed verbatim by the architect; the builder cannot write files.)

# Report 004
Status: DONE
## Files changed
- lib/auth.ts (getSessionUserId: removed `store.delete(SESSION_COOKIE)`; invalid token now returns null; added comment explaining why)
## Acceptance criteria
- getSessionUserId() no longer calls store.delete or any cookie write: MET - the edited function only calls store.get. Edit succeeded. I did not re-read the file after the edit.
- Missing or invalid token returns null: MET - `if (!token) return null;` is unchanged, and `if (!payload) return null;` replaces the delete block.
- Valid token still returns payload.sub: MET - `return payload.sub ?? null;` is unchanged.
- destroySession() and createSession() unchanged: MET - I did not touch them. destroySession still calls store.delete.
- Short comment explains why: MET - the comment says cookie writes are only allowed in Server Actions / Route Handlers, and that an invalid token is treated as logged out.
## Commands run
npx tsc --noEmit
(no output) tsc exit: 0
npx eslint lib/auth.ts
(no output) eslint exit: 0
## Not done / unsure
- I did not read AGENTS.md. The task's Next 16 cookie constraint is stated in the task itself, so I applied it as given.
- I did not run the curl test; the task assigns it to the architect.
- app/(app)/layout.tsx already does `if (!userId) redirect("/login")`, so a null return redirects as the task expects. I read it but did not run it.
## Blockers
None.
