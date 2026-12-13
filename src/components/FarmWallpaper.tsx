import React, { useId } from 'react';

export const FarmWallpaper: React.FC = () => {
  const patternId = useId().replace(/:/g, '');

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={patternId}
            width="156"
            height="156"
            patternUnits="userSpaceOnUse"
          >
            {/* Walking chicken footprint pair (top-left) */}
            <g
              stroke="#14532D"
              strokeOpacity="0.22"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <g transform="translate(22 28) rotate(26)">
                <path d="M0 10V0M0 10L-6.5 2M0 10L6.5 2M0 10V14.5" />
              </g>
              <g transform="translate(42 15) rotate(32)">
                <path d="M0 10V0M0 10L-6.5 2M0 10L6.5 2M0 10V14.5" />
              </g>
            </g>

            {/* Minimal speckled egg (top-right) */}
            <g transform="translate(116 28) rotate(-14)">
              <path
                d="M0 -11C5.2 -11 9 -4.5 9 2C9 7.8 5.2 11.5 0 11.5C-5.2 11.5 -9 7.8 -9 2C-9 -4.5 -5.2 -11 0 -11Z"
                fill="#B45309"
                fillOpacity="0.06"
                stroke="#92400E"
                strokeOpacity="0.2"
                strokeWidth="1.65"
              />
              <circle cx="-2.5" cy="-2" r="1" fill="#92400E" fillOpacity="0.22" />
              <circle cx="2.5" cy="3.5" r="1.1" fill="#92400E" fillOpacity="0.22" />
            </g>

            {/* Minimalist hen silhouette (middle-left) */}
            <g
              transform="translate(16 74)"
              fill="#14532D"
              fillOpacity="0.06"
              stroke="#14532D"
              strokeOpacity="0.22"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 7C16 4 13 3 10.5 4C7.5 4.5 4.5 8 3.5 13C2.5 17 4.8 20 11 20C17 20 20 17 19 13C19 10 18 8 16 7Z" />
              <path d="M19 9L23.5 10.5L19 12.2" fill="none" />
              <path d="M10 4L9.5 1.2L12 2.6L13.5 0.8L14.6 3.4" fill="none" />
            </g>

            {/* Delicate wheat / feed sprig (center) */}
            <g
              transform="translate(76 68) rotate(-22)"
              stroke="#14532D"
              strokeOpacity="0.2"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M0 19V0M0 5L-4.5 1.8M0 10.5L-4.5 7.2M0 5L4.5 1.8M0 10.5L4.5 7.2" />
            </g>

            {/* Second footprint pair (middle-right) */}
            <g
              stroke="#92400E"
              strokeOpacity="0.2"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <g transform="translate(126 78) rotate(-32)">
                <path d="M0 9.5V0M0 9.5L-6 2M0 9.5L6 2M0 9.5V14" />
              </g>
              <g transform="translate(110 95) rotate(-28)">
                <path d="M0 9.5V0M0 9.5L-6 2M0 9.5L6 2M0 9.5V14" />
              </g>
            </g>

            {/* Minimal cracked eggshell (bottom-left) */}
            <g transform="translate(36 124) rotate(10)">
              <path
                d="M0 5L4 9L8 4.5L12 9L16 5C16.5 12 12.5 16.5 8 16.5C3.5 16.5 -0.5 12 0 5Z"
                fill="#14532D"
                fillOpacity="0.06"
                stroke="#14532D"
                strokeOpacity="0.2"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Minimal feather quill (bottom-center) */}
            <g
              transform="translate(92 126) rotate(24)"
              stroke="#14532D"
              strokeOpacity="0.2"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M0 17C-3.2 9.5 -2 2.5 4.2 -8C8.2 -2 8 7 2 13.5M0 17L0 21.5" />
            </g>

            {/* Small upright egg (bottom-right) */}
            <g transform="translate(138 134) rotate(12)">
              <path
                d="M0 -8.5C4 -8.5 7 -3.5 7 1.5C7 6 4 9 0 9C-4 9 -7 6 -7 1.5C-7 -3.5 -4 -8.5 0 -8.5Z"
                fill="#14532D"
                fillOpacity="0.05"
                stroke="#14532D"
                strokeOpacity="0.19"
                strokeWidth="1.6"
              />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
};
