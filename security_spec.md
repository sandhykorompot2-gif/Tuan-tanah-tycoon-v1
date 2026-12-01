# Security Specification — Tuan Tanah Tycoon Firestore Rules

## 1. Data Invariants
1. Every document ID (`uid`, `docId`) MUST match `^[a-zA-Z0-9_\-]+$` and be <= 128 characters.
2. `player_directory/{uid}` MUST NOT contain PII (no email, phone, address). Writes are restricted strictly to the authenticated, email-verified user whose `request.auth.uid == uid`, and `createdAt` is immutable and server-generated (`request.time`).
3. `users/{uid}/private/save` is strictly private: only `request.auth.uid == uid` with `email_verified == true` may read or write, and `uid` + `createdAt` are immutable.
4. No unvalidated shadow fields: every `create` validates exact `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` validates `isValidEntity(incoming())` and `incoming().diff(existing()).affectedKeys().hasOnly(...)`.

## 2. "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated write to `/player_directory/user1`.
2. Authenticated write to `/player_directory/victimUid` by `attackerUid` (UID spoofing).
3. Authenticated write with `uid` field in body differing from `request.auth.uid`.
4. Shadow field injection (`isAdmin: true`) on `/player_directory/{uid}` create.
5. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time`.
6. Unbounded `name` > 32 characters (`"A".repeat(200)`).
7. Unverified email (`email_verified: false`) writing to `/player_directory/{uid}` or `/users/{uid}/private/save`.
8. Modifying immutable `createdAt` or `uid` during `update` of `/player_directory/{uid}`.
9. Non-owner reading `/users/victimUid/private/save`.
10. Writing to invalid path `/users/{uid}/private/other_doc` (only `docId == 'save'` permitted).
11. Negative `netWorth` or out-of-range latitude (`lat: 250`) in `/player_directory/{uid}`.
12. Unlisted collection write to `/admins/{uid}` or `/arbitrary/{doc}` (blocked by default-deny catch-all).
