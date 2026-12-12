import React from 'react';

export const HenLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="logoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#277249" />
        <stop offset="100%" stopColor="#16462B" />
      </linearGradient>
      <linearGradient id="logoHead" x1="20" y1="18" x2="46" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFDF8" />
        <stop offset="100%" stopColor="#E3D9C5" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="16" fill="url(#logoBg)" />
    <circle cx="32" cy="34" r="22" fill="#FDE68A" fillOpacity="0.14" />
    {/* Beak */}
    <path d="M23 27.5L13.5 31L23.5 33Z" fill="#FBBF24" />
    <path d="M23.5 31L15.5 31.5L23.5 33Z" fill="#D97706" />
    {/* Scalloped Red Comb */}
    <path
      d="M24.5 23C22.2 18.5 25.2 13.5 29.5 15.5C30.5 11 35.5 9.8 37.8 14C40.2 11 44.8 13.2 43.8 18C46.8 18.5 47.2 22.8 43.5 24.8C39.2 26.2 28.2 26 24.5 23Z"
      fill="#DC2626"
    />
    {/* Feathered Head & Scalloped Neck Ruffle */}
    <path
      d="M22.8 29C22.8 22.2 28.2 18.2 34.2 18.2C40.8 18.2 45.5 23 45.5 30.2C45.5 36 47 42.5 49 47.8L44.5 51.2L41 48.2L37.2 52L33.5 48.5L29.5 52L26 48.2L22 50.8C23 44.8 22.8 36 22.8 29Z"
      fill="url(#logoHead)"
    />
    {/* Subtle speckles */}
    <circle cx="30" cy="39.5" r="0.9" fill="#C9BC9F" />
    <circle cx="34" cy="42.5" r="1" fill="#C9BC9F" />
    <circle cx="38" cy="39" r="0.9" fill="#C9BC9F" />
    <circle cx="40.5" cy="43" r="1" fill="#C9BC9F" />
    {/* Wattle */}
    <path
      d="M24 33C21.5 34.5 21 38.8 23.8 40.2C26.2 41.5 28 38.8 27.2 35.5C26.8 34 25.5 33 24 33Z"
      fill="#DC2626"
    />
    {/* Cheek & Eye */}
    <ellipse cx="29.8" cy="27.8" rx="3.5" ry="2.8" fill="#E6DEC9" />
    <circle cx="28.5" cy="27.5" r="1.8" fill="#0A140C" />
    <circle cx="27.9" cy="26.9" r="0.65" fill="#FFFFFF" />
  </svg>
);

export const ChickIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="chickPlume" x1="10" y1="8" x2="28" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFDF8" />
        <stop offset="100%" stopColor="#DFD4BE" />
      </linearGradient>
    </defs>
    {/* Beak */}
    <path d="M11 16.5L5 19L11.2 20.5Z" fill="#F59E0B" />
    <path d="M11.2 19L6.5 19.4L11.2 20.5Z" fill="#B45309" />
    {/* Scalloped Red Comb */}
    <path
      d="M12.5 13C11 9.8 13.5 6.5 16.5 8C17.2 5 20.8 4.2 22.5 7C24.2 5 27.5 6.5 26.8 9.8C29 10.2 29.2 13.2 26.5 14.5C23.5 15.5 15 15.2 12.5 13Z"
      fill="#DC2626"
    />
    {/* Head & Feathered Ruffle */}
    <path
      d="M11 17.5C11 12.5 15 9.8 19.5 9.8C24.2 9.8 27.8 13.2 27.8 18.5C27.8 22.8 28.8 27.2 30.2 30.8L27 33L24.5 31L21.8 33.5L19 31.2L16.2 33.5L13.6 31L10.6 32.8C11.2 28.5 11 22.2 11 17.5Z"
      fill="url(#chickPlume)"
      stroke="#C9BC9F"
      strokeWidth="0.7"
    />
    {/* Cheek & speckles */}
    <ellipse cx="16.5" cy="17" rx="2.8" ry="2.2" fill="#E5DCC8" />
    <circle cx="15.5" cy="16.8" r="1.4" fill="#0A140C" />
    <circle cx="15" cy="16.3" r="0.5" fill="#FFFFFF" />
    <circle cx="18" cy="24.5" r="0.75" fill="#C4B699" />
    <circle cx="21" cy="26.5" r="0.85" fill="#C4B699" />
    <circle cx="23.8" cy="24" r="0.75" fill="#C4B699" />
    {/* Wattle */}
    <path
      d="M12 20.2C10.2 21.4 9.8 24.4 11.8 25.4C13.6 26.2 15 24.4 14.4 22C14.1 21 13 20.2 12 20.2Z"
      fill="#DC2626"
    />
  </svg>
);

export const FeedSackIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="sackBody" x1="8" y1="9" x2="28" y2="33" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F3E5C8" />
        <stop offset="100%" stopColor="#D1B788" />
      </linearGradient>
    </defs>
    {/* Top gathered ruffle */}
    <path
      d="M12 9L10.2 4.5C13 5.8 15.2 5.6 18 4.2C20.8 5.6 23 5.8 25.8 4.5L24 9H12Z"
      fill="#D9A05B"
    />
    {/* Plump sack body */}
    <path
      d="M11.5 9.8H24.5C28 13.8 29.8 19.2 29.2 25.5C28.8 29.8 25.6 32.5 18 32.5C10.4 32.5 7.2 29.8 6.8 25.5C6.2 19.2 8 13.8 11.5 9.8Z"
      fill="url(#sackBody)"
      stroke="#B2915B"
      strokeWidth="1"
    />
    {/* Rope tie */}
    <rect x="10.8" y="8" width="14.4" height="2.8" rx="1.4" fill="#92400E" />
    {/* Golden wheat/grain badge on sack */}
    <circle cx="18" cy="21.5" r="6.2" fill="#14532D" />
    <path d="M18 17.5V25.5" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M18 20L15.5 18.2M18 22.5L15.5 20.8M18 20L20.5 18.2M18 22.5L20.5 20.8" stroke="#FBBF24" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const EggTrayIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="eggShell" x1="12" y1="6" x2="26" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF7EB" />
        <stop offset="65%" stopColor="#E8C69E" />
        <stop offset="100%" stopColor="#C99866" />
      </linearGradient>
    </defs>
    {/* Back shadow egg */}
    <ellipse cx="23.5" cy="18.5" rx="7.2" ry="9.5" transform="rotate(14 23.5 18.5)" fill="#D6B084" />
    {/* Main warm speckled egg */}
    <ellipse cx="16.5" cy="18" rx="8.8" ry="11.5" transform="rotate(-8 16.5 18)" fill="url(#eggShell)" stroke="#BA8A58" strokeWidth="0.9" />
    {/* Soft sheen highlight */}
    <ellipse cx="13.5" cy="13.5" rx="2.2" ry="4.2" transform="rotate(-12 13.5 13.5)" fill="#FFFFFF" opacity="0.65" />
    {/* Organic egg speckles */}
    <circle cx="19" cy="14" r="0.9" fill="#9E6E42" opacity="0.7" />
    <circle cx="21" cy="19" r="1.1" fill="#9E6E42" opacity="0.6" />
    <circle cx="15" cy="23" r="0.8" fill="#9E6E42" opacity="0.65" />
    <circle cx="18.5" cy="25" r="0.9" fill="#9E6E42" opacity="0.6" />
    <circle cx="12" cy="19.5" r="0.75" fill="#9E6E42" opacity="0.55" />
  </svg>
);

export const SyringeCalendarIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    {/* Illustrated Calendar */}
    <rect x="4" y="7" width="24" height="23" rx="5" fill="#FFFDF8" stroke="#CFC9B8" strokeWidth="1.2" />
    <path d="M4 12C4 9.2 6.2 7 9 7H23C25.8 7 28 9.2 28 12V14.5H4V12Z" fill="#D97706" />
    <rect x="9.5" y="4.2" width="2.6" height="5.5" rx="1.3" fill="#78716C" />
    <rect x="19.9" y="4.2" width="2.6" height="5.5" rx="1.3" fill="#78716C" />
    {/* Calendar grid dots */}
    <circle cx="10" cy="19.5" r="1.4" fill="#D6D3C9" />
    <circle cx="15.5" cy="19.5" r="1.4" fill="#D6D3C9" />
    <circle cx="10" cy="24.5" r="1.4" fill="#D6D3C9" />
    {/* Diagonal Vaccine Syringe overlapping bottom-right */}
    <path d="M27.5 14.5L32.5 9.5" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M23.5 14.5L28 19L20.5 26.5L16 22L23.5 14.5Z" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
    <path d="M18.5 19.5L23 24L20.5 26.5L16 22L18.5 19.5Z" fill="#14532D" />
    <path d="M16.5 25L13.5 28M12 26.5L15 29.5" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const VaccineCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path d="M21 7L25 3" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M17.5 6.5L21.5 10.5L12.5 19.5L8.5 15.5L17.5 6.5Z" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.1" />
    <path d="M11.5 12.5L15.5 16.5L12.5 19.5L8.5 15.5L11.5 12.5Z" fill="#14532D" />
    <path d="M8.5 18L5.5 21M4 19.5L7 22.5" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M22 17.5C22 17.5 24.5 20.5 24.5 22C24.5 23.4 23.4 24.5 22 24.5C20.6 24.5 19.5 23.4 19.5 22C19.5 20.5 22 17.5 22 17.5Z" fill="#D97706" />
  </svg>
);

export const MedicineCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <rect x="9.5" y="4" width="9" height="4" rx="1.2" fill="#D97706" />
    <rect x="7" y="8.5" width="14" height="15.5" rx="3.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.4" />
    <path d="M14 12.5V19.5M10.5 16H17.5" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const ExtraCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path d="M14 4V7" stroke="#2F4133" strokeWidth="2" strokeLinecap="round" />
    <path d="M7 14C7 9.8 10.1 7 14 7C17.9 7 21 9.8 21 14H7Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
    <circle cx="14" cy="15.5" r="2.8" fill="#FEF08A" />
    <path d="M9.5 19.5L8 22.5M14 20V23.5M18.5 19.5L20 22.5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const ChicksCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    {/* Fluffy yellow day-old chick */}
    <path d="M8.5 11.5L4.5 13L8.8 14.2Z" fill="#EA580C" />
    <ellipse cx="15.5" cy="18" rx="7.5" ry="6" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.1" />
    <circle cx="12.5" cy="11.5" r="5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.1" />
    <path d="M16 16.2C18.5 15.8 20.5 17.5 19.5 19.5C18.5 21 15.5 20.8 14 19.2" fill="#F59E0B" />
    <circle cx="10.8" cy="10.8" r="1.1" fill="#0A140C" />
    <circle cx="10.4" cy="10.4" r="0.38" fill="#FFFFFF" />
    <path d="M13 23.8V26M11.5 26H14.5M17.5 23.8V26M16 26H19" stroke="#EA580C" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const CostsWalletIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
    {/* Wallet / Cost ledger */}
    <rect x="4" y="8" width="26" height="21" rx="5" fill="#14532D" stroke="#0E3D20" strokeWidth="1.2" />
    <path d="M4 13.5H30" stroke="#FBBF24" strokeWidth="2" />
    <rect x="20" y="16" width="12" height="8" rx="3" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
    <circle cx="24" cy="20" r="1.6" fill="#14532D" />
    {/* Gold coin peeking at top */}
    <circle cx="13" cy="8.5" r="4.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.2" />
    <path d="M13 6.5V10.5M11.5 8.5H14.5" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);
