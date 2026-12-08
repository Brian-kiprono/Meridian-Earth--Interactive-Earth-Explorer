# Meridian Earth — Firestore Security Specification

## Data Invariants

1. **Zero-Trust Default Deny**: Every document path not explicitly matched is denied (`allow read, write: if false`).
2. **Strict Owner Isolation**: All user profiles, preferences, collections, saved places, and exploration history reside under `/users/{userId}` and are strictly readable/writable only when `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
3. **Immutable Ownership & Timestamps**: `ownerId` / `uid` and `createdAt` cannot be modified after document creation; `createdAt` and `updatedAt` / `visitedAt` must equal `request.time`.
4. **Coordinate & Boundary Enforcement**: `latitude` must be in `[-90, 90]`, `longitude` in `[-180, 180]`, and every string field is bounded by explicit `.size()` limits.
5. **Relational Referential Integrity**: When a `SavedPlace` specifies a non-empty `collectionId`, the parent `/users/{userId}/collections/{collectionId}` document must exist.

## Dirty Dozen Adversarial Payloads (Must All Be Rejected)

1. **Unauthenticated Write**: Create `/users/u1/places/p1` with `request.auth == null`.
2. **Unverified Email Write**: Create `/users/u1/places/p1` with `email_verified == false`.
3. **Cross-User Read**: User `u2` attempting `get` or `list` on `/users/u1/places`.
4. **Owner Spoofing**: User `u1` creating `/users/u1/places/p1` with `ownerId: "u2"`.
5. **Shadow / Ghost Field Injection**: Creating a `SavedPlace` with extra field `isAdmin: true` or `role: "superuser"`.
6. **Document ID Poisoning**: Creating `/users/u1/places/invalid$id!with/spaces` or >128 chars.
7. **Timestamp Forgery**: Creating a `SavedPlace` with a backdated client timestamp instead of `request.time`.
8. **Immutable Field Mutation**: Updating `ownerId` or `createdAt` on an existing `SavedPlace`.
9. **Value Type Poisoning**: Updating `latitude` to `"not-a-number"` or `999` (`> 90`).
10. **Oversized Payload (Denial of Wallet)**: Setting `notes` to a 5000-character string (`> 1000`).
11. **Orphaned Collection Reference**: Creating a `SavedPlace` with `collectionId: "nonexistent_col"` when that collection document does not exist.
12. **Blanket User Enumeration**: Attempting `list` on `/users` collection.
