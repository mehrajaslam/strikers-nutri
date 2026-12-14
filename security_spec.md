# Security Specification — Strikers Nutrition

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the verified Firebase user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Subcollection documents (`/users/{userId}/meals/{mealId}` and `/users/{userId}/dailyLogs/{dayId}`) require the parent `/users/{userId}` document to exist (Master Gate) and enforce `ownerId == userId == request.auth.uid`.
3. All document IDs (`userId`, `mealId`, `dayId`) must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters.
4. No shadow/arbitrary keys are allowed (`keys().hasAll(...)` + `keys().hasOnly(...)` on create; `affectedKeys().hasOnly(...)` on update).
5. `uid` / `ownerId` and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/userA`.
2. Cross-user read on `/users/userB` while signed in as `userA`.
3. Cross-user list on `/users/userB/meals` while signed in as `userA`.
4. Unverified email user (`email_verified: false`) writing `/users/userA`.
5. Identity spoofing on create: `/users/userA` with `{ uid: "userB", ... }`.
6. Shadow field injection on create: `/users/userA/meals/m1` with `{ ..., isAdmin: true }`.
7. Client-forged timestamp on create: `/users/userA` with `createdAt` != `request.time`.
8. Immutable `ownerId` mutation on update of `/users/userA/meals/m1`.
9. Oversized string resource poisoning: `title` > 100 chars on `/users/userA/meals/m1`.
10. Invalid path ID poisoning: `/users/userA/meals/bad$id` (`$` disallowed).
11. Out-of-bounds calorie injection (`calories: -50` or `calories: 99999`) on meal write.
12. Orphaned subcollection write: creating `/users/userA/meals/m1` when `/users/userA` does not exist.
