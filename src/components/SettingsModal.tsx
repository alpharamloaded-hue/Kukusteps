import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  FileDown,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ConflictTargetType,
  EggLogDoc,
  ExpenseDoc,
  FarmDoc,
  MortalityLogDoc,
  SCHEMA_LIMITS,
  SyncConflictGroup,
  VaccineDoc,
} from '../types';
import { downloadFarmReportPdf } from '../lib/pdfReport';
import {
  createFarmInvite,
  createFarmWithSeed,
  resolveConflictGroup,
  updateFarmSettings,
} from '../lib/farmService';
import { auth, getUserFriendlyError, signOutUser } from '../lib/firebase';
import {
  blockNegativeKeys,
  formatDateShort,
  formatInputWithCommas,
  getFlockAgeAndStage,
  parseCommaNumber,
  todayIsoDate,
} from '../lib/poultryStandards';
import { PWAInstallButton } from './PWAInstallButton';
import { CopyrightRulesContent } from './CopyrightRulesContent';

interface SettingsModalProps {
  farm: FarmDoc;
  userFlocks: FarmDoc[];
  expenses: ExpenseDoc[];
  mortalityLogs: MortalityLogDoc[];
  vaccines: VaccineDoc[];
  eggLogs: EggLogDoc[];
  syncConflicts?: SyncConflictGroup[];
  onClose: () => void;
  onSelectFlock: (farmId: string, flockName: string) => void;
  onSwitchFarm: () => void;
  onToast: (msg: string) => void;
  initialShowRules?: boolean;
}

function formatSyncTimestamp(ms: number): string {
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleString('en-KE', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function conflictTargetLabel(type: ConflictTargetType): string {
  if (type === 'expense') return 'Cost';
  if (type === 'eggLog') return 'Egg Record';
  if (type === 'vaccine') return 'Vaccine';
  return 'Farm';
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  farm,
  userFlocks,
  expenses,
  mortalityLogs,
  vaccines,
  eggLogs,
  syncConflicts = [],
  onClose,
  onSelectFlock,
  onSwitchFarm,
  onToast,
  initialShowRules = false,
}) => {
  const [name, setName] = useState(farm.name);
  const [arrivalDate, setArrivalDate] = useState(farm.arrivalDate);
  const [initialChicks, setInitialChicks] = useState(
    formatInputWithCommas(String(farm.initialChicks), false)
  );
  const [liveChicks, setLiveChicks] = useState(
    formatInputWithCommas(String(farm.currentLiveChicks), false)
  );
  const [trayPrice, setTrayPrice] = useState(
    formatInputWithCommas(String(farm.trayPriceKes), false)
  );
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  // Add New Flock Form State
  const [showAddFlock, setShowAddFlock] = useState(false);
  const [newFlockName, setNewFlockName] = useState('');
  const [newFlockArrival, setNewFlockArrival] = useState(todayIsoDate());
  const [newFlockCount, setNewFlockCount] = useState('300');
  const [newFlockChickCost, setNewFlockChickCost] = useState('');
  const [newFlockTrayPrice, setNewFlockTrayPrice] = useState(
    formatInputWithCommas(String(farm.trayPriceKes || 380), false)
  );
  const [newFlockError, setNewFlockError] = useState('');
  const [activeInvite, setActiveInvite] = useState<{ inviteCode: string; pin: string } | null>(
    null
  );
  const [showRules, setShowRules] = useState(initialShowRules);
  const rulesRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (initialShowRules) {
      setShowRules(true);
      requestAnimationFrame(() => {
        rulesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }, [initialShowRules]);

  const isOwner = Boolean(auth.currentUser?.uid && auth.currentUser.uid === farm.ownerUid);

  const flocksList = userFlocks.some((f) => f.id === farm.id)
    ? userFlocks
    : [farm, ...userFlocks];

  const handleDownloadPdf = async () => {
    setBusy(true);
    try {
      await downloadFarmReportPdf({
        farm,
        expenses,
        mortalityLogs,
        vaccines,
        eggLogs,
      });
      onToast('Downloaded Big-Font Farm Report PDF');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLock = async () => {
    if (!isOwner) {
      onToast('Only the farm owner can lock or unlock device joins.');
      return;
    }
    setBusy(true);
    try {
      const nextLocked = !farm.inviteLocked;
      await updateFarmSettings(farm.id, { inviteLocked: nextLocked });
      if (nextLocked) {
        setActiveInvite(null);
      }
      onToast(
        nextLocked
          ? 'Farm locked — no new devices can join'
          : 'Farm unlocked — create a Partner Invite below to share access'
      );
    } catch (err) {
      onToast(getUserFriendlyError(err, 'Could not update lock setting.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePartnerInvite = async () => {
    if (!isOwner) {
      onToast('Only the farm owner can invite partners.');
      return;
    }
    setBusy(true);
    try {
      const invite = await createFarmInvite(farm.id);
      setActiveInvite(invite);
      onToast('Partner Invite Code created');
    } catch (err) {
      onToast(getUserFriendlyError(err, 'Could not create partner invite.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!activeInvite) return;
    const text = `Join "${farm.name}" on KukuTrack\nInvite Code: ${activeInvite.inviteCode}\nSecret PIN: ${activeInvite.pin}`;
    try {
      await navigator.clipboard.writeText(text);
      onToast('Copied Invite Code & PIN');
    } catch {
      onToast('Copy manually from the box above');
    }
  };

  const handleCreateFlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewFlockError('');

    const trimmedName = newFlockName.trim();
    if (!trimmedName) {
      setNewFlockError('Please enter a name for the new flock (e.g. Batch 2 Layers).');
      return;
    }
    const parsedCount = Math.floor(parseCommaNumber(newFlockCount));
    if (!parsedCount || parsedCount < 1) {
      setNewFlockError('Enter how many chicks you bought (at least 1).');
      return;
    }
    const parsedCost = newFlockChickCost.trim()
      ? Math.max(0, parseCommaNumber(newFlockChickCost) || 0)
      : 0;
    const parsedTray = Math.max(0, parseCommaNumber(newFlockTrayPrice) || 380);

    setBusy(true);
    try {
      const newFarmId = await createFarmWithSeed({
        farmName: trimmedName,
        arrivalDate: newFlockArrival || todayIsoDate(),
        initialChicks: parsedCount,
        currentLiveChicks: parsedCount,
        trayPriceKes: parsedTray,
        chicksCostKes: parsedCost,
      });
      onSelectFlock(newFarmId, trimmedName);
    } catch (err) {
      setNewFlockError(
        getUserFriendlyError(err, 'Could not create new flock. Please try again.')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!isOwner) {
      setFormError('Only the flock owner can edit farm settings.');
      return;
    }
    const parsedInitial = Math.floor(parseCommaNumber(initialChicks));
    const parsedLive = Math.floor(parseCommaNumber(liveChicks));
    const parsedTray = parseCommaNumber(trayPrice);

    if (!parsedInitial || parsedInitial < 1) {
      setFormError('Initial chicks must be at least 1.');
      return;
    }
    if (Number.isNaN(parsedLive) || parsedLive < 0) {
      setFormError('Live birds cannot be negative.');
      return;
    }
    if (parsedLive > parsedInitial) {
      setFormError('Live birds cannot be more than initial chicks.');
      return;
    }
    if (Number.isNaN(parsedTray) || parsedTray < 0) {
      setFormError('Egg tray price cannot be negative.');
      return;
    }

    setBusy(true);
    try {
      await updateFarmSettings(farm.id, {
        name,
        arrivalDate,
        initialChicks: parsedInitial,
        currentLiveChicks: parsedLive,
        trayPriceKes: parsedTray,
      });
      onToast('Farm details saved');
    } catch (err) {
      setFormError(getUserFriendlyError(err, 'Could not save flock details.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResolveConflict = async (
    conflict: SyncConflictGroup,
    choice: 'keep_current' | 'use_earlier'
  ) => {
    setBusy(true);
    try {
      const existingVaxExp =
        conflict.targetType === 'vaccine'
          ? expenses.find((e) => e.id === `exp_vax_${conflict.targetId}`) || null
          : null;
      await resolveConflictGroup(farm.id, conflict, choice, existingVaxExp);
      onToast(
        choice === 'use_earlier'
          ? 'Restored earlier partner edit'
          : 'Conflict alert cleared'
      );
    } catch (err) {
      onToast(getUserFriendlyError(err, 'Could not update conflict alert.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-white to-[#F4F8F4] border border-[#D0DDD2] max-h-[92dvh] flex flex-col shadow-xl animate-sheet-up">
        <div className="w-10 h-1.5 bg-[#D0DDD2] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E4EBE4]">
          <h3 className="text-lg font-bold font-display text-[#0F1A12]">
            Flocks, Settings &amp; PDF
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#425446] hover:bg-[#E9EFE8]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Offline Sync & Conflict Alerts (Settings-only as requested) */}
          {syncConflicts.length > 0 && (
            <div className="rounded-2xl bg-[#FFFBEB] border border-[#E5C98B] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-base font-bold text-[#0F1A12]">
                    Offline Sync Conflicts ({syncConflicts.length})
                  </h4>
                  <p className="text-xs sm:text-sm font-medium text-[#425446] mt-0.5">
                    Two partners edited the same record while offline. The newest save is active
                    now; review or switch below.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {syncConflicts.map((conflict) => (
                  <div
                    key={conflict.key}
                    className="rounded-xl bg-white border border-[#E5C98B] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-[#0F1A12] truncate">
                        {conflict.targetTitle}
                      </p>
                      <span className="text-xs font-semibold text-[#425446] shrink-0">
                        {conflictTargetLabel(conflict.targetType)}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="rounded-lg bg-[#F4F7F4] border border-[#DCE6DD] px-3 py-2">
                        <p className="font-semibold text-[#14532D]">
                          Kept newest · {conflict.newest.actorName} ·{' '}
                          {formatSyncTimestamp(conflict.newest.clientEditedAtMs)}
                        </p>
                        <p className="font-bold font-figures text-[#0F1A12] mt-0.5">
                          {conflict.newest.summaryText}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#FFFBEB] border border-[#F3DFAD] px-3 py-2">
                        <p className="font-semibold text-[#92400E]">
                          Earlier offline edit · {conflict.earlier.actorName} ·{' '}
                          {formatSyncTimestamp(conflict.earlier.clientEditedAtMs)}
                        </p>
                        <p className="font-bold font-figures text-[#0F1A12] mt-0.5">
                          {conflict.earlier.summaryText}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleResolveConflict(conflict, 'use_earlier')}
                        className="min-h-[44px] rounded-xl border border-[#B45309] bg-[#FEF3C7] text-[#92400E] font-bold text-xs sm:text-sm hover:bg-[#FDE68A] disabled:opacity-60 transition-colors"
                      >
                        Use Earlier Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleResolveConflict(conflict, 'keep_current')}
                        className="min-h-[44px] rounded-xl bg-[#14532D] text-white font-bold text-xs sm:text-sm hover:bg-[#0E3D20] disabled:opacity-60 transition-colors"
                      >
                        Keep Current
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Flocks & Add New Flock */}
          <div className="rounded-2xl bg-[#F4F7F4] border border-[#D0DDD2] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-bold text-[#0F1A12]">
                  My Flocks ({flocksList.length})
                </h4>
                <p className="text-xs sm:text-sm font-medium text-[#425446]">
                  Switch between batches or add new chicks you buy later.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddFlock((s) => !s);
                  setNewFlockError('');
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14532D] text-white font-bold text-sm hover:bg-[#0E3D20] transition-colors inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{showAddFlock ? 'Cancel' : 'Add Flock'}</span>
              </button>
            </div>

            {!showAddFlock ? (
              <div className="space-y-2">
                {flocksList.map((flock) => {
                  const isCurrent = flock.id === farm.id;
                  const age = getFlockAgeAndStage(flock.arrivalDate, flock.currentLiveChicks);
                  return (
                    <button
                      key={flock.id}
                      type="button"
                      onClick={() => {
                        if (!isCurrent) {
                          onSelectFlock(flock.id, flock.name);
                        }
                      }}
                      className={`w-full text-left rounded-xl p-3.5 border transition-colors flex items-center justify-between gap-3 min-h-[56px] ${
                        isCurrent
                          ? 'bg-white border-[#14532D]'
                          : 'bg-white/75 border-[#D0DDD2] hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-base font-bold text-[#0F1A12] truncate">
                          {flock.name}
                        </p>
                        <p className="text-xs sm:text-sm font-semibold text-[#425446] font-figures">
                          {flock.currentLiveChicks}/{flock.initialChicks} birds · {age.completedWeeks}{' '}
                          wks {age.remainderDays}d · {formatDateShort(flock.arrivalDate)}
                        </p>
                      </div>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#14532D] shrink-0">
                          <Check className="w-4 h-4" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-[#14532D] shrink-0">
                          Open →
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                onSubmit={handleCreateFlock}
                className="rounded-xl bg-white border border-[#D0DDD2] p-4 space-y-3"
              >
                <div>
                  <h5 className="text-base font-bold text-[#0F1A12]">
                    Record New Flock Purchase
                  </h5>
                  <p className="text-xs font-medium text-[#425446] mt-0.5">
                    Creates a separate tracker with its own age, feed targets, egg counter, and
                    7-step vaccine calendar.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#425446] mb-1">
                    Flock / Batch Name
                  </label>
                  <input
                    type="text"
                    value={newFlockName}
                    onChange={(e) => setNewFlockName(e.target.value)}
                    placeholder="e.g. Batch 2 — Layer Chicks"
                    maxLength={SCHEMA_LIMITS.farmNameMax}
                    className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-medium text-[#0F1A12] focus:outline-none focus:border-[#14532D]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#425446] mb-1">
                      Arrival Date
                    </label>
                    <input
                      type="date"
                      value={newFlockArrival}
                      onChange={(e) => setNewFlockArrival(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-sm font-medium text-[#0F1A12]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#425446] mb-1">
                      Chicks Bought
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={newFlockCount}
                      onKeyDown={blockNegativeKeys}
                      onChange={(e) =>
                        setNewFlockCount(formatInputWithCommas(e.target.value, false))
                      }
                      placeholder="e.g. 300"
                      className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-bold font-figures text-[#0F1A12]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#425446] mb-1">
                      Chick Cost (KES)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={newFlockChickCost}
                      onKeyDown={blockNegativeKeys}
                      onChange={(e) =>
                        setNewFlockChickCost(formatInputWithCommas(e.target.value, false))
                      }
                      placeholder="e.g. 48,000"
                      className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-bold font-figures text-[#0F1A12]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#425446] mb-1">
                      Tray Price (KES)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={newFlockTrayPrice}
                      onKeyDown={blockNegativeKeys}
                      onChange={(e) =>
                        setNewFlockTrayPrice(formatInputWithCommas(e.target.value, false))
                      }
                      className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-bold font-figures text-[#0F1A12]"
                    />
                  </div>
                </div>

                {newFlockError && (
                  <p className="text-sm font-bold text-[#B91C1C] bg-[#FDF4F4] border border-[#ECCACA] rounded-xl p-2.5">
                    {newFlockError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[48px] rounded-xl bg-[#14532D] text-white font-bold text-base hover:bg-[#0E3D20] disabled:opacity-60 transition-colors"
                >
                  {busy ? 'Creating Flock...' : 'Save & Open New Flock'}
                </button>
              </form>
            )}
          </div>

          {/* Primary PDF Report Download */}
          <div className="rounded-2xl bg-[#F4F7F4] border border-[#D0DDD2] p-4 space-y-3">
            <div>
              <h4 className="text-base font-bold text-[#0F1A12]">
                Comprehensive Farm Report (PDF)
              </h4>
              <p className="text-sm font-medium text-[#425446] mt-0.5">
                Easy-to-read large print PDF with live chickens, all cost categories, vaccines, and
                egg break-even status.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="w-full min-h-[54px] rounded-xl bg-[#14532D] text-white font-bold text-base px-4 py-3 hover:bg-[#0E3D20] transition-colors flex items-center justify-center gap-2.5"
            >
              <FileDown className="w-5 h-5 shrink-0" />
              <span>Download Farm Report PDF</span>
            </button>
          </div>

          {/* Install on Phone */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-[#0F1A12]">Phone App Installation</h4>
            <PWAInstallButton variant="full" />
          </div>

          {/* Family Sync & Security Lock */}
          <div className="rounded-2xl border border-[#D0DDD2] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#14532D]" />
                <h4 className="text-base font-bold text-[#0F1A12]">Family Sync &amp; Security</h4>
              </div>
              <span className="text-sm font-bold font-figures text-[#425446]">
                {farm.memberUids.length} / 5 connected
              </span>
            </div>

            <p className="text-sm font-medium text-[#425446]">
              Only users inside this farm can see its records. To add a trusted partner or second
              phone, generate a one-time Invite Code below, then lock the farm once they join.
            </p>

            {isOwner ? (
              <div className="space-y-2.5">
                {activeInvite && !farm.inviteLocked && (
                  <div className="rounded-xl bg-[#EEF6EF] border border-[#B7D4BC] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-[#14532D]">
                        Partner Invite Ready
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#14532D] hover:underline"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="rounded-lg bg-white border border-[#D0DDD2] px-3 py-2">
                        <p className="text-[11px] font-semibold text-[#425446]">Invite Code</p>
                        <p className="font-extrabold font-figures text-[#0F1A12]">
                          {activeInvite.inviteCode}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white border border-[#D0DDD2] px-3 py-2">
                        <p className="text-[11px] font-semibold text-[#425446]">Secret PIN</p>
                        <p className="font-extrabold font-figures text-[#0F1A12]">
                          {activeInvite.pin}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs font-medium text-[#425446]">
                      On your partner&apos;s phone: sign in with Google, tap{' '}
                      <strong>Join Existing Farm</strong>, and enter this Invite Code &amp; PIN.
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreatePartnerInvite}
                  className="w-full min-h-[48px] rounded-xl bg-[#14532D] text-white font-bold text-sm px-4 py-2.5 hover:bg-[#0E3D20] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>
                    {activeInvite && !farm.inviteLocked
                      ? 'Generate New Partner Invite Code'
                      : 'Unlock & Create Partner Invite'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleToggleLock}
                  className={`w-full min-h-[48px] rounded-xl font-bold text-sm px-4 py-2.5 border transition-colors flex items-center justify-center gap-2 ${
                    farm.inviteLocked
                      ? 'bg-[#FFFBEB] border-[#E5C98B] text-[#92400E]'
                      : 'bg-[#F4F7F4] border-[#D0DDD2] text-[#0F1A12] hover:bg-[#E9EFE8]'
                  }`}
                >
                  {farm.inviteLocked ? (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Farm Locked &amp; Private (Tap to Unlock)</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4" />
                      <span>Lock Farm Now (Block New Devices)</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F4F7F4] border border-[#D0DDD2] px-3.5 py-2.5 text-xs font-semibold text-[#425446] flex items-center gap-2">
                {farm.inviteLocked ? <Lock className="w-4 h-4 shrink-0" /> : <Unlock className="w-4 h-4 shrink-0" />}
                <span>
                  {farm.inviteLocked
                    ? 'This farm is locked by the owner (no new devices can join).'
                    : 'Only the farm owner can invite partners or lock device joins.'}
                </span>
              </div>
            )}

            {syncConflicts.length === 0 && (
              <p className="text-xs font-medium text-[#425446] pt-1 border-t border-[#E4EBE4]">
                Offline sync status: All partner edits synced cleanly · No conflicts
              </p>
            )}
          </div>

          {/* Flock Details Form (Owner only) */}
          {isOwner ? (
          <form onSubmit={handleSaveDetails} className="space-y-3 border-t border-[#E4EBE4] pt-4">
            <h4 className="text-base font-bold text-[#0F1A12]">Edit Current Flock Details</h4>
            <div>
              <label className="block text-xs font-bold text-[#425446] mb-1">Flock / Farm Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={SCHEMA_LIMITS.farmNameMax}
                className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-medium text-[#0F1A12] focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#425446] mb-1">
                  Arrival Date
                </label>
                <input
                  type="date"
                  value={arrivalDate}
                  onChange={(e) => setArrivalDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-sm font-medium text-[#0F1A12]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#425446] mb-1">
                  Egg Tray Price (KES)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={trayPrice}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) => setTrayPrice(formatInputWithCommas(e.target.value, false))}
                  className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-bold font-figures text-[#0F1A12]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#425446] mb-1">
                  Initial Chicks
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={initialChicks}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) => setInitialChicks(formatInputWithCommas(e.target.value, false))}
                  className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-bold font-figures text-[#0F1A12]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#425446] mb-1">
                  Live Birds Now
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={liveChicks}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) => setLiveChicks(formatInputWithCommas(e.target.value, false))}
                  className="w-full min-h-[44px] rounded-xl border border-[#8EA391] bg-white px-3 text-base font-bold font-figures text-[#0F1A12]"
                />
              </div>
            </div>

            {formError && (
              <p className="text-sm font-bold text-[#B91C1C] bg-[#FDF4F4] border border-[#ECCACA] rounded-xl p-3">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl border border-[#14532D] bg-[#F2F7F3] text-[#14532D] font-bold hover:bg-[#14532D] hover:text-white transition-colors"
            >
              Save Flock Changes
            </button>
          </form>
          ) : (
            <div className="border-t border-[#E4EBE4] pt-4 text-xs font-semibold text-[#425446]">
              Only the farm owner can change flock name, arrival date, initial count, or tray price.
            </div>
          )}

          {/* Copyright & Farm App Rules */}
          <div
            ref={rulesRef}
            className="rounded-2xl bg-[#F4F7F4] border border-[#D0DDD2] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setShowRules((s) => !s)}
              aria-expanded={showRules}
              className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#E9EFE8] transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-5 h-5 text-[#14532D] shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-[#0F1A12]">
                    Copyright &amp; App Rules
                  </h4>
                  <p className="text-xs font-medium text-[#425446] truncate">
                    &copy; 2026 Alpha Solutions · Farm &amp; veterinary use rules
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-[#425446] shrink-0 transition-transform duration-200 ${
                  showRules ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showRules && (
              <div className="px-4 pb-4 pt-2 border-t border-[#DCE6DD] bg-white/80">
                <CopyrightRulesContent />
              </div>
            )}
          </div>

          {/* Switch Farm / Sign Out */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E4EBE4]">
            <button
              type="button"
              onClick={onSwitchFarm}
              className="min-h-[48px] rounded-xl border border-[#D0DDD2] bg-[#F4F7F4] text-sm font-bold text-[#0F1A12] hover:bg-[#E9EFE8]"
            >
              Join Another Farm
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="min-h-[48px] rounded-xl border border-[#ECCACA] bg-[#FDF4F4] text-sm font-bold text-[#B91C1C] hover:bg-red-100 flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="pt-1 flex items-center justify-between gap-3 text-xs font-medium text-[#425446]">
            <span>Made by Alpha Solutions · &copy; 2026</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  if ('serviceWorker' in navigator) {
                    const reg = await navigator.serviceWorker.getRegistration();
                    if (reg) await reg.update();
                  }
                } catch {
                  // ignore update check errors
                }
                window.location.reload();
              }}
              className="font-bold text-[#14532D] hover:underline py-2 px-1"
            >
              Check for App Update
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
