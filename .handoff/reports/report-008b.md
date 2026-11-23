(Written by the architect: architect task, no builder. Retest of task 008 after Docker was restarted.)

# Report 008b: live register test
Status: DONE

## Steps and observed results (dev server on port 3110, built-in browser)
1. DB probe: `docker exec ... select count(*) from "User"` returned 1 (the real admin user). Docker is back.
2. First page load was blank: console/server log showed "Could not find the module ... RegisterForm.tsx#RegisterForm in the React Client Manifest". Cause: stale Turbopack dev cache (`.next/dev`). Fix: stopped the server by port, deleted `.next/dev`, restarted. Page then rendered.
3. Registered fake account (email architect-test-008@example.test, restaurant "Тест Ресторант"): browser landed on `/` (dashboard), sidebar shows "Тест Ресторант".
4. Database check: new row exists, businessName = "Тест Ресторант", passwordHash starts `$2b$` (bcrypt, not plain text).
5. Clicked "Изход": landed on `/login`.
6. Registered the same email again: form stayed on /register and showed "Вече съществува акаунт с този имейл."
7. Cleanup: `DELETE 1` for the fake email; `select email from "User"` now lists only admin@stockline.app. Dev server on 3110 stopped (0 listeners).

## Not verified
- The P2002 race branch itself (needs two simultaneous requests). The sequential duplicate check above exercised the earlier `findUnique` path.
- Logging in again with the fake account (deleted before this was tried).
- Phone-width layout (viewport was 1024x768).
