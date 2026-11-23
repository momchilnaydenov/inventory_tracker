(Filed by the architect; condensed from the builder's final message.)

# Report 007
Status: DONE
## Files changed (all created)
- app/(app)/loading.tsx: server component, spinner + "Зареждане…"
- app/(app)/error.tsx: client component, "Нещо се обърка", retry button via `unstable_retry`
- app/error.tsx: same, full-screen
## Commands run (by builder)
- `npx tsc --noEmit`: no output, exit 0
- `npx eslint` on the three files: no output, exit 0
## Not done / unsure
- Builder did not read the Next docs files (relied on the task text); no browser check.
