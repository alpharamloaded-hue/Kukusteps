import React, { useId } from 'react';

export const HenLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `kuku-bg-${uid}`;
  const bodyId = `kuku-body-${uid}`;
  const combId = `kuku-comb-${uid}`;
  const beakId = `kuku-beak-${uid}`;
  const eggId = `kuku-egg-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bgId} x1="4.5" y1="3" x2="59.5" y2="61" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#196D3B" />
          <stop offset="100%" stopColor="#0B331B" />
        </linearGradient>
        <linearGradient id={bodyId} x1="17" y1="16.5" x2="45.5" y2="49.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E6EFE8" />
        </linearGradient>
        <linearGradient id={combId} x1="23" y1="10.5" x2="39" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="50%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id={beakId} x1="39.5" y1="21" x2="51.5" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={eggId} x1="27.2" y1="32" x2="37.2" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Deep Forest Squircle Badge with Clean Subtle Glass Rim */}
      <rect width="64" height="64" rx="15.5" fill={`url(#${bgId})`} />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14"
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="1.25"
      />

      {/* Soft Dawn Medallion */}
      <circle cx="32" cy="34" r="20" fill="#FBBF24" fillOpacity="0.12" />

      {/* Architectural 3-Plume Comb */}
      <path
        d="M24.5 20L22 14C24.75 13.75 26.75 14.75 28 16.75L28 10.75C30.88 10.75 33.12 12.88 33.88 15.75L36.12 11.62C38.75 12.62 39.62 15.62 38.12 19.5L36.12 21.5Z"
        fill={`url(#${combId})`}
      />

      {/* Clean Wattle Under Beak */}
      <path
        d="M40.5 26.5C43.5 27.25 44.75 30.75 42.75 32.75C41.25 34.25 39.25 33 39.5 30Z"
        fill={`url(#${combId})`}
      />

      {/* Sharp Geometric Beak */}
      <path d="M39.75 21.5L51 24.5L39.75 27.25Z" fill={`url(#${beakId})`} />
      <path d="M39.75 24.5L48.25 25L39.75 27.25Z" fill="#B45309" />

      {/* Sculpted Rooster/Hen Silhouette */}
      <path
        d="M40 20.75C38 17.5 34 16.5 30 17.25C24 18.25 19.75 24 17.5 32.25C16 37.75 15.25 42.75 16 46.5C23.25 50.5 36.75 50.5 44.25 46C45.25 40.75 44 34.5 40.5 30C39.75 27.25 40.75 23.5 40 20.75Z"
        fill={`url(#${bodyId})`}
      />

      {/* Smooth Curved Wing Contour Cut */}
      <path
        d="M16 43C20.5 35 28.25 31 37 32.25C30.25 33.25 24.5 36.75 22 44.5C19.25 44.5 17.25 44 16 43Z"
        fill="#0E3D20"
        fillOpacity="0.14"
      />
      <path
        d="M15.88 43C20.75 34.5 29 30.5 37.75 32"
        stroke="#0E3D20"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Golden Egg Emblem */}
      <path
        d="M32.25 34C35.12 34 37.38 37.5 37.38 41.38C37.38 44.75 35.12 47 32.25 47C29.38 47 27.12 44.75 27.12 41.38C27.12 37.5 29.38 34 32.25 34Z"
        fill={`url(#${eggId})`}
      />
      <path
        d="M30 37.62C29.38 38.88 29.12 40.25 29.25 41.62"
        stroke="#FFFBEB"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.78"
      />

      {/* Minimalist Eye Cutout */}
      <circle cx="35.25" cy="23" r="1.5" fill="#0B331B" />

      {/* Concentric Golden Track Arc */}
      <path
        d="M16 51C25 55.25 39 55.25 48 51"
        stroke="#FBBF24"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const ChickIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const uid = useId().replace(/:/g, '');
  const bodyId = `chick-body-${uid}`;

  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bodyId} x1="7" y1="8" x2="25" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E1ECE3" />
        </linearGradient>
      </defs>
      {/* Sleek Swept Comb */}
      <path
        d="M11.5 9.2L10.2 5.8C11.8 5.6 13 6.2 13.7 7.4L13.7 4C15.4 4 16.7 5.2 17.1 6.8L18.4 4.5C19.9 5.1 20.4 6.8 19.6 9L18.4 10.2Z"
        fill="#DC2626"
      />
      {/* Wattle */}
      <path
        d="M21 13C22.8 13.5 23.5 15.6 22.3 16.8C21.4 17.7 20.2 16.9 20.4 15.2Z"
        fill="#DC2626"
      />
      {/* Beak */}
      <path d="M20.6 10.1L27.2 11.9L20.6 13.6Z" fill="#F59E0B" />
      <path d="M20.6 11.9L25.5 12.2L20.6 13.6Z" fill="#B45309" />
      {/* Sculpted Layer Hen Profile */}
      <path
        d="M20.8 9.6C19.6 7.7 17.2 7.1 14.8 7.5C11.2 8.1 8.7 11.5 7.4 16.4C6.5 19.7 6.1 22.7 6.5 24.9C10.8 27.3 18.8 27.3 23.3 24.6C23.9 21.5 23.2 17.8 21.1 15.1C20.6 13.5 21.2 11.3 20.8 9.6Z"
        fill={`url(#${bodyId})`}
        stroke="#14532D"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      {/* Sleek Wing Curve */}
      <path
        d="M6.6 22.4C9.5 17.6 14.2 15.4 19.2 16.2"
        stroke="#14532D"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      {/* Crisp Eye */}
      <circle cx="17.9" cy="11" r="1.1" fill="#0F1A12" />
    </svg>
  );
};

export const FeedSackIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const uid = useId().replace(/:/g, '');
  const sackId = `sack-fill-${uid}`;

  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={sackId} x1="7" y1="8" x2="25" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#E4BD74" />
        </linearGradient>
      </defs>
      {/* Pleated Top Ears */}
      <path
        d="M10.8 8.2L9.2 4.2C11.8 5.2 13.8 5 16 3.8C18.2 5 20.2 5.2 22.8 4.2L21.2 8.2H10.8Z"
        fill="#D99B4E"
        stroke="#78350F"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Structured Feed Sack Body */}
      <path
        d="M10.2 9H21.8C24.8 12.4 26.4 17.2 25.8 22.6C25.4 26.4 22.6 28.8 16 28.8C9.4 28.8 6.6 26.4 6.2 22.6C5.6 17.2 7.2 12.4 10.2 9Z"
        fill={`url(#${sackId})`}
        stroke="#78350F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Cinched Tie Band */}
      <rect x="9.6" y="7.2" width="12.8" height="2.6" rx="1.3" fill="#92400E" />
      {/* Forest-Green Grain Crest */}
      <circle cx="16" cy="19.2" r="5.6" fill="#14532D" />
      <path d="M16 15.5V22.9" stroke="#FBBF24" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M16 18L13.7 16.3M16 20.4L13.7 18.7M16 18L18.3 16.3M16 20.4L18.3 18.7"
        stroke="#FBBF24"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const EggTrayIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const uid = useId().replace(/:/g, '');
  const eggId = `egg-grad-${uid}`;

  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={eggId} x1="9" y1="6" x2="20" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBF5" />
          <stop offset="55%" stopColor="#ECCAA0" />
          <stop offset="100%" stopColor="#C98F5B" />
        </linearGradient>
      </defs>
      {/* Back Egg */}
      <path
        d="M21 6.8C24.2 6.8 26.5 11.4 26.5 16.4C26.5 20.8 24.1 23.6 21 23.6C17.9 23.6 15.5 20.8 15.5 16.4C15.5 11.4 17.8 6.8 21 6.8Z"
        fill="#D6AC7C"
        stroke="#9A6638"
        strokeWidth="1.25"
      />
      {/* Front Primary Egg */}
      <path
        d="M13.5 5.2C17.4 5.2 20.4 10.8 20.4 16.8C20.4 21.8 17.4 25.2 13.5 25.2C9.6 25.2 6.6 21.8 6.6 16.8C6.6 10.8 9.6 5.2 13.5 5.2Z"
        fill={`url(#${eggId})`}
        stroke="#9A6638"
        strokeWidth="1.35"
      />
      {/* Clean Specular Sheen */}
      <path
        d="M10.4 10.2C9.6 11.8 9.2 13.8 9.4 15.8"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* Molded Tray Base */}
      <path
        d="M4.5 22.8C4.5 22.8 6 27.5 16 27.5C26 27.5 27.5 22.8 27.5 22.8"
        stroke="#14532D"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const SyringeCalendarIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Calendar Card */}
    <rect x="3.5" y="6" width="21.5" height="20.5" rx="4.2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
    <path d="M3.5 10.2C3.5 7.9 5.4 6 7.7 6H20.8C23.1 6 25 7.9 25 10.2V12.5H3.5V10.2Z" fill="#D97706" />
    <path d="M9 4V7.5M19.5 4V7.5" stroke="#475569" strokeWidth="1.9" strokeLinecap="round" />
    {/* Tidy Date Grid */}
    <rect x="7" y="15.5" width="3" height="2.8" rx="0.8" fill="#CBD5E1" />
    <rect x="12" y="15.5" width="3" height="2.8" rx="0.8" fill="#15803D" />
    <rect x="7" y="20.2" width="3" height="2.8" rx="0.8" fill="#CBD5E1" />
    {/* Precision Syringe Overlay */}
    <path d="M24.8 13L29 8.8" stroke="#64748B" strokeWidth="1.7" strokeLinecap="round" />
    <path
      d="M21 13.2L24.8 17L18.2 23.6L14.4 19.8L21 13.2Z"
      fill="#F1F5F9"
      stroke="#334155"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path d="M16.8 17.4L20.6 21.2L18.2 23.6L14.4 19.8L16.8 17.4Z" fill="#14532D" />
    <path d="M14.8 22.4L12.2 25M10.8 23.6L13.6 26.4" stroke="#334155" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const VaccineCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Needle */}
    <path d="M22.5 9.5L27.5 4.5" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
    {/* Syringe Barrel */}
    <path
      d="M18.2 8.2L23.8 13.8L13.6 24L8 18.4L18.2 8.2Z"
      fill="#F8FAFC"
      stroke="#334155"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    {/* Emerald Dose Fill */}
    <path d="M12.2 14.2L17.8 19.8L13.6 24L8 18.4L12.2 14.2Z" fill="#15803D" />
    {/* Graduation Marks */}
    <path d="M15.8 12.6L17.3 14.1M13.8 14.6L15.3 16.1" stroke="#64748B" strokeWidth="1.3" strokeLinecap="round" />
    {/* Plunger */}
    <path d="M9.5 22.5L6 26M4.2 24.2L7.8 27.8" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
    {/* Amber Dose Drop */}
    <path
      d="M24.2 19.2C24.2 19.2 27.2 22.6 27.2 24.4C27.2 26.1 25.9 27.4 24.2 27.4C22.5 27.4 21.2 26.1 21.2 24.4C21.2 22.6 24.2 19.2 24.2 19.2Z"
      fill="#F59E0B"
      stroke="#B45309"
      strokeWidth="1.2"
    />
  </svg>
);

export const MedicineCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Ribbed Cap */}
    <rect x="10.5" y="4" width="11" height="4.6" rx="1.6" fill="#D97706" stroke="#92400E" strokeWidth="1.2" />
    {/* Bottle Body */}
    <rect x="7.5" y="9.2" width="17" height="18.8" rx="4" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.5" />
    {/* Crisp Label Panel */}
    <rect x="10" y="13" width="12" height="11" rx="2" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
    {/* Veterinary Cross */}
    <path d="M16 15.2V21.8M12.7 18.5H19.3" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const ExtraCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Hanging Cord */}
    <path d="M16 3.5V7.5" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
    {/* Brooder Lamp Shade */}
    <path
      d="M7.5 16.5C7.5 11.4 11.3 8 16 8C20.7 8 24.5 11.4 24.5 16.5H7.5Z"
      fill="#F59E0B"
      stroke="#92400E"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Warm Bulb Core */}
    <path d="M12.5 16.5C12.5 18.5 14.1 20 16 20C17.9 20 19.5 18.5 19.5 16.5H12.5Z" fill="#FEF08A" stroke="#D97706" strokeWidth="1.2" />
    {/* Heat Rays */}
    <path d="M10.5 22.2L8.8 25.8M16 22.8V27M21.5 22.2L23.2 25.8" stroke="#D97706" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const ChicksCategoryIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const uid = useId().replace(/:/g, '');
  const chickGoldId = `dayold-${uid}`;

  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={chickGoldId} x1="8" y1="6" x2="25" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#FACC15" />
        </linearGradient>
      </defs>
      {/* Orange Beak */}
      <path d="M9 12.2L4.5 13.8L9.2 15.2Z" fill="#EA580C" />
      {/* Plump Chick Silhouette */}
      <path
        d="M13.5 6.8C16.8 6.8 19.2 9.2 19.2 12.4C19.2 13 19.1 13.6 18.9 14.1C22.8 14.8 25.5 17.5 25.5 20.8C25.5 24.4 21.8 26.8 16.8 26.8C11.8 26.8 8.4 24.2 8.4 20.4C8.4 18.6 9.3 17 10.6 15.9C9.1 14.9 8.2 13.5 8.2 11.8C8.2 9 10.6 6.8 13.5 6.8Z"
        fill={`url(#${chickGoldId})`}
        stroke="#CA8A04"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Wing Accent */}
      <path
        d="M17.2 18.4C19.8 18 21.8 19.6 21.2 21.8C20.5 23.5 17.5 23.6 15.6 22.1"
        fill="#F59E0B"
        fillOpacity="0.45"
        stroke="#CA8A04"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      {/* Eye */}
      <circle cx="12.2" cy="11.6" r="1.2" fill="#0F1A12" />
      <circle cx="11.8" cy="11.2" r="0.4" fill="#FFFFFF" />
      {/* Tidy Feet */}
      <path d="M14 26.8V29M12.4 29H15.6M19.5 26.8V29M17.9 29H21.1" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

export const CostsWalletIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Peeking Gold Coin */}
    <circle cx="12" cy="9" r="4.8" fill="#FBBF24" stroke="#92400E" strokeWidth="1.3" />
    <path d="M12 6.8V11.2M10.4 9H13.6" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
    {/* Wallet Body */}
    <rect x="4" y="8.8" width="23" height="18.2" rx="4.2" fill="#14532D" stroke="#0E3D20" strokeWidth="1.4" />
    {/* Top Stitch Accent */}
    <path d="M4.5 13.2H26.5" stroke="#FBBF24" strokeWidth="1.8" />
    {/* Clasp Flap */}
    <rect x="18" y="15.4" width="10.5" height="7.4" rx="2.8" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.25" />
    <circle cx="21.6" cy="19.1" r="1.45" fill="#14532D" />
  </svg>
);
