# Task 008: Live register test (architect task, no builder)
Complexity: n/a (done by the architect)

## Goal
Prove end to end on the local dev server that registering a fake account creates the user, sets the session and lands on the dashboard; also that a second sign-up with the same email shows the Bulgarian duplicate message. Delete the fake account afterwards.

## Why no builder
Needs a browser and a live database, and creates data that must be cleaned up. Kept with the architect.

## Status
BLOCKED-ENV on 2026-10-22: database unreachable (see report-008, review-008).
