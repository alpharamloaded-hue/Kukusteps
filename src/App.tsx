import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query } from 'firebase/firestore';
import { Settings } from 'lucide-react';
import {
  AppTab,
  EggLogDoc,
  ExpenseCategory,
  ExpenseDoc,
  FarmDoc,
  MortalityLogDoc,
  VaccineDoc,
} from './types';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthFarmGate } from './components/AuthFarmGate';
import {
  ChickIcon,
  EggTrayIcon,
  FeedSackIcon,
  HenLogoIcon,
  SyringeCalendarIcon,
} from './components/ChickenIcons';
import { HomeTab } from './components/HomeTab';
import { FeedTab } from './components/FeedTab';
import { EggsTab } from './components/EggsTab';
import { CalendarTab } from './components/CalendarTab';
import {
  AddVaccineSheet,
  CompleteVaccineSheet,
  EggSheet,
  ExpenseSheet,
  MortalitySheet,
} from './components/ActionSheets';
import { SettingsModal } from './components/SettingsModal';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_FARM_KEY = 'kukutrack_active_farm_id';

function KukuTrackShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeFarmId, setActiveFarmId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_FARM_KEY);
    } catch {
      return null;
    }
  });

  const [farm, setFarm] = useState<FarmDoc | null>(null);
  const [expenses, setExpenses] = useState<ExpenseDoc[]>([]);
  const [mortalityLogs, setMortalityLogs] = useState<MortalityLogDoc[]>([]);
  const [vaccines, setVaccines] = useState<VaccineDoc[]>([]);
  const [eggLogs, setEggLogs] = useState<EggLogDoc[]>([]);
  const [loadingFarm, setLoadingFarm] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal / Bottom Sheet States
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

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setFarm(null);
      }
    });
    return unsub;
  }, []);

  const handleSelectFarm = (farmId: string) => {
    try {
      localStorage.setItem(STORAGE_FARM_KEY, farmId);
    } catch {
      // ignore storage errors
    }
    setActiveFarmId(farmId);
  };

  const handleSwitchFarm = () => {
    try {
      localStorage.removeItem(STORAGE_FARM_KEY);
    } catch {
      // ignore
    }
    setActiveFarmId(null);
    setFarm(null);
    setSettingsOpen(false);
  };

  // Real-time Firestore Listeners (gated on authReady + verified user + activeFarmId)
  useEffect(() => {
    if (!authReady || !user || !activeFarmId) return;
    setLoadingFarm(true);

    const farmRef = doc(db, 'farms', activeFarmId);
    const unsubFarm = onSnapshot(
      farmRef,
      (snap) => {
        if (!snap.exists()) {
          setFarm(null);
          setLoadingFarm(false);
          return;
        }
        const d = snap.data();
        setFarm({
          id: snap.id,
          name: String(d.name || 'My Farm'),
          arrivalDate: String(d.arrivalDate || '2026-11-04'),
          initialChicks: Number(d.initialChicks || 300),
          currentLiveChicks: Number(d.currentLiveChicks ?? 285),
          breed: 'commercial_layers',
          trayPriceKes: Number(d.trayPriceKes ?? 380),
          ownerUid: String(d.ownerUid || ''),
          memberUids: Array.isArray(d.memberUids) ? d.memberUids : [],
          inviteLocked: Boolean(d.inviteLocked),
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        });
        setLoadingFarm(false);
      },
      (err) => {
        setLoadingFarm(false);
        const msg = err.message?.toLowerCase() || '';
        if (msg.includes('permission')) {
          handleSwitchFarm();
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
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/expenses`)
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
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/mortalityLogs`)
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
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/vaccines`)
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
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `farms/${activeFarmId}/eggLogs`)
    );

    return () => {
      unsubFarm();
      unsubExp();
      unsubMort();
      unsubVax();
      unsubEgg();
    };
  }, [authReady, user, activeFarmId]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F3]">
        <div className="flex flex-col items-center gap-3">
          <HenLogoIcon className="w-14 h-14" />
          <p className="text-base font-semibold text-[#5A635B]">Opening KukuTrack...</p>
        </div>
      </div>
    );
  }

  if (!user || !activeFarmId || (!farm && !loadingFarm)) {
    return (
      <>
        <OfflineIndicator />
        <AuthFarmGate user={user} onFarmConnected={handleSelectFarm} />
      </>
    );
  }

  if (loadingFarm && !farm) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F3]">
        <div className="flex flex-col items-center gap-3">
          <HenLogoIcon className="w-14 h-14" />
          <p className="text-base font-semibold text-[#5A635B]">Loading farm records...</p>
        </div>
      </div>
    );
  }

  if (!farm) return null;

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <ChickIcon className="w-7 h-7" /> },
    { id: 'feed', label: 'Feed', icon: <FeedSackIcon className="w-7 h-7" /> },
    { id: 'eggs', label: 'Eggs', icon: <EggTrayIcon className="w-7 h-7" /> },
    { id: 'calendar', label: 'Calendar', icon: <SyringeCalendarIcon className="w-7 h-7" /> },
  ];

  const nextVaccineOrder =
    vaccines.reduce((max, v) => Math.max(max, v.orderIndex), 0) + 1;

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1C231D] flex flex-col">
      <OfflineIndicator />

      {/* Top Navigation Bar (3-zone contract on desktop, compact 54px bar on mobile) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E5E0D5]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 text-lg font-bold font-display text-[#1C231D] whitespace-nowrap shrink-0"
          >
            <HenLogoIcon className="w-9 h-9 shrink-0" />
            <span>KukuTrack</span>
          </button>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] px-2 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  activeTab === item.id
                    ? 'border-[#1F5E3B] text-[#1F5E3B]'
                    : 'border-transparent text-[#5A635B] hover:text-[#1C231D]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F2EFE6] hover:bg-[#E5E0D5] text-sm font-semibold text-[#1C231D] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Settings &amp; PDF</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-10">
        {activeTab === 'home' && (
          <HomeTab
            farm={farm}
            expenses={expenses}
            mortalityLogs={mortalityLogs}
            onOpenAddCost={(cat = 'feed') =>
              setExpenseSheet({ open: true, editing: null, defaultCategory: cat })
            }
            onOpenEditCost={(exp) =>
              setExpenseSheet({ open: true, editing: exp, defaultCategory: exp.category })
            }
            onOpenRecordLoss={() => setMortalityOpen(true)}
            onGoToFeed={() => setActiveTab('feed')}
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
      </main>

      {/* Mobile Bottom Thumb Navigation (<= 15% mobile height combined with header) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E0D5] pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-16">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 transition-all ${
                  active ? 'text-[#1F5E3B] font-bold' : 'text-[#5A635B] font-medium'
                }`}
              >
                <span className={active ? 'transition-transform scale-105' : 'grayscale opacity-65'}>
                  {item.icon}
                </span>
                <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#1C231D] text-white px-4 py-2.5 text-sm font-semibold shadow-lg whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}

      {/* Action Sheets */}
      {expenseSheet.open && (
        <ExpenseSheet
          farmId={farm.id}
          editing={expenseSheet.editing}
          defaultCategory={expenseSheet.defaultCategory}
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
          expenses={expenses}
          mortalityLogs={mortalityLogs}
          vaccines={vaccines}
          eggLogs={eggLogs}
          onClose={() => setSettingsOpen(false)}
          onSwitchFarm={handleSwitchFarm}
          onToast={showToast}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KukuTrackShell />
    </ErrorBoundary>
  );
}
