import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Eye, EyeOff, Lock, ShieldCheck, Users } from 'lucide-react';
import { getUserFriendlyError, signInWithGoogle, signOutUser } from '../lib/firebase';
import { createFarmWithSeed, joinFarmByPin, validateNewPinStrength } from '../lib/farmService';
import { HenLogoIcon } from './ChickenIcons';
import { FarmWallpaper } from './FarmWallpaper';
import { PWAInstallButton } from './PWAInstallButton';
import {
  blockNegativeKeys,
  formatDateShort,
  formatInputWithCommas,
  getFlockAgeAndStage,
  parseCommaNumber,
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
  const [seedNov4, setSeedNov4] = useState(true);
  const [arrivalDate, setArrivalDate] = useState('2026-11-04');
  const [initialChicks, setInitialChicks] = useState('300');
  const [liveChicks, setLiveChicks] = useState('285');
  const [trayPrice, setTrayPrice] = useState('380');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
      setErrorMsg('Please enter your Farm Name.');
      return;
    }
    if (mode === 'create') {
      const pinIssue = validateNewPinStrength(pin);
      if (pinIssue) {
        setErrorMsg(pinIssue);
        return;
      }
    } else if (pin.trim().length < 4) {
      setErrorMsg('Please enter your Secret Farm PIN (at least 4 characters).');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'create') {
        const rawInitial = parseCommaNumber(initialChicks);
        const rawLive = parseCommaNumber(liveChicks);
        const rawTray = parseCommaNumber(trayPrice);
        const parsedInitial = Math.max(1, Math.floor(Number.isNaN(rawInitial) ? 300 : rawInitial));
        const parsedLive = seedNov4
          ? 285
          : Math.max(0, Math.min(parsedInitial, Math.floor(Number.isNaN(rawLive) ? parsedInitial : rawLive)));
        const parsedTrayPrice = Math.max(0, Number.isNaN(rawTray) ? 0 : rawTray);
        const farmId = await createFarmWithSeed({
          farmName,
          pin,
          arrivalDate,
          initialChicks: parsedInitial,
          currentLiveChicks: parsedLive,
          trayPriceKes: parsedTrayPrice,
          seedWithNov4Flock: seedNov4,
          existingFarmIds: userFlocks.map((f) => f.id),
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

        <div className="bg-white border border-[#D0DDD2] rounded-3xl p-6 space-y-6 shadow-xs">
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
                    Farm Name
                  </label>
                  <input
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="e.g. Green Valley Layers"
                    maxLength={80}
                    className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 py-2.5 text-base font-medium text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                    Secret Farm PIN (
                    {mode === 'create'
                      ? 'min 6 characters, share only with trusted partners'
                      : 'entered when farm was created'}
                    )
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder={
                        mode === 'create'
                          ? 'Enter 6+ digits or letters'
                          : 'Enter your farm PIN'
                      }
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

                {mode === 'create' && (
                  <div className="rounded-xl border-2 border-[#B7C4B8] bg-[#EEF2EE] p-4 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={seedNov4}
                        onChange={(e) => setSeedNov4(e.target.checked)}
                        className="mt-1 h-5 w-5 rounded accent-[#14532D] shrink-0"
                      />
                      <div>
                        <span className="block text-sm font-bold text-[#0A140C]">
                          Pre-load my Nov 4, 2026 flock records
                        </span>
                        <span className="block text-xs font-medium text-[#2F4133] mt-0.5">
                          Loads 300 chicks (285 live, KES 48,000), transport/misc (KES 2,000), feeds
                          (KES 21,500), 4 vaccines (KES 1,900), multivitamin (KES 800), charcoal (KES
                          3,000), and Dec 22 schedule.
                        </span>
                      </div>
                    </label>

                    {!seedNov4 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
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
                    )}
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
                      ? 'Your Farm Name + PIN creates a private lock. Strangers who open the website cannot see your farm. Once your farm partner joins, you can lock new joins in Settings.'
                      : 'Enter the exact Farm Name and Secret PIN used when creating the farm.'}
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
        </div>
      </div>
    </div>
  );
};
