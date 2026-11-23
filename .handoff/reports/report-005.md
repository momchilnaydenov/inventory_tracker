(Filed by the architect; condensed from the builder's final message. All line numbers below were spot-checked by the architect.)

# Report 005 (audit, no code changes)
Status: DONE

## Answers
1. Fields: restaurantName, email, password (RegisterForm.tsx:14,18,22). Labels Bulgarian except "Название на ресторанта" (:13), which is the Russian spelling. Browser-side only: required, type=email, minLength=6.
2. Server validation (actions.ts:17-27): all fields required; password >= 6; duplicate email check. No server-side email format check. Creates ONE `User` row (actions.ts:30-36). No `restaurants` model exists; restaurant name is `User.businessName` (schema.prisma:38).
3. `createSession(user.id)` (actions.ts:38) then `redirect("/")` (:39). proxy.ts only checks cookie presence; layout verifies the JWT.
4. Race: `findUnique` (:24) then `create` (:30) are not atomic; two simultaneous sign-ups with the same email make the second `create` throw a Prisma unique error. No try/catch, so the user sees the default error page, not a Bulgarian message.
5. Returned errors are shown (RegisterForm.tsx:24). Thrown errors are not.
6. CLAUDE.md differences: no `restaurants` table (single-tenant `User`, intentional); `proxy.ts` instead of `middleware.ts`; no `loading.tsx` / `error.tsx` anywhere under app/.

## Not done / unsure
- app/login/page.tsx not audited.
- app/(app)/page.tsx content not checked.
- No live registration test was run (read-only task).
