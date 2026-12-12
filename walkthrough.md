# Security Summary

**Reviewed Files**: 14 (`firestore.rules`, `firebase-blueprint.json`, `src/lib/firebase.ts`, `src/lib/farmService.ts`, `src/lib/pdfReport.ts`, `src/App.tsx`, `src/components/AuthFarmGate.tsx`, `src/components/SettingsModal.tsx`, `src/components/ActionSheets.tsx`, `src/components/ErrorBoundary.tsx`, `src/components/HomeTab.tsx`, `src/components/CostsTab.tsx`, `index.html`, `vite.config.ts`)
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Farm Lock & Settings Access Control | `firestore.rules` | 180 | Any joined farm partner could change `inviteLocked`, `name`, `arrivalDate`, or `initialChicks`, allowing a partner to unlock an owner-locked farm or alter flock history. | High | Fixed | Split farm updates so only `ownerUid` can change `inviteLocked` or flock settings, while partners can only adjust `currentLiveChicks` for losses. |
| Secret Farm Key Retention After Sign-Out | `src/App.tsx` | 105 | Signing out left the active farm's secret SHA-256 `farmId` in `localStorage` and farm records in React state, risking cross-user exposure on shared devices. | High | Fixed | `signOutUser()` and auth-state changes now purge `kukutrack_active_farm_id` and cached flags from `localStorage` and reset all in-memory farm state. |
| Raw Error Metadata Exposure in UI | `src/lib/firebase.ts` | 74 | Firestore errors threw JSON strings containing `email`, `userId`, and internal `farms/<farmId>` paths that sheets rendered directly in red error banners. | Medium | Fixed | Added `getUserFriendlyError()` across all sheets and modals to show plain-language guidance instead of raw error JSON. |
| Weak New-Flock PINs & Default Farm Name | `src/lib/farmService.ts` | 67 | New farms defaulted to `"KukuTrack Farm"` and accepted 4-digit PINs like `1234`, making unlocked farms easier to guess, with no throttling on failed joins. | Medium | Fixed | Removed the hardcoded `"KukuTrack Farm"` default, enforced 6+ character non-trivial PINs for new flocks, and added exponential backoff after failed join attempts. |
| Vaccine & Egg Integrity Gaps | `firestore.rules` | 141 | Completed vaccines could be reverted to `'upcoming'` or have their milestone names changed, and egg logs allowed 0 eggs with large `totalIncomeKes`. | Medium | Fixed | Locked completed vaccine updates to cost/notes/date only, required non-zero eggs and bounded `totalIncomeKes` in `firestore.rules`, and validated custom vaccine dates and `Infinity`/`NaN` numbers in `farmService.ts`. |
| Predictable ID Generation & Missing Verified-Email Gate | `src/lib/farmService.ts` | 78 | Subcollection document IDs used `Math.random()`, and `App.tsx` listeners did not check `user.emailVerified` before subscribing. | Low | Fixed | Switched document ID generation to `crypto.randomUUID()` / `crypto.getRandomValues()` and gated all Firestore operations and listeners on `user.emailVerified`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Database Rules & Schema Bounds | `firestore.rules` | Default-deny catch-all, strict `hasAll`/`hasOnly` key checks, `request.time` timestamp enforcement, and parent membership verification on every subcollection. |
| Client-Side Rendering & PDF Export | `src/components/*`, `src/lib/pdfReport.ts` | All text renders via safe React JSX bindings and `jsPDF` text primitives with zero raw HTML injection. |
| Build & Tooling Dependencies | `package.json` | Audited lockfile with `bun audit`; the 4 moderate advisories are limited to transitive dev/build-time glob/minimatch packages inside `eslint` and `vite-plugin-pwa`, not shipped in the browser runtime bundle. |

## PoC Verification

### 1. Non-Owner Partner Tampering With `inviteLocked`
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Owner-Only Authorization Check |
| Impact | High |
| Affected File | `firestore.rules:180` |
| Test Scenario | A joined partner (`uid !== ownerUid`) submits `updateDoc(doc(db, 'farms', farmId), { inviteLocked: false, updatedAt: serverTimestamp() })` on an owner-locked farm. |

#### How It Was Fixed
Split `/farms/{farmId}` `allow update` into explicit action branches so changing `inviteLocked`, `name`, `arrivalDate`, `initialChicks`, or `trayPriceKes` requires `existing().ownerUid == request.auth.uid`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Partner sends `updateDoc` changing `inviteLocked` to `false` | Request reaches `/farms/{farmId}` `allow update` |
| 2 | Join branch fails (`request.auth.uid in existing().memberUids`); Owner branch fails (`existing().ownerUid == request.auth.uid` is false); Member branch rejects `inviteLocked` via `affectedKeys().hasOnly(['currentLiveChicks', 'updatedAt'])` | All branches return `false` |
| 3 | Firestore rejects the write | **Blocked (`PERMISSION_DENIED`)** |

#### Conclusion
**Fix Verified** - Only the flock owner can lock, unlock, or alter flock setup settings in Firestore and in the UI.

---

### 2. Shared-Device Secret `farmId` Persistence Across Sign-Out
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Session Local Storage Persistence |
| Impact | High |
| Affected File | `src/App.tsx:105`, `src/lib/firebase.ts:62` |
| Test Scenario | User A opens a flock, signs out, and User B signs into Google on the same browser tab. |

#### How It Was Fixed
`signOutUser()` invokes `clearActiveFarmStorage()`, and `onAuthStateChanged` clears `kukutrack_active_farm_id` and resets `activeFarmId`, `farm`, and all subcollection arrays whenever `nextUser` is null or `uid` changes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User A taps Sign Out (`signOutUser()`) or auth session changes | `clearActiveFarmStorage()` executes (`src/lib/firebase.ts:44`) |
| 2 | `localStorage.removeItem('kukutrack_active_farm_id')` removes the secret hash and `App.tsx:106-120` resets `activeFarmId` and cached farm state | Stored ID and in-memory state cleared |
| 3 | User B signs in on the same browser | **Handled Safely (starts clean on `AuthFarmGate` with zero access to User A's `farmId`)** |

#### Conclusion
**Fix Verified** - Signing out or switching Google accounts completely erases the previous user's stored farm key and loaded records.

---

### 3. Egg Log Value Poisoning & Raw Error PII Leakage
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Numeric Consistency Check & Verbose Error Leakage |
| Impact | Medium |
| Affected File | `firestore.rules:141`, `src/lib/firebase.ts:74` |
| Test Scenario | A client attempts to write `{ traysCount: 0, looseEggs: 0, pricePerTrayKes: 380, totalIncomeKes: 9999999 }` to `/farms/{farmId}/eggLogs/{eggLogId}`, triggering a permission error in the sheet. |

#### How It Was Fixed
`isValidEggLog()` now enforces `(data.traysCount > 0 || data.looseEggs > 0)` and `data.totalIncomeKes <= ((data.traysCount + 1) * data.pricePerTrayKes) + 1`, while `getUserFriendlyError()` strips JSON error payloads containing email/UID/path details before display.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Crafted egg payload arrives at `isValidEggLog()` (`firestore.rules:141-145`) | Fails `(traysCount > 0 || looseEggs > 0)` and upper income check |
| 2 | Firestore throws `permission-denied`, wrapped by `handleFirestoreError`, caught in `EggSheet` (`ActionSheets.tsx:1038`) | Passed to `getUserFriendlyError()` (`src/lib/firebase.ts:74`) |
| 3 | UI renders `"Action blocked by farm permissions. Make sure your account has access to this flock."` | **Blocked & Handled Safely (no bogus data saved and no email/UID/path shown)** |

#### Conclusion
**Fix Verified** - Invalid egg totals are rejected by Firestore rules and error banners never expose user emails, UIDs, or farm document paths.
