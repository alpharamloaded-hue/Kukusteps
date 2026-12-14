import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Plus, Settings } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  AppTab,
  EggLogDoc,
  ExpenseCategory,
  ExpenseDoc,
  FarmDoc,
  MortalityLogDoc,
  SyncEventDoc,
  VaccineDoc,
} from './types';
import {
  auth,
  clearStoredFarmIdForUser,
  clearUserOfflineCaches,
  db,
  getCachedFarmBundle,
  getCachedFlocksForUser,
  getCachedSession,
  getStoredFarmIdForUser,
  handleFirestoreError,
  OperationType,
  SessionUser,
  setCachedFarmBundle,
  setCachedFlocksForUser,
  setCachedSession,
  setStoredFarmIdForUser,
  testConnection,
} from './lib/firebase';
import { detectSyncConflicts, reconcileConflictWinner } from './lib/farmService';
import { todayIsoDate } from './lib/poultryStandards';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthFarmGate } from './components/AuthFarmGate';
import { FarmWallpaper } from './components/FarmWallpaper';
import {
  ChickIcon,
  ChickToHenLoader,
  CostsWalletIcon,
  EggTrayIcon,
  FeedSackIcon,
  HenLogoIcon,
  SyringeCalendarIcon,
} from './components/ChickenIcons';
import { HomeTab } from './components/HomeTab';
import { CostsTab } from './components/CostsTab';
import { FeedTab } from './components/FeedTab';
import { EggsTab } from './components/EggsTab';
import { CalendarTab } from './components/CalendarTab';
import {
  AddVaccineSheet,
  CompleteVaccineSheet,
  EggSheet,
  ExpenseDetailSheet,
  ExpenseSheet,
  MortalitySheet,
} from './components/ActionSheets';
import { SettingsModal } from './components/SettingsModal';

function KukuTrackShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [activeFarmId, setActiveFarmId] = useState<string | null>(null);

  const [farm, setFarm] = useState<FarmDoc | null>(null);
  const [userFlocks, setUserFlocks] = useState<FarmDoc[]>([]);
  const [expenses, setExpenses] = useState<ExpenseDoc[]>([]);
  const [mortalityLogs, setMortalityLogs] = useState<MortalityLogDoc[]>([]);
  const [vaccines, setVaccines] = useState<VaccineDoc[]>([]);
  const [eggLogs, setEggLogs] = useState<EggLogDoc[]>([]);
  const [syncEvents, setSyncEvents] = useState<SyncEventDoc[]>([]);
  const [loadingFarm, setLoadingFarm] = useState(false);
  const reconciledKeysRef = useRef<Set<string>>(new Set());

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal / Bottom Sheet States
  const [inspectingExpense, setInspectingExpense] = useState<ExpenseDoc | null>(null);
  const [expenseSheet, setExpenseSheet] = useState<{
    open: boolean;
    editing: ExpenseDoc | null;
    defaultCategory: ExpenseCategory;
  }>({ open: false, editing: null, defaultCategory: 'feed' });
  const [mortalityOpen, setMortalityOpen] = useState(false);
  const [eggSheet, setEggSheet] = useState<{ open: boolean; editing: EggLogDoc | null }>({
    open: false,
    editing: null,
  });
  const [vaccineToComplete, setVaccineToComplete] = useState<VaccineDoc | null>(null);
  const [addVaccineOpen, setAddVaccineOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openRulesInSettings, setOpenRulesInSettings] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const resetFarmDataState = () => {
    setFarm(null);
    setExpenses([]);
    setMortalityLogs([]);
    setVaccines([]);
    setEggLogs([]);
    setSyncEvents([]);
    reconciledKeysRef.current.clear();
    setInspectingExpense(null);
    setExpenseSheet({ open: false, editing: null, defaultCategory: 'feed' });
    setMortalityOpen(false);
    setEggSheet({ open: false, editing: null });
    setVaccineToComplete(null);
    setAddVaccineOpen(false);
  };

  useEffect(() => {
    testConnection();
    let settled = false;
    let prevUid: string | null = null;

    // On WiFi with no internet, Firebase Auth's background token check can stall.
    // Fall back to the UID-scoped cached session after 1.8s so the farmer enters immediately.
    const authFallbackTimer = setTimeout(() => {
      if (settled) return;
      const cached = getCachedSession();
      if (cached && cached.emailVerified) {
        prevUid = cached.uid;
        setUser(cached);
        setUserFlocks(getCachedFlocksForUser(cached.uid));
        setActiveFarmId(getStoredFarmIdForUser(cached.uid));
      } else {
        setUser(null);
        setActiveFarmId(null);
      }
      setAuthReady(true);
    }, 1800);

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      settled = true;
      clearTimeout(authFallbackTimer);

      const nextSession: SessionUser | null = nextUser
        ? {
            uid: nextUser.uid,
            email: nextUser.email,
            displayName: nextUser.displayName,
            emailVerified: nextUser.emailVerified,
          }
        : null;
      const nextUid = nextSession?.uid ?? null;

      if (!nextSession) {
        clearUserOfflineCaches(prevUid);
        resetFarmDataState();
        setUserFlocks([]);
        setSettingsOpen(false);
        setOpenRulesInSettings(false);
        setActiveFarmId(null);
      } else if (!nextSession.emailVerified || prevUid !== nextUid) {
        if (prevUid && prevUid !== nextUid) {
          clearUserOfflineCaches(prevUid);
        }
        resetFarmDataState();
        setUserFlocks(
          nextSession.emailVerified ? getCachedFlocksForUser(nextSession.uid) : []
        );
        setSettingsOpen(false);
        setOpenRulesInSettings(false);
        if (nextSession.emailVerified) {
          setCachedSession(nextSession);
          setActiveFarmId(getStoredFarmIdForUser(nextSession.uid));
        } else {
          setCachedSession(null);
          setActiveFarmId(null);
        }
      } else {
        setCachedSession(nextSession);
      }

      prevUid = nextUid;
      setUser(nextSession);
      setAuthReady(true);
    });

    return () => {
      clearTimeout(authFallbackTimer);
      unsub();
    };
  }, []);

  // Real-time list of all flocks the signed-in farmer belongs to (bounded to 25)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setUserFlocks([]);
      return;
    }
    const cachedFlocks = getCachedFlocksForUser(user.uid);
    if (cachedFlocks.length > 0) {
      setUserFlocks(cachedFlocks);
    }

    const flocksQ = query(
      collection(db, 'farms'),
      where('memberUids', 'array-contains', user.uid),
      limit(25)
    );
    const unsubFlocks = onSnapshot(
      flocksQ,
      (snap) => {
        const list: FarmDoc[] = snap.docs
          .map((d) => {
            const data = d.data();
            const memberUids = Array.isArray(data.memberUids)
              ? data.memberUids.filter((u): u is string => typeof u === 'string')
              : [];
            return {
              id: d.id,
              name: String(data.name || 'My Flock'),
              arrivalDate: String(data.arrivalDate || todayIsoDate()),
              initialChicks: Number(data.initialChicks || 0),
              currentLiveChicks: Number(data.currentLiveChicks ?? 0),
              breed: 'commercial_layers' as const,
              trayPriceKes: Number(data.trayPriceKes ?? 0),
              ownerUid: String(data.ownerUid || ''),
              memberUids,
              inviteLocked: Boolean(data.inviteLocked),
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
          .filter((item) => item.memberUids.includes(user.uid));
        list.sort((a, b) => b.arrivalDate.localeCompare(a.arrivalDate));
        setUserFlocks(list);
        setCachedFlocksForUser(user.uid, list);
      },
      (err) => {
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('offline') || msg.includes('unavailable')) return;
        handleFirestoreError(err, OperationType.LIST, 'farms');
      }
    );
    return unsubFlocks;
  }, [authReady, user?.uid, user?.emailVerified]);

  const handleSelectFarm = (farmId: string) => {
    resetFarmDataState();
    if (user?.uid) {
      setStoredFarmIdForUser(user.uid, farmId);
    }
    setActiveFarmId(farmId);
  };

  const handleSwitchFarm = () => {
    clearStoredFarmIdForUser(user?.uid);
    resetFarmDataState();
    setActiveFarmId(null);
    setSettingsOpen(false);
  };

  // Real-time Firestore Listeners (gated on authReady + verified user + activeFarmId)
  useEffect(() => {
    resetFarmDataState();
    if (!authReady || !user || !user.emailVerified || !activeFarmId) {
      setLoadingFarm(false);
      return;
    }

    const cachedBundle = getCachedFarmBundle(user.uid, activeFarmId);
    if (cachedBundle) {
      setFarm(cachedBundle.farm);
      setExpenses(cachedBundle.expenses);
      setMortalityLogs(cachedBundle.mortalityLogs);
      setVaccines(cachedBundle.vaccines);
      setEggLogs(cachedBundle.eggLogs);
      setSyncEvents(cachedBundle.syncEvents || []);
      setLoadingFarm(false);
    } else {
      setLoadingFarm(true);
    }

    const farmLoadTimeout = setTimeout(() => {
      setLoadingFarm(false);
    }, 2000);

    const farmRef = doc(db, 'farms', activeFarmId);
    const unsubFarm = onSnapshot(
      farmRef,
      (snap) => {
        clearTimeout(farmLoadTimeout);
        if (!snap.exists()) {
          setFarm(null);
          setLoadingFarm(false);
          return;
        }
        const d = snap.data();
        const memberUids = Array.isArray(d.memberUids)
          ? d.memberUids.filter((u): u is string => typeof u === 'string')
          : [];
        if (!memberUids.includes(user.uid)) {
          clearStoredFarmIdForUser(user.uid);
          resetFarmDataState();
          setActiveFarmId(null);
          setLoadingFarm(false);
          return;
        }
        setFarm({
          id: snap.id,
          name: String(d.name || 'My Farm'),
          arrivalDate: String(d.arrivalDate || todayIsoDate()),
          initialChicks: Number(d.initialChicks || 0),
          currentLiveChicks: Number(d.currentLiveChicks ?? 0),
          breed: 'commercial_layers',
          trayPriceKes: Number(d.trayPriceKes ?? 0),
          ownerUid: String(d.ownerUid || ''),
          memberUids,
          inviteLocked: Boolean(d.inviteLocked),
          editVersion: typeof d.editVersion === 'number' ? d.editVersion : 1,
          clientEditedAtMs: typeof d.clientEditedAtMs === 'number' ? d.clientEditedAtMs : 0,
          lastEditedByUid: typeof d.lastEditedByUid === 'string' ? d.lastEditedByUid : undefined,
          lastEditedByName: typeof d.lastEditedByName === 'string' ? d.lastEditedByName : undefined,
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        });
        setLoadingFarm(false);
      },
      (err) => {
        clearTimeout(farmLoadTimeout);
        setLoadingFarm(false);
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('offline') || msg.includes('unavailable')) {
          return;
        }
        if (msg.includes('permission')) {
          clearStoredFarmIdForUser(user.uid);
          resetFarmDataState();
          setActiveFarmId(null);
        } else {
          handleFirestoreError(err, OperationType.GET, `farms/${activeFarmId}`);
        }
      }
    );

    const expQ = query(collection(db, 'farms', activeFarmId, 'expenses'), limit(200));
    const unsubExp = onSnapshot(
      expQ,
      (snap) => {
        setExpenses(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              category: data.category,
              title: String(data.title || ''),
              amountKes: Number(data.amountKes || 0),
              quantityLabel: String(data.quantityLabel || ''),
              date: String(data.date || ''),
              notes: String(data.notes || ''),
              needsCostReview: Boolean(data.needsCostReview),
              createdByUid: String(data.createdByUid || ''),
              editVersion: typeof data.editVersion === 'number' ? data.editVersion : 1,
              clientEditedAtMs: typeof data.clientEditedAtMs === 'number' ? data.clientEditedAtMs : 0,
              lastEditedByUid: typeof data.lastEditedByUid === 'string' ? data.lastEditedByUid : undefined,
              lastEditedByName: typeof data.lastEditedByName === 'string' ? data.lastEditedByName : undefined,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => {
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('offline') || msg.includes('unavailable')) return;
        handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/expenses`);
      }
    );

    const mortQ = query(collection(db, 'farms', activeFarmId, 'mortalityLogs'), limit(100));
    const unsubMort = onSnapshot(
      mortQ,
      (snap) => {
        setMortalityLogs(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: String(data.date || ''),
              countDied: Number(data.countDied || 0),
              reason: String(data.reason || ''),
              createdByUid: String(data.createdByUid || ''),
              createdAt: data.createdAt,
            };
          })
        );
      },
      (err) => {
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('offline') || msg.includes('unavailable')) return;
        handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/mortalityLogs`);
      }
    );

    const vaxQ = query(collection(db, 'farms', activeFarmId, 'vaccines'), limit(50));
    const unsubVax = onSnapshot(
      vaxQ,
      (snap) => {
        setVaccines(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              orderIndex: Number(data.orderIndex || 1),
              name: String(data.name || ''),
              stageLabel: String(data.stageLabel || ''),
              scheduledDate: String(data.scheduledDate || ''),
              status: data.status === 'completed' ? 'completed' : 'upcoming',
              costKes: Number(data.costKes || 0),
              method: String(data.method || ''),
              completedDate: String(data.completedDate || ''),
              notes: String(data.notes || ''),
              createdByUid: String(data.createdByUid || ''),
              editVersion: typeof data.editVersion === 'number' ? data.editVersion : 1,
              clientEditedAtMs: typeof data.clientEditedAtMs === 'number' ? data.clientEditedAtMs : 0,
              lastEditedByUid: typeof data.lastEditedByUid === 'string' ? data.lastEditedByUid : undefined,
              lastEditedByName: typeof data.lastEditedByName === 'string' ? data.lastEditedByName : undefined,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => {
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('offline') || msg.includes('unavailable')) return;
        handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/vaccines`);
      }
    );

    const eggQ = query(collection(db, 'farms', activeFarmId, 'eggLogs'), limit(200));
    const unsubEgg = onSnapshot(
      eggQ,
      (snap) => {
        setEggLogs(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: String(data.date || ''),
              periodType: data.periodType === 'weekly' ? 'weekly' : 'daily',
              traysCount: Number(data.traysCount || 0),
              looseEggs: Number(data.looseEggs || 0),
              pricePerTrayKes: Number(data.pricePerTrayKes || 0),
              totalIncomeKes: Number(data.totalIncomeKes || 0),
              notes: String(data.notes || ''),
              createdByUid: String(data.createdByUid || ''),
              editVersion: typeof data.editVersion === 'number' ? data.editVersion : 1,
              clientEditedAtMs: typeof data.clientEditedAtMs === 'number' ? data.clientEditedAtMs : 0,
              lastEditedByUid: typeof data.lastEditedByUid === 'string' ? data.lastEditedByUid : undefined,
              lastEditedByName: typeof data.lastEditedByName === 'string' ? data.lastEditedByName : undefined,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => {
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('offline') || msg.includes('unavailable')) return;
        handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/eggLogs`);
      }
    );

    const syncQ = query(collection(db, 'farms', activeFarmId, 'syncConflicts'), limit(60));
    const unsubSync = onSnapshot(
      syncQ,
      (snap) => {
        setSyncEvents(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              targetType: data.targetType,
              targetId: String(data.targetId || ''),
              targetTitle: String(data.targetTitle || ''),
              baseVersion: Number(data.baseVersion || 1),
              clientEditedAtMs: Number(data.clientEditedAtMs || 0),
              actorUid: String(data.actorUid || ''),
              actorName: String(data.actorName || 'Farm Partner'),
              summaryText: String(data.summaryText || ''),
              restoreAmountKes: Number(data.restoreAmountKes || 0),
              restoreCount: Number(data.restoreCount || 0),
              restoreExtraCount: Number(data.restoreExtraCount || 0),
              restoreDate: String(data.restoreDate || ''),
              restoreLabel: String(data.restoreLabel || ''),
              restoreCategory: String(data.restoreCategory || ''),
              restoreNotes: String(data.restoreNotes || ''),
              resolvedAtMs: Number(data.resolvedAtMs || 0),
              resolvedByUid: String(data.resolvedByUid || ''),
              createdAt: data.createdAt,
            };
          })
        );
      },
      (err) => {
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('permission')) return;
        handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/syncConflicts`);
      }
    );

    return () => {
      clearTimeout(farmLoadTimeout);
      unsubFarm();
      unsubExp();
      unsubMort();
      unsubVax();
      unsubEgg();
      unsubSync();
    };
  }, [authReady, user?.uid, user?.emailVerified, activeFarmId]);

  const activeConflicts = useMemo(() => detectSyncConflicts(syncEvents), [syncEvents]);

  // Auto-reconcile if a partner's older offline edit arrived later and overwrote a newer save
  useEffect(() => {
    if (!user?.uid || !user.emailVerified || !farm || farm.id !== activeFarmId) return;
    if (activeConflicts.length === 0) return;

    for (const conflict of activeConflicts) {
      if (conflict.newest.actorUid !== user.uid) continue;

      let currentClientEditedAtMs = 0;
      let existingVaxExp: ExpenseDoc | null = null;
      if (conflict.targetType === 'expense') {
        const match = expenses.find((e) => e.id === conflict.targetId);
        if (!match) continue;
        currentClientEditedAtMs = match.clientEditedAtMs ?? 0;
      } else if (conflict.targetType === 'eggLog') {
        const match = eggLogs.find((e) => e.id === conflict.targetId);
        if (!match) continue;
        currentClientEditedAtMs = match.clientEditedAtMs ?? 0;
      } else if (conflict.targetType === 'vaccine') {
        const match = vaccines.find((v) => v.id === conflict.targetId);
        if (!match) continue;
        currentClientEditedAtMs = match.clientEditedAtMs ?? 0;
        existingVaxExp = expenses.find((e) => e.id === `exp_vax_${conflict.targetId}`) || null;
      } else {
        continue;
      }

      if (currentClientEditedAtMs >= conflict.newest.clientEditedAtMs) continue;
      const key = `${conflict.key}:${conflict.newest.id}:${currentClientEditedAtMs}`;
      if (reconciledKeysRef.current.has(key)) continue;
      reconciledKeysRef.current.add(key);

      void reconcileConflictWinner(
        farm.id,
        conflict,
        currentClientEditedAtMs,
        existingVaxExp
      );
    }
  }, [user?.uid, user?.emailVerified, farm, activeFarmId, activeConflicts, expenses, eggLogs, vaccines]);

  useEffect(() => {
    if (!user?.uid || !user.emailVerified || !farm || farm.id !== activeFarmId) return;
    setCachedFarmBundle(user.uid, farm.id, {
      farm,
      expenses,
      mortalityLogs,
      vaccines,
      eggLogs,
      syncEvents,
    });
  }, [user?.uid, user?.emailVerified, activeFarmId, farm, expenses, mortalityLogs, vaccines, eggLogs, syncEvents]);

  if (!authReady) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[#EAEFE8]">
        <FarmWallpaper />
        <div className="relative z-10 flex flex-col items-center gap-2.5">
          <ChickToHenLoader className="w-28 h-28" />
          <p className="text-base font-bold text-[#0F1A12]">Opening KukuTrack...</p>
        </div>
      </div>
    );
  }

  if (!user || !user.emailVerified || !activeFarmId || (!farm && !loadingFarm)) {
    return (
      <AuthFarmGate
        user={user}
        userFlocks={userFlocks}
        onFarmConnected={handleSelectFarm}
      />
    );
  }

  if (loadingFarm && !farm) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[#EAEFE8]">
        <FarmWallpaper />
        <div className="relative z-10 flex flex-col items-center gap-2.5">
          <ChickToHenLoader className="w-28 h-28" />
          <p className="text-base font-bold text-[#0F1A12]">Loading farm records...</p>
        </div>
      </div>
    );
  }

  if (!farm) return null;

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <ChickIcon className="w-6 h-6" /> },
    { id: 'costs', label: 'Costs', icon: <CostsWalletIcon className="w-6 h-6" /> },
    { id: 'feed', label: 'Feed', icon: <FeedSackIcon className="w-6 h-6" /> },
    { id: 'eggs', label: 'Eggs', icon: <EggTrayIcon className="w-6 h-6" /> },
    { id: 'calendar', label: 'Calendar', icon: <SyringeCalendarIcon className="w-6 h-6" /> },
  ];

  const nextVaccineOrder =
    vaccines.reduce((max, v) => Math.max(max, v.orderIndex), 0) + 1;

  return (
    <div className="relative min-h-screen bg-[#EAEFE8] text-[#0F1A12] flex flex-col">
      <FarmWallpaper />

      {/* Top Navigation Bar (Cohesive Agrarian Forest Green Gradient) */}
      <header className="sticky top-0 z-30 h-14 bg-gradient-to-r from-[#196A3B] via-[#14532D] to-[#0D3A1F] text-white border-b border-[#0E3D20] shadow-[0_2px_10px_rgba(14,61,32,0.18)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => switchTab('home')}
            className="flex items-center gap-2.5 text-lg font-bold font-display text-white whitespace-nowrap shrink-0 active:scale-95 transition-transform"
          >
            <HenLogoIcon className="w-9 h-9 shrink-0" />
            <span>KukuTrack</span>
          </button>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`relative min-h-[44px] px-2 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === item.id
                    ? 'text-white'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {item.label}
                {activeTab === item.id && (
                  <motion.span
                    layoutId="desktop-nav-underline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-gradient-to-r from-[#FDE047] to-[#F59E0B]"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  />
                )}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => {
              setOpenRulesInSettings(false);
              setSettingsOpen(true);
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-gradient-to-b from-white/20 to-white/10 hover:from-white/30 hover:to-white/15 active:scale-95 border border-white/30 text-sm font-bold text-white transition-all flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Settings &amp; PDF</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 pb-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
        {activeTab === 'home' && (
          <HomeTab
            farm={farm}
            expenses={expenses}
            eggLogs={eggLogs}
            mortalityLogs={mortalityLogs}
            onOpenAddCost={(cat = 'feed') =>
              setExpenseSheet({ open: true, editing: null, defaultCategory: cat })
            }
            onOpenEditCost={(exp) =>
              setExpenseSheet({ open: true, editing: exp, defaultCategory: exp.category })
            }
            onInspectCost={(exp) => setInspectingExpense(exp)}
            onOpenRecordLoss={() => setMortalityOpen(true)}
            onGoToCosts={() => switchTab('costs')}
            onGoToFeed={() => switchTab('feed')}
            onGoToEggs={() => switchTab('eggs')}
            onToast={showToast}
          />
        )}

        {activeTab === 'costs' && (
          <CostsTab
            farm={farm}
            expenses={expenses}
            mortalityLogs={mortalityLogs}
            onOpenAddCost={(cat = 'feed') =>
              setExpenseSheet({ open: true, editing: null, defaultCategory: cat })
            }
            onOpenEditCost={(exp) =>
              setExpenseSheet({ open: true, editing: exp, defaultCategory: exp.category })
            }
            onInspectCost={(exp) => setInspectingExpense(exp)}
            onToast={showToast}
          />
        )}

        {activeTab === 'feed' && (
          <FeedTab
            farm={farm}
            onOpenAddFeedCost={() =>
              setExpenseSheet({ open: true, editing: null, defaultCategory: 'feed' })
            }
          />
        )}

        {activeTab === 'eggs' && (
          <EggsTab
            farm={farm}
            expenses={expenses}
            eggLogs={eggLogs}
            onOpenAddEgg={() => setEggSheet({ open: true, editing: null })}
            onOpenEditEgg={(log) => setEggSheet({ open: true, editing: log })}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarTab
            farm={farm}
            vaccines={vaccines}
            expenses={expenses}
            mortalityLogs={mortalityLogs}
            onCompleteVaccine={(vax) => setVaccineToComplete(vax)}
            onAddVaccine={() => setAddVaccineOpen(true)}
          />
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Subtle App Footer */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pb-[74px] md:pb-2.5">
        <button
          type="button"
          onClick={() => {
            setOpenRulesInSettings(true);
            setSettingsOpen(true);
          }}
          className="w-full border-t border-[#C6DBC9]/70 py-1.5 flex items-center justify-between gap-2 text-[11px] leading-tight font-medium text-[#425446] hover:text-[#14532D] transition-colors text-left group"
        >
          <span className="truncate group-hover:underline">
            Made by <strong className="font-bold text-[#0F1A12] group-hover:text-[#14532D]">Alpha Solutions</strong> · &copy;
            2026
          </span>
          <span className="font-bold text-[#14532D] group-hover:underline whitespace-nowrap shrink-0">
            Copyright &amp; Rules
          </span>
        </button>
      </footer>

      {/* Mobile Bottom Thumb Navigation (Clean high-contrast outdoor bar) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-white to-white/95 backdrop-blur-md border-t border-[#D0DDD2] pb-safe shadow-[0_-4px_14px_rgba(15,26,18,0.06)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`relative min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all active:scale-95 ${
                  active
                    ? 'text-[#14532D] font-extrabold bg-gradient-to-b from-[#EDF6EE] to-[#E1EFE4]'
                    : 'text-[#425446] font-semibold hover:bg-[#F4F6F3]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    className="absolute top-0 left-3 right-3 h-1 rounded-b-full bg-gradient-to-r from-[#15803D] to-[#14532D]"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  />
                )}
                <span className={active ? 'transition-transform scale-105' : 'opacity-80'}>
                  {item.icon}
                </span>
                <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Add Feed Action Button (WhatsApp-style bottom-right FAB) */}
      <motion.button
        type="button"
        onClick={() => setExpenseSheet({ open: true, editing: null, defaultCategory: 'feed' })}
        aria-label="Add Feed"
        title="Add Feed"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.07, y: -2 }}
        whileTap={{ scale: 0.92 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-30 h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-gradient-to-br from-[#1E7541] via-[#14532D] to-[#0B331B] border-2 border-[#FDE68A]/75 text-white shadow-[0_10px_26px_rgba(15,26,18,0.3)] flex items-center justify-center"
      >
        <FeedSackIcon className="w-8 h-8 sm:w-9 sm:h-9" />
        <span
          className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-gradient-to-br from-[#FDE047] to-[#F59E0B] border-2 border-[#14532D] text-[#0F1A12] flex items-center justify-center shadow-xs"
          aria-hidden="true"
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
        </span>
      </motion.button>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-36 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-gradient-to-r from-[#112416] to-[#0A140C] border-2 border-[#14532D] text-white px-4 py-2.5 text-sm font-bold shadow-lg whitespace-nowrap"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Sheets */}
      {inspectingExpense && (
        <ExpenseDetailSheet
          farmId={farm.id}
          expense={inspectingExpense}
          onClose={() => setInspectingExpense(null)}
          onEdit={() => {
            const target = inspectingExpense;
            setInspectingExpense(null);
            setExpenseSheet({
              open: true,
              editing: target,
              defaultCategory: target.category,
            });
          }}
          onDeleted={showToast}
        />
      )}

      {expenseSheet.open && (
        <ExpenseSheet
          farmId={farm.id}
          editing={expenseSheet.editing}
          defaultCategory={expenseSheet.defaultCategory}
          chicksAlreadyRecorded={expenses.some((e) => e.category === 'chicks')}
          onClose={() =>
            setExpenseSheet({ open: false, editing: null, defaultCategory: 'feed' })
          }
          onSaved={showToast}
        />
      )}

      {mortalityOpen && (
        <MortalitySheet
          farm={farm}
          onClose={() => setMortalityOpen(false)}
          onSaved={showToast}
        />
      )}

      {eggSheet.open && (
        <EggSheet
          farm={farm}
          editing={eggSheet.editing}
          onClose={() => setEggSheet({ open: false, editing: null })}
          onSaved={showToast}
        />
      )}

      {vaccineToComplete && (
        <CompleteVaccineSheet
          farmId={farm.id}
          vaccine={vaccineToComplete}
          existingVaccineExpense={
            expenses.find((e) => e.id === `exp_vax_${vaccineToComplete.id}`) || null
          }
          onClose={() => setVaccineToComplete(null)}
          onSaved={showToast}
        />
      )}

      {addVaccineOpen && (
        <AddVaccineSheet
          farmId={farm.id}
          nextOrderIndex={nextVaccineOrder}
          onClose={() => setAddVaccineOpen(false)}
          onSaved={showToast}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          farm={farm}
          userFlocks={userFlocks}
          expenses={expenses}
          mortalityLogs={mortalityLogs}
          vaccines={vaccines}
          eggLogs={eggLogs}
          syncConflicts={activeConflicts}
          onClose={() => {
            setSettingsOpen(false);
            setOpenRulesInSettings(false);
          }}
          onSelectFlock={(farmId, flockName) => {
            handleSelectFarm(farmId);
            setSettingsOpen(false);
            setOpenRulesInSettings(false);
            setActiveTab('home');
            showToast(`Opened ${flockName}`);
          }}
          onSwitchFarm={handleSwitchFarm}
          onToast={showToast}
          initialShowRules={openRulesInSettings}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <KukuTrackShell />
      </ErrorBoundary>
    </MotionConfig>
  );
}
