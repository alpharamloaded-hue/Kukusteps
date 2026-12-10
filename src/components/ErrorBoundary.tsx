import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something went wrong while loading farm records.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyText =
        'Could not open your farm records right now. Please check your internet connection or farm access.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error && String(parsed.error).toLowerCase().includes('permission')) {
          friendlyText =
            'Permission denied for this farm. Make sure you entered the right Farm Name & Secret PIN, or ask the farm owner if the farm was locked.';
        }
      } catch {
        // Use generic friendly text
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF8F3] text-[#1C231D]">
          <div className="max-w-md w-full bg-white border border-[#E5E0D5] rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold font-display text-[#B91C1C]">
              Farm Connection Issue
            </h2>
            <p className="text-base text-[#5A635B]">{friendlyText}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-xl bg-[#1F5E3B] text-white font-semibold px-4 py-3 hover:bg-[#17492D] transition-colors"
            >
              Reload KukuTrack
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
