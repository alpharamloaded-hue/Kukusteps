import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { Eye, EyeOff, Lock, ShieldCheck, Users, X } from 'lucide-react';
import { getUserFriendlyError, signInWithGoogle, signOutUser } from '../lib/firebase';
import { createFarmWithSeed, joinFarmByPin } from '../lib/farmService';
import { HenLogoIcon } from './ChickenIcons';
import { CopyrightRulesContent } from './CopyrightRulesContent';
import { FarmWallpaper } from './FarmWallpaper';
import { PWAInstallButton } from './PWAInstallButton';
import {
  blockNegativeKeys,
  formatDateShort,
  formatInputWithCommas,
  getFlockAgeAndStage,
  parseCommaNumber,
  todayIsoDate,
} from '../lib/poultryStandards';
import { FarmDoc } from '../types';

interface AuthFarmGateProps {
  user: User | null;
  userFlocks?: FarmDoc[];
  onFarmConnected: (farmId: string) => void;
}

export const AuthFarmGate: React.FC<AuthFarmGateProps> = ({
  user,
  userFlocks = [],
  onFarmConnected,
}) => {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [farmName, setFarmName] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [arrivalDate, setArrivalDate] = useState(todayIsoDate());
  const [initialChicks, setInitialChicks] = useState('300');
  const [liveChicks, setLiveChicks] = useState('300');
  const [trayPrice, setTrayPrice] = useState('380');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showRulesModal, setShowRulesModal] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Google Sign-In did not finish. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (user && !user.emailVerified) {
      setErrorMsg('Please verify your Google account email before opening or creating a farm.');
      return;
    }
    if (!farmName.trim()) {
      setErrorMsg(
        mode === 'create'
          ? 'Please enter your Farm Name.'
          : 'Please enter the Farm Invite Code (or Farm Name).'
      );
      return;
    }
    if (mode === 'join' && pin.trim().length < 4) {
      setErrorMsg('Please enter the Secret Farm PIN shared by the farm owner.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'create') {
        const rawInitial = parseCommaNumber(initialChicks);
        const rawLive = parseCommaNumber(liveChicks);
        const rawTray = parseCommaNumber(trayPrice);
        const parsedInitial = Math.max(1, Math.floor(Number.isNaN(rawInitial) ? 300 : rawInitial));
        const parsedLive = Math.max(
          0,
          Math.min(parsedInitial, Math.floor(Number.isNaN(rawLive) ? parsedInitial : rawLive))
        );
        const parsedTrayPrice = Math.max(0, Number.isNaN(rawTray) ? 0 : rawTray);
        const farmId = await createFarmWithSeed({
          farmName,
          arrivalDate,
          initialChicks: parsedInitial,
          currentLiveChicks: parsedLive,
          trayPriceKes: parsedTrayPrice,
        });
        onFarmConnected(farmId);
      } else {
        const farmId = await joinFarmByPin(farmName, pin);
        onFarmConnected(farmId);
      }
    } catch (err) {
      setErrorMsg(
        getUserFriendlyError(err, 'Could not connect to your farm. Please try again.')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#EAEFE8] text-[#0F1A12] flex flex-col justify-center px-4 py-8">
      <FarmWallpaper />
      <div className="relative z-10 max-w-lg w-full mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HenLogoIcon className="w-12 h-12 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold font-display text-[#0F1A12]">KukuTrack</h1>
              <p className="text-sm font-semibold text-[#425446]">Simple Poultry Records &amp; Costs</p>
            </div>
          </div>
          <PWAInstallButton variant="compact" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-6 space-y-6 shadow-[0_6px_24px_rgba(15,26,18,0.08)]"
        >
          {!user ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <h2 className="text-xl font-bold font-display text-[#0A140C]">
                  Step 1: Sign in to Sync Your Farm
                </h2>
                <p className="text-base font-medium text-[#2F4133]">
                  Sign in once with your Google account so your records stay safe and sync
                  automatically across your farm&apos;s phones.
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[54px] rounded-xl bg-[#14532D] text-white font-bold text-base px-4 py-3 hover:bg-[#0E3D20] disabled:opacity-60 transition-colors flex items-center justify-center gap-3 shadow-xs"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>{busy ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              {errorMsg && (
                <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
                  {errorMsg}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E4EBE4]">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#425446]">Signed in as</p>
                  <p className="text-sm font-bold text-[#0F1A12] truncate">
                    {user.email || user.displayName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => signOutUser()}
                  className="min-h-[44px] px-3 py-2 text-sm font-bold text-[#14532D] border border-[#D0DDD2] bg-[#F4F7F4] rounded-xl hover:bg-[#E9EFE8] transition-colors whitespace-nowrap shrink-0"
                >
                  Change Account
                </button>
              </div>

              {userFlocks.length > 0 && (
                <div className="rounded-2xl bg-[#F4F7F4] border border-[#D0DDD2] p-3.5 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#14532D]">
                    Your Saved Flocks
                  </p>
                  <div className="space-y-2">
                    {userFlocks.map((flock) => {
                      const age = getFlockAgeAndStage(flock.arrivalDate, flock.currentLiveChicks);
                      return (
                        <button
                          key={flock.id}
                          type="button"
                          onClick={() => onFarmConnected(flock.id)}
                          className="w-full text-left rounded-xl bg-white border border-[#D0DDD2] hover:border-[#14532D] p-3 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-base font-bold text-[#0F1A12] truncate">
                              {flock.name}
                            </p>
                            <p className="text-xs font-semibold text-[#425446] font-figures">
                              {flock.currentLiveChicks} birds · {age.completedWeeks} wks{' '}
                              {age.remainderDays}d · {formatDateShort(flock.arrivalDate)}
                            </p>
                          </div>
                          <span className="text-xs font-extrabold text-[#14532D] shrink-0">
                            Open →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#E3EAE4] border border-[#B7C4B8] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    setErrorMsg('');
                  }}
                  className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap px-3 ${
                    mode === 'create'
                      ? 'bg-[#14532D] text-white shadow-xs'
                      : 'text-[#2F4133] hover:text-[#0A140C]'
                  }`}
                >
                  Start My Farm
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('join');
                    setErrorMsg('');
                  }}
                  className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap px-3 ${
                    mode === 'join'
                      ? 'bg-[#14532D] text-white shadow-xs'
                      : 'text-[#2F4133] hover:text-[#0A140C]'
                  }`}
                >
                  Join Existing Farm
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                    {mode === 'create' ? 'Farm Name' : 'Farm Invite Code (or Legacy Farm Name)'}
                  </label>
                  <input
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder={
                      mode === 'create' ? 'e.g. Green Valley Layers' : 'e.g. KT-8392-H4KP'
                    }
                    maxLength={80}
                    className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 py-2.5 text-base font-medium text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                  />
                </div>

                {mode === 'join' && (
                  <div>
                    <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                      Secret Farm PIN (shared by farm owner)
                    </label>
                    <div className="relative">
                      <input
                        type={showPin ? 'text' : 'password'}
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="Enter your farm PIN"
                        inputMode="text"
                        className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white pl-4 pr-12 py-2.5 text-base font-bold font-figures text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin((s) => !s)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#2F4133] hover:text-[#0A140C]"
                        aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                      >
                        {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'create' && (
                  <div className="rounded-xl border border-[#D0DDD2] bg-[#F4F7F4] p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#14532D]">
                      Starting Flock Details
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#2F4133] mb-1">
                          Arrival Date
                        </label>
                        <input
                          type="date"
                          value={arrivalDate}
                          onChange={(e) => setArrivalDate(e.target.value)}
                          className="w-full min-h-[44px] rounded-lg border-2 border-[#8FA392] bg-white px-3 text-sm font-medium text-[#0A140C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#2F4133] mb-1">
                          Initial Chicks
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={initialChicks}
                          onKeyDown={blockNegativeKeys}
                          onChange={(e) => {
                            const clean = formatInputWithCommas(e.target.value, false);
                            setInitialChicks(clean);
                            setLiveChicks(clean);
                          }}
                          className="w-full min-h-[44px] rounded-lg border-2 border-[#8FA392] bg-white px-3 text-sm font-bold font-figures text-[#0A140C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#2F4133] mb-1">
                          Tray Price (KES)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={trayPrice}
                          onKeyDown={blockNegativeKeys}
                          onChange={(e) =>
                            setTrayPrice(formatInputWithCommas(e.target.value, false))
                          }
                          className="w-full min-h-[44px] rounded-lg border-2 border-[#8FA392] bg-white px-3 text-sm font-bold font-figures text-[#0A140C]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 text-xs font-medium text-[#2F4133]">
                  {mode === 'create' ? (
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#14532D]" />
                  ) : (
                    <Users className="w-4 h-4 shrink-0 mt-0.5 text-[#14532D]" />
                  )}
                  <p>
                    {mode === 'create'
                      ? 'Your new farm is completely private and locked to your Google account. Other users cannot see your farm unless you generate a Partner Invite in Settings.'
                      : 'Ask the farm owner to open Settings -> Family Sync & Security and create a Partner Invite Code + PIN.'}
                  </p>
                </div>
              </div>

              {errorMsg && (
                <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[54px] rounded-xl bg-[#14532D] text-white font-bold text-base px-4 py-3 hover:bg-[#0E3D20] disabled:opacity-60 transition-colors shadow-xs"
              >
                {busy
                  ? 'Connecting...'
                  : mode === 'create'
                    ? 'Open My Farm'
                    : 'Connect to Farm'}
              </button>
            </form>
          )}
        </motion.div>

        <footer className="mt-2.5 text-center">
          <button
            type="button"
            onClick={() => setShowRulesModal(true)}
            className="text-[11px] leading-tight font-medium text-[#425446] hover:text-[#14532D] hover:underline transition-colors py-1"
          >
            Made by <strong className="font-bold text-[#0F1A12]">Alpha Solutions</strong> · &copy;
            2026 · Copyright &amp; Rules
          </button>
        </footer>
      </div>

      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-white to-[#F4F8F4] border border-[#D0DDD2] max-h-[88dvh] flex flex-col shadow-xl animate-sheet-up">
            <div className="w-10 h-1.5 bg-[#D0DDD2] rounded-full mx-auto my-2.5 sm:hidden" />
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E4EBE4]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#14532D]" />
                <h3 className="text-lg font-bold font-display text-[#0F1A12]">
                  Copyright &amp; App Rules
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#425446] hover:bg-[#E9EFE8]"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <CopyrightRulesContent />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
