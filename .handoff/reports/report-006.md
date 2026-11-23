(Filed by the architect; condensed from the builder's final message.)

# Report 006
Status: DONE
## Files changed
- app/register/actions.ts: `db.user.create` wrapped in try/catch; P2002 returns the Bulgarian duplicate-email error, anything else is re-thrown; `createSession` and `redirect` stay outside.
- app/register/RegisterForm.tsx: label "Название на ресторанта" -> "Име на ресторанта".
## Commands run (by builder)
- `npx tsc --noEmit`: no output, exit 0
- `npx eslint app/register`: no output, exit 0
## Not done / unsure
- `npm run build` not run. The P2002 path was never exercised against a live database.
