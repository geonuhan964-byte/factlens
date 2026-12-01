# FactLens Firestore Security Specification

## 1. Data Invariants
1. A `users/{userId}` document may only be read or written by the authenticated user whose `request.auth.uid == userId` and `email_verified == true`.
2. Users cannot list the `/users` collection or read another user's PII (`email`, `displayName`).
3. A `citations/{citationId}`, `verifications/{verificationId}`, or `materials/{materialId}` subcollection document cannot be created, read (get), updated, or deleted unless its parent `users/{userId}` document exists and its `userId` matches `request.auth.uid`.
4. All document IDs (`userId`, `citationId`, `verificationId`, `materialId`) must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
5. `createdAt` and `updatedAt` timestamps must equal `request.time`; `createdAt`, `uid`, and `userId` are immutable on updates.
6. All string fields enforce strict `.size()` bounds; unknown/shadow fields are rejected via `.hasOnly(...)`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/user123`.
2. Authenticated `list` query on `/users` collection.
3. Authenticated User A reading `/users/userB` PII.
4. Creating `/users/userA` with `uid: "userB"` (identity spoofing).
5. Creating `/users/userA` with unverified email (`email_verified: false`).
6. Creating `/users/userA` with a shadow field `isAdmin: true` (shadow write).
7. Updating `/users/userA` attempting to mutate immutable `createdAt` or `uid`.
8. Updating `/users/userA` with client-forged `updatedAt` not equal to `request.time`.
9. Creating `/users/userA/citations/bad..id` (path variable poisoning).
10. Creating `/users/userA/materials/mat1` when parent `/users/userA` does not exist (orphaned subcollection write).
11. Creating `/users/userA/materials/mat1` with a 60,000-char `sourceText` or invalid `docType` (resource exhaustion / enum bypass).
12. Listing `/users/userA/verifications` or `/users/userA/materials` without matching `request.auth.uid == userId`.
