import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Eye, EyeOff, Lock, ShieldCheck, Users } from 'lucide-react';
import { signInWithGoogle, signOutUser } from '../lib/firebase';
import { createFarmWithSeed, joinFarmByPin } from '../lib/farmService';
import { HenLogoIcon } from './ChickenIcons';
import { PWAInstallButton } from './PWAInstallButton';
import {
  blockNegativeKeys,
  sanitizeNonNegativeNumberString,
} from '../lib/poultryStandards';

interface AuthFarmGateProps {
  user: User | null;
  onFarmConnected: (farmId: string) => void;
}

export const AuthFarmGate: React.FC<AuthFarmGateProps> = ({ user, onFarmConnected }) => {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [farmName, setFarmName] = useState('KukuTrack Farm');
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
    if (!farmName.trim()) {
      setErrorMsg('Please enter your Farm Name.');
      return;
    }
    if (pin.trim().length < 4) {
      setErrorMsg('Please enter a Secret Farm PIN (at least 4 digits/letters).');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'create') {
        const parsedInitial = Math.max(1, Math.floor(Number(initialChicks) || 300));
        const parsedLive = seedNov4
          ? 285
          : Math.max(0, Math.min(parsedInitial, Math.floor(Number(liveChicks) || parsedInitial)));
        const parsedTrayPrice = Math.max(0, Number(trayPrice) || 0);
        const farmId = await createFarmWithSeed({
          farmName,
          pin,
          arrivalDate,
          initialChicks: parsedInitial,
          currentLiveChicks: parsedLive,
          trayPriceKes: parsedTrayPrice,
          seedWithNov4Flock: seedNov4,
        });
        onFarmConnected(farmId);
      } else {
        const farmId = await joinFarmByPin(farmName, pin);
        onFarmConnected(farmId);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1C231D] flex flex-col justify-center px-4 py-8">
      <div className="max-w-lg w-full mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HenLogoIcon className="w-12 h-12 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold font-display text-[#1C231D]">KukuTrack</h1>
              <p className="text-sm text-[#5A635B]">Simple Poultry Records &amp; Costs</p>
            </div>
          </div>
          <PWAInstallButton variant="compact" />
        </div>

        <div className="bg-white border border-[#E5E0D5] rounded-2xl p-6 space-y-6 shadow-sm">
          {!user ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <h2 className="text-xl font-bold font-display">Step 1: Sign in to Sync Your Farm</h2>
                <p className="text-base text-[#5A635B]">
                  Sign in once with your Google account so your records stay safe and sync
                  automatically across your farm&apos;s phones.
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[54px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base px-4 py-3 hover:bg-[#17492D] disabled:opacity-60 transition-colors flex items-center justify-center gap-3"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>{busy ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              {errorMsg && (
                <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
                  {errorMsg}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E5E0D5]">
                <div className="min-w-0">
                  <p className="text-xs text-[#5A635B]">Signed in as</p>
                  <p className="text-sm font-semibold truncate">{user.email || user.displayName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => signOutUser()}
                  className="min-h-[44px] px-3 py-2 text-sm font-semibold text-[#5A635B] hover:text-[#1C231D] rounded-xl hover:bg-[#F2EFE6] transition-colors whitespace-nowrap shrink-0"
                >
                  Change Account
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F2EFE6] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    setErrorMsg('');
                  }}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap px-3 ${
                    mode === 'create'
                      ? 'bg-white text-[#1C231D] shadow-sm'
                      : 'text-[#5A635B] hover:text-[#1C231D]'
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
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap px-3 ${
                    mode === 'join'
                      ? 'bg-white text-[#1C231D] shadow-sm'
                      : 'text-[#5A635B] hover:text-[#1C231D]'
                  }`}
                >
                  Join Existing Farm
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                    Farm Name
                  </label>
                  <input
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="e.g. KukuTrack Farm"
                    maxLength={80}
                    className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2.5 text-base text-[#1C231D] focus:outline-none focus:ring-2 focus:ring-[#1F5E3B]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                    Secret Farm PIN (share only with trusted farm partners)
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Choose a secret PIN (e.g. 482910)"
                      inputMode="text"
                      className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] pl-4 pr-12 py-2.5 text-base font-figures text-[#1C231D] focus:outline-none focus:ring-2 focus:ring-[#1F5E3B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((s) => !s)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A635B] hover:text-[#1C231D]"
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {mode === 'create' && (
                  <div className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] p-4 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={seedNov4}
                        onChange={(e) => setSeedNov4(e.target.checked)}
                        className="mt-1 h-5 w-5 rounded accent-[#1F5E3B] shrink-0"
                      />
                      <div>
                        <span className="block text-sm font-semibold text-[#1C231D]">
                          Pre-load my Nov 4, 2026 flock records
                        </span>
                        <span className="block text-xs text-[#5A635B] mt-0.5">
                          Loads 300 chicks (285 live), Nov 4 &amp; Nov 18 feeds (KES 4,300 &amp;
                          4,600), Dec 8 feed reminder, 4 completed vaccines, and Dec 22 schedule.
                        </span>
                      </div>
                    </label>

                    {!seedNov4 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#5A635B] mb-1">
                            Arrival Date
                          </label>
                          <input
                            type="date"
                            value={arrivalDate}
                            onChange={(e) => setArrivalDate(e.target.value)}
                            className="w-full min-h-[44px] rounded-lg border border-[#E5E0D5] bg-white px-3 text-sm"
                          />
                        </div>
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
                            onChange={(e) => {
                              const clean = sanitizeNonNegativeNumberString(e.target.value, false);
                              setInitialChicks(clean);
                              setLiveChicks(clean);
                            }}
                            className="w-full min-h-[44px] rounded-lg border border-[#E5E0D5] bg-white px-3 text-sm font-figures"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#5A635B] mb-1">
                            Tray Price (KES)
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
                            className="w-full min-h-[44px] rounded-lg border border-[#E5E0D5] bg-white px-3 text-sm font-figures"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-start gap-2.5 text-xs text-[#5A635B]">
                  {mode === 'create' ? (
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#1F5E3B]" />
                  ) : (
                    <Users className="w-4 h-4 shrink-0 mt-0.5 text-[#1F5E3B]" />
                  )}
                  <p>
                    {mode === 'create'
                      ? 'Your Farm Name + PIN creates a private lock. Strangers who open the website cannot see your farm. Once your farm partner joins, you can lock new joins in Settings.'
                      : 'Enter the exact Farm Name and Secret PIN used when creating the farm.'}
                  </p>
                </div>
              </div>

              {errorMsg && (
                <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[54px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base px-4 py-3 hover:bg-[#17492D] disabled:opacity-60 transition-colors"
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
