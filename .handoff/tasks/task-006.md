# Task 006: Register: handle duplicate-email race, fix Russian label
Complexity: trivial      Model: haiku

## Goal
(a) If `db.user.create` fails because the email already exists (Prisma error code `P2002`), `registerAction` returns the existing Bulgarian error `{ error: "Вече съществува акаунт с този имейл." }` instead of throwing. (b) The restaurant-name label uses the Bulgarian word "Име" instead of the Russian "Название".

## Context to read first
- app/register/actions.ts
- app/register/RegisterForm.tsx

## Files to touch
- app/register/actions.ts  (modify)
- app/register/RegisterForm.tsx  (modify)
Only these.

## Acceptance criteria
- [ ] In actions.ts only the `db.user.create(...)` call is wrapped in try/catch, and the result is assigned to `user` (declare it so TypeScript knows it is defined after the try/catch).
- [ ] In the catch: if the error is an object whose `code` property equals the string "P2002", return `{ error: "Вече съществува акаунт с този имейл." }`; any other error is re-thrown with `throw e`.
- [ ] Do NOT import anything new for this: check the code with `typeof e === "object" && e !== null && "code" in e && e.code === "P2002"`.
- [ ] `createSession(user.id)` and `redirect("/")` stay OUTSIDE the try/catch (redirect works by throwing and must not be caught).
- [ ] RegisterForm.tsx line with the label reads `<Label>Име на ресторанта</Label>`. No other text changes.

## Commands to verify
- `npx tsc --noEmit` prints nothing (can take over 2 minutes; use a long timeout).
- `npx eslint app/register` prints nothing.

## Do NOT
- Edit any other file, add dependencies, or start a server.
- Change any other message or logic.

## Report
Return your report as your final message using the report format in your instructions. (The architect files it.)
