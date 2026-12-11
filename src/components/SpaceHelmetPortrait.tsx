import React from 'react';

interface SpaceHelmetPortraitProps {
  src: string;
  size?: number;
  showCrown?: boolean;
  rainbowRing?: boolean;
  alt?: string;
  className?: string;
}

/**
 * Displays Esteban's circular photo (or default space avatar) inside a glossy glass space helmet.
 */
export const SpaceHelmetPortrait: React.FC<SpaceHelmetPortraitProps> = ({
  src,
  size = 96,
  showCrown = false,
  rainbowRing = false,
  alt = 'Esteban con casco espacial',
  className = '',
}) => {
  const outerBorder = Math.max(3, Math.round(size * 0.055));
  const earW = Math.max(5, Math.round(size * 0.11));
  const earH = Math.max(14, Math.round(size * 0.28));

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Optional champion crown */}
      {showCrown && (
        <svg
          viewBox="0 0 64 40"
          className="absolute -top-[34%] left-1/2 -translate-x-1/2 drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)] z-20"
          style={{ width: size * 0.56, height: size * 0.35 }}
          aria-hidden="true"
        >
          <path
            d="M6 34 L4 12 L20 22 L32 4 L44 22 L60 12 L58 34 Z"
            fill="#facc15"
            stroke="#92400e"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="23" r="4" fill="#ef4444" />
          <circle cx="17" cy="25" r="3" fill="#38bdf8" />
          <circle cx="47" cy="25" r="3" fill="#38bdf8" />
        </svg>
      )}

      {/* Little cosmic star antenna (hidden when wearing crown) */}
      {!showCrown && (
        <div
          className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-10"
          style={{ top: -size * 0.22 }}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 24"
            style={{ width: Math.max(12, size * 0.22), height: Math.max(12, size * 0.22) }}
            className="drop-shadow-[0_0_6px_rgba(250,204,21,0.9)]"
          >
            <path
              d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z"
              fill="#facc15"
            />
          </svg>
          <div
            className="bg-slate-200 rounded-full -mt-1"
            style={{ width: Math.max(2, size * 0.045), height: Math.max(5, size * 0.12) }}
          />
        </div>
      )}

      {/* Left & Right helmet communicator ear-pods */}
      <div
        className="absolute bg-sky-400 border-2 border-slate-900 rounded-md z-0"
        style={{ left: -earW * 0.55, width: earW, height: earH }}
        aria-hidden="true"
      />
      <div
        className="absolute bg-sky-400 border-2 border-slate-900 rounded-md z-0"
        style={{ right: -earW * 0.55, width: earW, height: earH }}
        aria-hidden="true"
      />

      {/* Outer white/silver helmet shell + gold visor ring */}
      <div
        className={`relative w-full h-full rounded-full flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.45)] z-10 ${
          rainbowRing
            ? 'ring-4 ring-yellow-300 shadow-[0_0_24px_rgba(250,204,21,0.85)]'
            : ''
        }`}
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 55%, #64748b 100%)',
          padding: outerBorder,
          border: '2px solid #0f172a',
        }}
      >
        <div
          className="relative w-full h-full rounded-full overflow-hidden bg-blue-900"
          style={{ border: `${Math.max(2, Math.round(size * 0.032))}px solid #facc15` }}
        >
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          {/* Glossy curved helmet glass reflection */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.05) 36%, rgba(56,189,248,0.06) 76%, rgba(14,165,233,0.22) 100%)',
            }}
          />
          <div
            className="absolute pointer-events-none rounded-full bg-white/45"
            style={{
              top: '10%',
              left: '14%',
              width: '34%',
              height: '14%',
              transform: 'rotate(-28deg)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
