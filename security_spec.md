# KukuTrack Firestore Security Specification

## 1. Data Invariants
1. Listing `/farms` is strictly restricted to verified members (`isVerified() && isFarmMemberDoc(existing())`), so users can only query flocks whose `memberUids` includes their own UID.
2. A farm document `/farms/{farmId}` is readable only by authenticated, email-verified users whose `uid` is present in `memberUids`.
3. A non-member can join `/farms/{farmId}` ONLY by knowing the unguessable SHA-256 `farmId` (derived locally from Farm Name + Secret PIN), AND only if `inviteLocked == false` and `memberUids.size() < 5`, and can only append their own `request.auth.uid` to `memberUids` plus `updatedAt == request.time`.
4. Only the flock owner (`existing().ownerUid == request.auth.uid`) can modify `inviteLocked`, `name`, `arrivalDate`, `initialChicks`, `trayPriceKes`, or delete the farm. Joined partners can only update `currentLiveChicks` (for mortality adjustments) and `updatedAt`.
5. Once a vaccine reaches `'completed'`, updates are strictly restricted to `'status' == 'completed'`, valid `completedDate`, `costKes`, `notes`, and `updatedAt` (no reverting status or altering scheduled milestone metadata).
6. Every subcollection (`/expenses`, `/mortalityLogs`, `/vaccines`, `/eggLogs`) requires `isParentFarmMember(farmId)` via parent `get()` lookup and strictly enforces `createdByUid == request.auth.uid` on create, immutability of `createdByUid` and `createdAt`, `request.time` on timestamps, and exact `hasAll` / `hasOnly` schema & numerical bounds.
7. No PII (emails, phone numbers, addresses) is stored in `/farms` or subcollections.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/farms/{farmId}` -> DENIED.
2. Unverified email (`email_verified: false`) attempting create/read -> DENIED.
3. Unscoped listing of `/farms` collection without matching `memberUids` filter -> DENIED.
4. Authenticated stranger calling `getDoc` on `/farms/{farmId}` when not in `memberUids` -> DENIED.
5. Stranger attempting to join `/farms/{farmId}` when `inviteLocked == true` -> DENIED.
6. Non-owner farm partner attempting to unlock `inviteLocked: false` or alter `initialChicks`/`name` -> DENIED.
7. Shadow field injection (`isAdmin: true` or `extraField: 123`) on expense create -> DENIED.
8. Identity spoofing (`ownerUid` or `createdByUid` set to another UID) -> DENIED.
9. Timestamp forgery (`createdAt` or `updatedAt` set to client timestamp instead of `request.time`) -> DENIED.
10. Value poisoning (negative `amountKes: -500`, `traysCount: 0 && looseEggs: 0` with inflated `totalIncomeKes`, or invalid `category`) -> DENIED.
11. String size poisoning (2000-character `title` or oversized `farmId`) -> DENIED.
12. Cross-farm subcollection access or reverting a `'completed'` vaccine back to `'upcoming'` -> DENIED.
