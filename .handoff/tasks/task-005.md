# Task 005: Audit the register flow (report only, NO code changes)
Complexity: trivial      Model: haiku

## Goal
Find out, by reading code, whether registering creates an account, starts a session, and lands on the dashboard, and list any gaps against CLAUDE.md "Auth" section.

## Context to read first
- app/register/actions.ts
- app/register/RegisterForm.tsx
- app/register/page.tsx
- lib/auth.ts
- lib/db.ts
- prisma/schema.prisma  (the `User` model)
- proxy.ts  (is /register public when logged out? is a logged-in user bounced away?)
- app/(app)/layout.tsx  (what it needs to render the dashboard)
- CLAUDE.md  (section "Auth" only)

## Files to touch
- NONE. Do not modify any file.

## Questions to answer (with file:line evidence for each)
1. What fields does the form send, and are all labels in Bulgarian?
2. What does `registerAction` validate, and what rows does it create? Does a `restaurants`-like row exist in the schema, or is the restaurant name stored on the user (`businessName`)?
3. After success, is a session cookie set and where does the user land?
4. Any case where an error is thrown instead of returned (for example a unique-email race between findUnique and create)?
5. Does the form show the returned `error` text to the user?
6. Differences from CLAUDE.md "Auth" requirements (just list them).

## Acceptance criteria
- [ ] Each of the 6 questions answered with file:line evidence.
- [ ] Zero files modified.

## Commands to verify
None required. Do NOT start a server and do NOT touch the database.

## Do NOT
- Edit, create or delete any file.
- Run npm, npx or node.
- Guess: write UNKNOWN if the code does not answer a question.

## Report
Return your report as your final message using the report format in your instructions. (The architect files it.)
