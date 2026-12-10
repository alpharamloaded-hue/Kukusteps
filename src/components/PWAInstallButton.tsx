import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'compact'
            ? 'min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#1F5E3B] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#17492D] transition-colors whitespace-nowrap shrink-0'
            : 'w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#1F5E3B] px-4 py-3 text-base font-semibold text-white hover:bg-[#17492D] transition-colors'
        }
      >
        <Download className="w-5 h-5 shrink-0" />
        <span>Install App on Phone</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          variant === 'compact'
            ? 'min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2 text-sm font-semibold text-[#1C231D] hover:bg-[#F2EFE6] transition-colors whitespace-nowrap shrink-0'
            : 'w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-3 text-base font-semibold text-[#1C231D] hover:bg-[#F2EFE6] transition-colors'
        }
      >
        <Download className="w-5 h-5 shrink-0" />
        <span>How to Install on Phone</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#E5E0D5] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-bold font-display text-[#1C231D]">
                Install KukuTrack on Phone
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:bg-[#F2EFE6]"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-base text-[#1C231D]">
                <p>
                  1. Tap the <Share className="inline w-4 h-4 mx-0.5" /> <strong>Share</strong> button
                  at the bottom of Safari.
                </p>
                <p>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </p>
                <p>3. Tap <strong>Add</strong> in the top corner.</p>
              </div>
            ) : (
              <div className="space-y-3 text-base text-[#1C231D]">
                <p>
                  1. Open this website in <strong>Google Chrome</strong> on your Android phone.
                </p>
                <p>
                  2. Tap the <strong>3 dots menu (⋮)</strong> in the top-right corner.
                </p>
                <p>
                  3. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
                <p className="text-sm text-[#5A635B]">
                  No Play Store needed — KukuTrack opens full-screen like a normal phone app.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[48px] rounded-xl bg-[#1F5E3B] text-white font-semibold hover:bg-[#17492D] transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
