# KukuTrack Firestore Security Specification

## 1. Data Invariants
1. No user can list `/farms` (`allow list: if false` at top level).
2. A farm document `/farms/{farmId}` is readable only by authenticated, email-verified users whose `uid` is present in `memberUids`.
3. A non-member can join `/farms/{farmId}` ONLY by knowing the unguessable SHA-256 `farmId` (derived locally from Farm Name + Secret PIN), AND only if `inviteLocked == false` and `memberUids.size() < 5`, and can only append their own `request.auth.uid` to `memberUids` plus `updatedAt == request.time`.
4. Once `inviteLocked == true`, no new device/UID can join even if they know the Farm Name and PIN.
5. Every subcollection (`/expenses`, `/mortalityLogs`, `/vaccines`, `/eggLogs`) requires `isParentFarmMember(farmId)` via parent `get()` lookup and strictly enforces `createdByUid == request.auth.uid` on create, immutability of `createdByUid` and `createdAt`, `request.time` on timestamps, and exact `hasAll` / `hasOnly` schema bounds.
6. No PII (emails, phone numbers, addresses) is stored in `/farms` or subcollections.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/farms/{farmId}` -> DENIED.
2. Unverified email (`email_verified: false`) attempting create/read -> DENIED.
3. Listing `/farms` collection (`getDocs(collection(db, 'farms'))`) -> DENIED.
4. Authenticated stranger calling `getDoc` on `/farms/{farmId}` when not in `memberUids` -> DENIED.
5. Stranger attempting to join `/farms/{farmId}` when `inviteLocked == true` -> DENIED.
6. Shadow field injection (`isAdmin: true` or `extraField: 123`) on expense create -> DENIED.
7. Identity spoofing (`ownerUid` or `createdByUid` set to another UID) -> DENIED.
8. Timestamp forgery (`createdAt` or `updatedAt` set to client timestamp instead of `request.time`) -> DENIED.
9. Value poisoning (negative `amountKes: -500` or invalid `category: 'hacked'`) -> DENIED.
10. String size poisoning (2000-character `title` or oversized `farmId`) -> DENIED.
11. Immutable field tampering (modifying `ownerUid` or `createdAt` on farm update) -> DENIED.
12. Cross-farm subcollection access (reading `/farms/otherFarm/expenses` when not in `otherFarm.memberUids`) -> DENIED.
