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
  sanitizeNonNegativeNumberString,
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
}) => {
  const [name, setName] = useState(farm.name);
  const [arrivalDate, setArrivalDate] = useState(farm.arrivalDate);
  const [initialChicks, setInitialChicks] = useState(String(farm.initialChicks));
  const [liveChicks, setLiveChicks] = useState(String(farm.currentLiveChicks));
  const [trayPrice, setTrayPrice] = useState(String(farm.trayPriceKes));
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
    const parsedInitial = Math.floor(Number(initialChicks));
    const parsedLive = Math.floor(Number(liveChicks));
    const parsedTray = Number(trayPrice);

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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-[#E5E0D5] max-h-[92dvh] flex flex-col shadow-xl">
        <div className="w-10 h-1.5 bg-[#E5E0D5] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5E0D5]">
          <h3 className="text-lg font-bold font-display text-[#1C231D]">
            Settings &amp; PDF Report
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:bg-[#F2EFE6]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Primary PDF Report Download */}
          <div className="rounded-2xl bg-[#FAF8F3] border border-[#E5E0D5] p-4 space-y-3">
            <div>
              <h4 className="text-base font-bold text-[#1C231D]">
                Comprehensive Farm Report (PDF)
              </h4>
              <p className="text-sm text-[#5A635B] mt-0.5">
                Easy-to-read large print PDF with live chickens, all 4 cost categories, vaccines, and
                egg break-even status.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="w-full min-h-[54px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base px-4 py-3 hover:bg-[#17492D] transition-colors flex items-center justify-center gap-2.5"
            >
              <FileDown className="w-5 h-5 shrink-0" />
              <span>Download Farm Report PDF</span>
            </button>
          </div>

          {/* Install on Phone */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-[#1C231D]">Phone App Installation</h4>
            <PWAInstallButton variant="full" />
          </div>

          {/* Family Sync & Security Lock */}
          <div className="rounded-2xl border border-[#E5E0D5] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#1F5E3B]" />
                <h4 className="text-base font-bold text-[#1C231D]">Family Sync &amp; Security</h4>
              </div>
              <span className="text-sm font-semibold font-figures text-[#5A635B]">
                {farm.memberUids.length} / 5 connected
              </span>
            </div>

            <p className="text-sm text-[#5A635B]">
              To sync another phone (e.g., a family member or farm manager): open KukuTrack on
              their phone, sign in with Google, tap <strong>Join Existing Farm</strong>, and enter{' '}
              <strong>{farm.name}</strong> + your Secret PIN.
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={handleToggleLock}
              className={`w-full min-h-[48px] rounded-xl font-semibold text-sm px-4 py-2.5 border transition-colors flex items-center justify-center gap-2 ${
                farm.inviteLocked
                  ? 'bg-amber-50 border-amber-300 text-[#D97706]'
                  : 'bg-[#FAF8F3] border-[#E5E0D5] text-[#1C231D] hover:bg-[#F2EFE6]'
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
          <form onSubmit={handleSaveDetails} className="space-y-3 border-t border-[#E5E0D5] pt-4">
            <h4 className="text-base font-bold text-[#1C231D]">Edit Flock Details</h4>
            <div>
              <label className="block text-xs font-semibold text-[#5A635B] mb-1">Farm Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={SCHEMA_LIMITS.farmNameMax}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5A635B] mb-1">
                  Arrival Date
                </label>
                <input
                  type="date"
                  value={arrivalDate}
                  onChange={(e) => setArrivalDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A635B] mb-1">
                  Egg Tray Price (KES)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={trayPrice}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) =>
                    setTrayPrice(sanitizeNonNegativeNumberString(e.target.value, false))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base font-figures"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5A635B] mb-1">
                  Initial Chicks
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={initialChicks}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) =>
                    setInitialChicks(sanitizeNonNegativeNumberString(e.target.value, false))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base font-figures"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A635B] mb-1">
                  Live Birds Now
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={liveChicks}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) =>
                    setLiveChicks(sanitizeNonNegativeNumberString(e.target.value, false))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base font-figures"
                />
              </div>
            </div>

            {formError && (
              <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#F2EFE6] text-[#1C231D] font-semibold hover:bg-[#E5E0D5] transition-colors"
            >
              Save Flock Changes
            </button>
          </form>

          {/* Switch Farm / Sign Out */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E5E0D5]">
            <button
              type="button"
              onClick={onSwitchFarm}
              className="min-h-[48px] rounded-xl border border-[#E5E0D5] text-sm font-semibold text-[#1C231D] hover:bg-[#F2EFE6]"
            >
              Switch Farm
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="min-h-[48px] rounded-xl border border-red-200 text-sm font-semibold text-[#B91C1C] hover:bg-red-50 flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
