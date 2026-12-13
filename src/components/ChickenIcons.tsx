import React, { useId } from 'react';

export const HenLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => {
  const uid = useId().replace(/:/g, '');
  const bodyId = `kuku-body-${uid}`;
  const combId = `kuku-comb-${uid}`;
  const beakId = `kuku-beak-${uid}`;
  const eggId = `kuku-egg-${uid}`;

  return (
    <svg viewBox="9 7 46 50" fill="none" className={className} aria-hidden="true">
      <defs>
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
        stroke="#0E3D20"
        strokeWidth="1.35"
        strokeLinejoin="round"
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

export const ChickToHenLoader: React.FC<{ className?: string }> = ({ className = 'w-28 h-28' }) => {
  const uid = useId().replace(/:/g, '');
  const chickBodyId = `loader-chick-body-${uid}`;
  const chickWingId = `loader-chick-wing-${uid}`;
  const henBodyId = `loader-hen-body-${uid}`;
  const henTailId = `loader-hen-tail-${uid}`;
  const henWingId = `loader-hen-wing-${uid}`;
  const combId = `loader-comb-${uid}`;
  const beakId = `loader-beak-${uid}`;

  return (
    <svg viewBox="0 0 80 76" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={chickBodyId} cx="46%" cy="34%" r="62%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="48%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#EAB308" />
        </radialGradient>
        <linearGradient id={chickWingId} x1="29" y1="45" x2="39" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient id={henBodyId} x1="46" y1="16" x2="30" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF5" />
          <stop offset="42%" stopColor="#FEF3C7" />
          <stop offset="78%" stopColor="#F4CE85" />
          <stop offset="100%" stopColor="#DDA85C" />
        </linearGradient>
        <linearGradient id={henTailId} x1="23" y1="24" x2="7" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6B872" />
          <stop offset="55%" stopColor="#C48945" />
          <stop offset="100%" stopColor="#9A6228" />
        </linearGradient>
        <linearGradient id={henWingId} x1="36" y1="32" x2="25" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="58%" stopColor="#F5D391" />
          <stop offset="100%" stopColor="#CF9650" />
        </linearGradient>
        <linearGradient id={combId} x1="48" y1="9" x2="54" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="45%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id={beakId} x1="57" y1="19" x2="66" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Natural Ground Shadow */}
      <ellipse
        cx="40"
        cy="67.5"
        rx="18"
        ry="2.8"
        fill="#14532D"
        fillOpacity="0.16"
        className="kuku-loader-shadow"
      />

      {/* Stage 1: Cute Fluffy Golden Chick */}
      <g className="kuku-loader-chick">
        {/* Far Leg */}
        <path
          d="M36.5 57.5V64M36.5 64L34 65.8M36.5 64L38.8 66"
          stroke="#B45309"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Near Leg */}
        <path
          d="M41.5 57.8V64.5M41.5 64.5L39 66.2M41.5 64.5L44.5 66.2M41.5 64.5L40.2 66.5"
          stroke="#D97706"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Chick Body & Fluffy Tail Tuft */}
        <path
          d="M27.5 48C25.5 46.2 25.5 44 27 42.5C28 38.5 31.8 35.8 36 35.8C36.6 31.4 39.8 28.2 44.2 28.2C48.8 28.2 52 31.6 52 36.2C52 37.8 51.5 39.4 50.6 40.7C51.6 43 51.8 46.2 50.6 49.4C49 53.8 45.2 57.8 39.2 58.2C32.8 58.5 28 54.4 27.5 48Z"
          fill={`url(#${chickBodyId})`}
          stroke="#92400E"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />

        {/* Soft Crown Down Tuft */}
        <path
          d="M41.5 28.5C40.8 26.2 42 24.8 43.2 25.8C44 24.4 45.5 25.2 45 28"
          stroke="#92400E"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Little Curved Chick Beak */}
        <path
          d="M51.4 34.4C53.8 34.6 55.8 35.4 56.8 36.6C55.4 37.6 53.2 38 51 37.8Z"
          fill="#EA580C"
          stroke="#9A3412"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />

        {/* Soft Chick Wing Bud */}
        <path
          d="M31.5 46.2C34 43.4 39.5 43.5 42.4 46.8C40.8 50.5 35.8 51.8 32 49.5C31 48.8 30.8 47.2 31.5 46.2Z"
          fill={`url(#${chickWingId})`}
          stroke="#A16207"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Bright Chick Eye with Catchlight */}
        <circle cx="47.8" cy="34.2" r="1.75" fill="#1C1917" />
        <circle cx="48.35" cy="33.65" r="0.55" fill="#FFFFFF" />
      </g>

      {/* Stage 2 -> 3: Realistic Cream-Gold Layer Hen */}
      <g className="kuku-loader-hen">
        {/* Far Leg & Claws (subtle depth) */}
        <path
          d="M36.8 52.5L35.2 58.5L35.8 64.8M35.8 64.8L39.6 66.2M35.8 64.8L37.2 66.8M35.8 64.8L33 65.2"
          stroke="#B45309"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Layered Warm-Honey Tail Feathers */}
        <g>
          <path
            d="M21.5 34.5C15.5 29.5 11.2 22.5 8.5 16.5C13.5 17.8 18.8 22.2 23.2 29.2Z"
            fill={`url(#${henTailId})`}
            stroke="#784920"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d="M21 36.8C13.8 33 8.8 27.5 5.8 22.2C11.2 23 16.8 26.8 22.2 33Z"
            fill={`url(#${henTailId})`}
            stroke="#784920"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d="M21.5 39C14.2 37.5 9.2 34.2 6 30.2C11.5 30 16.5 32.5 22 36.5Z"
            fill={`url(#${henTailId})`}
            stroke="#784920"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d="M22.5 41.5C16.2 41.8 11.8 40.5 8.8 38C13.4 37.2 17.8 38.2 22.5 40.2Z"
            fill="#B57436"
            stroke="#784920"
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
        </g>

        {/* Near Leg, Feathered Drumstick Cuff & Scaly Toes */}
        <path
          d="M42.8 53.5L41.8 59.5L42.6 65.2M42.6 65.2L47.2 66.5M42.6 65.2L44.4 67.2M42.6 65.2L39.6 65.6"
          stroke="#D97706"
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Sprouting Comb & Wattle */}
        <g className="kuku-loader-comb">
          {/* Serrated 4-Point Comb */}
          <path
            d="M44.5 18.8C43.2 16.2 43.8 12.6 46 12C47.4 11.6 48.4 13.4 48.8 14.8C49 11.6 50.6 9.8 52.4 10.6C53.8 11.2 53.9 13.5 53.7 14.8C54.6 12.2 56.4 11.2 57.6 12.6C58.8 14 58.2 16.6 56.8 18.4C56.2 19.2 55 19.5 53.6 19.3C50.6 19 47.2 18.8 44.5 18.8Z"
            fill={`url(#${combId})`}
            stroke="#7F1D1D"
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
          {/* Double-Curved Red Wattle */}
          <path
            d="M54.8 24.5C57.5 25.2 59.2 27.6 58.2 29.9C57.4 31.8 54.8 31.8 53.6 30.2C52.8 29 53.1 26.8 54.8 24.5Z"
            fill={`url(#${combId})`}
            stroke="#7F1D1D"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
        </g>

        {/* Realistic Curved Upper & Lower Beak */}
        <path
          d="M57.6 20.6C61.2 20.4 64.6 21.8 66.2 23.8C63.6 24.2 60.4 24.2 57.4 23.5Z"
          fill={`url(#${beakId})`}
          stroke="#92400E"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M57.4 23.5C60 23.8 62.6 23.9 64.2 24.2C62.2 25.4 59.4 25.6 57.2 24.9Z"
          fill="#D97706"
          stroke="#92400E"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />

        {/* Full Anatomical Hen Body, Arched Neck & Plump Breast */}
        <path
          d="M45.8 18.2C47.5 15.8 50.8 15 53.8 16.2C56.4 17.2 57.9 19.6 57.8 22.6C57.7 24.8 56.2 26.8 54.5 28.4C53.2 30.8 53.6 34.4 54.6 38.2C55.8 43.2 54.2 49.4 49.4 52.8C45.6 55.5 39.2 56.4 33.4 55.2C27.2 54 22.8 49.2 20.6 43.4C19.6 40.6 20.4 37 22.2 34.5C25.6 34 31.8 33.6 37.8 30.8C41.8 29 43.6 25.2 44.4 21.4C44.7 20.1 45.1 19.1 45.8 18.2Z"
          fill={`url(#${henBodyId})`}
          stroke="#855224"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Soft Neck Hackle & Breast Feather Contour Lines */}
        <path
          d="M46.5 25.5C48.4 27 50.6 27.6 52.8 27.2M44.5 29.8C47.2 31.5 50.5 32 53.2 31.2"
          stroke="#D97706"
          strokeOpacity="0.32"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M47 41.5C48.5 45.5 46.8 49.8 43.2 52.2"
          stroke="#9A6228"
          strokeOpacity="0.3"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Layered Tucked Wing with Coverts & Flight Feathers */}
        <g>
          <path
            d="M23.5 37.8C27.5 33.4 35.8 32.8 42.8 36.2C45.4 37.5 46.8 40.8 45 43.8C42.2 48.2 34.2 49.8 27.4 47.4C24.2 46.2 22.4 43.2 22.6 40.2C22.7 39.2 23 38.4 23.5 37.8Z"
            fill={`url(#${henWingId})`}
            stroke="#855224"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          {/* Feather Scallop & Primary Quill Lines */}
          <path
            d="M24.2 41.4C29.4 40.2 35.8 40.4 41.2 42.2M25.6 44.4C30.4 43.8 35.6 44 39.8 45.2"
            stroke="#855224"
            strokeOpacity="0.52"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M29.8 36C33.4 35.5 37.8 36.4 41.4 38.4"
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>

        {/* Cream Ear Patch */}
        <ellipse cx="50.4" cy="23.4" rx="1.6" ry="2.1" fill="#FFFBEB" fillOpacity="0.85" />

        {/* Lifelike Eye with Pale Orbital Ring & Crisp Catchlight */}
        <circle cx="53.6" cy="20.2" r="2.35" fill="#F59E0B" fillOpacity="0.4" />
        <circle cx="53.6" cy="20.2" r="1.65" fill="#1C1917" />
        <circle cx="54.15" cy="19.65" r="0.58" fill="#FFFFFF" />
      </g>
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
