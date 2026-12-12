import React, { useState } from 'react';
import { FileDown, Lock, LogOut, Unlock, Users, X } from 'lucide-react';
import {
  EggLogDoc,
  ExpenseDoc,
  FarmDoc,
  MortalityLogDoc,
  SCHEMA_LIMITS,
  VaccineDoc,
} from '../types';
import { downloadFarmReportPdf } from '../lib/pdfReport';
import { updateFarmSettings } from '../lib/farmService';
import { signOutUser } from '../lib/firebase';
import {
  blockNegativeKeys,
  formatInputWithCommas,
  parseCommaNumber,
} from '../lib/poultryStandards';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  farm: FarmDoc;
  expenses: ExpenseDoc[];
  mortalityLogs: MortalityLogDoc[];
  vaccines: VaccineDoc[];
  eggLogs: EggLogDoc[];
  onClose: () => void;
  onSwitchFarm: () => void;
  onToast: (msg: string) => void;
  needsDec10Sync?: boolean;
  onSyncDec10Costs?: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  farm,
  expenses,
  mortalityLogs,
  vaccines,
  eggLogs,
  onClose,
  onSwitchFarm,
  onToast,
  needsDec10Sync = false,
  onSyncDec10Costs,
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
    setBusy(true);
    try {
      await updateFarmSettings(farm.id, { inviteLocked: !farm.inviteLocked });
      onToast(
        !farm.inviteLocked
          ? 'Farm locked — no new devices can join'
          : 'Farm unlocked — partners can join with Farm Name & PIN'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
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
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border-2 border-[#B7C4B8] max-h-[92dvh] flex flex-col shadow-xl">
        <div className="w-10 h-1.5 bg-[#B7C4B8] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[#C9D3CA]">
          <h3 className="text-lg font-bold font-display text-[#0A140C]">
            Settings &amp; PDF Report
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#2F4133] hover:bg-[#E3EAE4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Primary PDF Report Download */}
          <div className="rounded-2xl bg-[#EEF2EE] border-2 border-[#B7C4B8] p-4 space-y-3">
            <div>
              <h4 className="text-base font-bold text-[#0A140C]">
                Comprehensive Farm Report (PDF)
              </h4>
              <p className="text-sm font-medium text-[#2F4133] mt-0.5">
                Easy-to-read large print PDF with live chickens, all 4 cost categories, vaccines, and
                egg break-even status.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="w-full min-h-[54px] rounded-xl bg-[#14532D] text-white font-bold text-base px-4 py-3 hover:bg-[#0E3D20] transition-colors flex items-center justify-center gap-2.5 shadow-xs"
            >
              <FileDown className="w-5 h-5 shrink-0" />
              <span>Download Farm Report PDF</span>
            </button>
          </div>

          {needsDec10Sync && onSyncDec10Costs && (
            <div className="rounded-2xl bg-[#FEF3C7] border-2 border-[#D97706] p-4 space-y-2.5">
              <h4 className="text-sm font-extrabold text-[#0A140C]">
                Missing Farm Costs Detected
              </h4>
              <p className="text-xs font-medium text-[#2F4133]">
                Load Chicks (KES 48,000), Transport/Misc (KES 2,000), Feeds (KES 21,500), Vaccines
                (KES 1,900), Multivitamin (KES 800), and Charcoal (KES 3,000) to match KES 77,200.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onSyncDec10Costs();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#B45309] text-white font-bold text-sm px-4 py-2.5 hover:bg-[#92400E] disabled:opacity-60 transition-colors"
              >
                Update All Costs to KES 77,200
              </button>
            </div>
          )}

          {/* Install on Phone */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-[#0A140C]">Phone App Installation</h4>
            <PWAInstallButton variant="full" />
          </div>

          {/* Family Sync & Security Lock */}
          <div className="rounded-2xl border-2 border-[#B7C4B8] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#14532D]" />
                <h4 className="text-base font-bold text-[#0A140C]">Family Sync &amp; Security</h4>
              </div>
              <span className="text-sm font-bold font-figures text-[#2F4133]">
                {farm.memberUids.length} / 5 connected
              </span>
            </div>

            <p className="text-sm font-medium text-[#2F4133]">
              To sync another phone (e.g., a family member or farm manager): open KukuTrack on
              their phone, sign in with Google, tap <strong>Join Existing Farm</strong>, and enter{' '}
              <strong>{farm.name}</strong> + your Secret PIN.
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={handleToggleLock}
              className={`w-full min-h-[48px] rounded-xl font-bold text-sm px-4 py-2.5 border-2 transition-colors flex items-center justify-center gap-2 ${
                farm.inviteLocked
                  ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                  : 'bg-[#EEF2EE] border-[#B7C4B8] text-[#0A140C] hover:bg-[#E3EAE4]'
              }`}
            >
              {farm.inviteLocked ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Farm Locked (Tap to Allow New Device)</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Lock Farm Now (Block New Devices)</span>
                </>
              )}
            </button>
          </div>

          {/* Flock Details Form */}
          <form onSubmit={handleSaveDetails} className="space-y-3 border-t-2 border-[#C9D3CA] pt-4">
            <h4 className="text-base font-bold text-[#0A140C]">Edit Flock Details</h4>
            <div>
              <label className="block text-xs font-bold text-[#2F4133] mb-1">Farm Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={SCHEMA_LIMITS.farmNameMax}
                className="w-full min-h-[44px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-medium text-[#0A140C] focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#2F4133] mb-1">
                  Arrival Date
                </label>
                <input
                  type="date"
                  value={arrivalDate}
                  onChange={(e) => setArrivalDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-sm font-medium text-[#0A140C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2F4133] mb-1">
                  Egg Tray Price (KES)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={trayPrice}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) => setTrayPrice(formatInputWithCommas(e.target.value, false))}
                  className="w-full min-h-[44px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-bold font-figures text-[#0A140C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#2F4133] mb-1">
                  Initial Chicks
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={initialChicks}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) => setInitialChicks(formatInputWithCommas(e.target.value, false))}
                  className="w-full min-h-[44px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-bold font-figures text-[#0A140C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2F4133] mb-1">
                  Live Birds Now
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={liveChicks}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) => setLiveChicks(formatInputWithCommas(e.target.value, false))}
                  className="w-full min-h-[44px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-bold font-figures text-[#0A140C]"
                />
              </div>
            </div>

            {formError && (
              <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl border-2 border-[#14532D] bg-[#E3EAE4] text-[#14532D] font-bold hover:bg-[#14532D] hover:text-white transition-colors"
            >
              Save Flock Changes
            </button>
          </form>

          {/* Switch Farm / Sign Out */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t-2 border-[#C9D3CA]">
            <button
              type="button"
              onClick={onSwitchFarm}
              className="min-h-[48px] rounded-xl border-2 border-[#B7C4B8] bg-[#EEF2EE] text-sm font-bold text-[#0A140C] hover:bg-[#E3EAE4]"
            >
              Switch Farm
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="min-h-[48px] rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] text-sm font-bold text-[#B91C1C] hover:bg-red-100 flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="pt-1 flex items-center justify-between gap-3 text-xs font-medium text-[#2F4133]">
            <span>KukuTrack · Dec 10 Edition</span>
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
