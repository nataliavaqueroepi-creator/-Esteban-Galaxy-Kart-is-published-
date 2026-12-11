import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HudSnapshot, PowerUpType } from '../game/types';
import { SpaceHelmetPortrait } from './SpaceHelmetPortrait';

interface RaceHudProps {
  hud: HudSnapshot;
  avatarUrl: string;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
  onSteer: (dir: 'left' | 'right', active: boolean) => void;
  onUsePowerUp: () => void;
}

function getPowerUpInfo(type: PowerUpType | null): {
  label: string;
  bg: string;
  emojiLabel: string;
} {
  switch (type) {
    case 'mushroom':
      return {
        label: 'Champiñón Turbo',
        bg: 'from-rose-500 to-orange-500',
        emojiLabel: 'TURBO',
      };
    case 'star':
      return {
        label: 'Estrella Arcoíris',
        bg: 'from-yellow-400 via-pink-400 to-sky-400',
        emojiLabel: 'ESTRELLA',
      };
    case 'shell':
      return {
        label: 'Caparazón Estelar',
        bg: 'from-sky-400 to-blue-600',
        emojiLabel: 'DISPARAR',
      };
    default:
      return {
        label: 'Caja «?»',
        bg: 'from-slate-700 to-slate-800',
        emojiLabel: 'PODER',
      };
  }
}

const PowerUpGraphic: React.FC<{ type: PowerUpType | null; size?: number }> = ({
  type,
  size = 44,
}) => {
  if (type === 'mushroom') {
    return (
      <svg viewBox="0 0 64 64" style={{ width: size, height: size }} aria-hidden="true">
        <path d="M10 34 C10 14, 54 14, 54 34 Z" fill="#ef4444" stroke="#ffffff" strokeWidth="3" />
        <circle cx="24" cy="24" r="6" fill="#ffffff" />
        <circle cx="42" cy="23" r="5" fill="#ffffff" />
        <circle cx="32" cy="17" r="4" fill="#ffffff" />
        <rect x="21" y="34" width="22" height="20" rx="8" fill="#fde68a" stroke="#92400e" strokeWidth="2.5" />
        <circle cx="28" cy="42" r="2.5" fill="#0f172a" />
        <circle cx="36" cy="42" r="2.5" fill="#0f172a" />
      </svg>
    );
  }
  if (type === 'star') {
    return (
      <svg viewBox="0 0 64 64" style={{ width: size, height: size }} aria-hidden="true">
        <path
          d="M32 6 L39.5 22.5 L58 24.5 L44 37 L48 55 L32 45.5 L16 55 L20 37 L6 24.5 L24.5 22.5 Z"
          fill="#facc15"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="27" cy="31" rx="2.4" ry="5" fill="#0f172a" />
        <ellipse cx="37" cy="31" rx="2.4" ry="5" fill="#0f172a" />
      </svg>
    );
  }
  if (type === 'shell') {
    return (
      <svg viewBox="0 0 64 64" style={{ width: size, height: size }} aria-hidden="true">
        <circle cx="32" cy="32" r="23" fill="#0ea5e9" stroke="#ffffff" strokeWidth="3.5" />
        <path
          d="M32 16 L36.5 26.5 L48 27.5 L39 35 L42 46 L32 40 L22 46 L25 35 L16 27.5 L27.5 26.5 Z"
          fill="#facc15"
        />
      </svg>
    );
  }
  return (
    <span className="font-display font-bold text-2xl text-slate-400">?</span>
  );
};

export const RaceHud: React.FC<RaceHudProps> = ({
  hud,
  avatarUrl,
  muted,
  onToggleMute,
  onPause,
  onResume,
  onRestart,
  onExitToTitle,
  onSteer,
  onUsePowerUp,
}) => {
  const powerType = hud.rouletteDisplay;
  const powerInfo = getPowerUpInfo(powerType);
  const canFirePower = !hud.rouletteActive && hud.heldPowerUp !== null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* TOP SCOREBOARD BAR */}
      <div className="w-full px-3 sm:px-5 pt-2.5 sm:pt-3 pointer-events-auto">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-4 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-2xl px-3 sm:px-4 py-2 shadow-xl">
          {/* Left: Esteban Helmet + Position + Lap */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <SpaceHelmetPortrait
              src={avatarUrl}
              size={48}
              rainbowRing={hud.activeStarLeft > 0}
            />
            <div className="leading-tight">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display font-bold text-xl sm:text-2xl text-yellow-300 tabular-nums">
                  {hud.position}.º
                </span>
                <span className="font-display font-bold text-sm sm:text-base text-white">
                  Esteban
                </span>
              </div>
              <div className="text-xs text-sky-200 font-semibold tabular-nums">
                Vuelta {hud.lap}/{hud.totalLaps}
              </div>
            </div>
          </div>

          {/* Center: Race Progress Bar (hidden on tiny widths, shown sm+) */}
          <div className="hidden md:flex flex-col flex-1 max-w-sm gap-1">
            <div className="relative h-3.5 bg-slate-800 rounded-full border border-white/15 overflow-visible">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-yellow-300 to-pink-400 transition-all duration-100"
                style={{ width: `${Math.max(4, hud.progress * 100)}%` }}
              />
              {/* Esteban mini dot */}
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-yellow-300 border-2 border-slate-950 shadow-md"
                style={{ left: `${Math.min(98, Math.max(3, hud.progress * 100))}%` }}
              />
              <Flag className="w-4 h-4 text-white absolute -right-1 -top-4" />
            </div>

            {hud.bossStatus.active && (
              <div className="flex items-center gap-2 text-xs font-bold text-orange-300">
                <span>Bowser Jr.</span>
                <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-500 to-orange-400 transition-all"
                    style={{ width: `${(hud.bossStatus.hp / hud.bossStatus.maxHp) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right: Coins, Star Bits, Sound, Pause */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-3 text-sm sm:text-base font-bold tabular-nums">
              <div className="flex items-center gap-1 text-yellow-300" title="Monedas">
                <span className="inline-block w-4 h-4 rounded-full bg-yellow-400 border-2 border-amber-700" />
                <span>{hud.coins}</span>
              </div>
              <div className="flex items-center gap-1 text-pink-300" title="Trozos de Estrella">
                <Sparkles className="w-4 h-4 text-pink-400" />
                <span>{hud.starBits}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Activar sonido' : 'Silenciar'}
              className="w-10 h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer"
            >
              {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-yellow-300" />}
            </button>

            <button
              type="button"
              onClick={hud.screen === 'PAUSED' ? onResume : onPause}
              aria-label="Pausar"
              className="w-10 h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer"
            >
              {hud.screen === 'PAUSED' ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Boss Bar if Bowser Jr. active */}
        {hud.bossStatus.active && (
          <div className="md:hidden mt-2 max-w-xs mx-auto bg-slate-950/80 border border-orange-400/50 rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs font-bold text-orange-300">
            <span>Bowser Jr.</span>
            <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-orange-400 transition-all"
                style={{ width: `${(hud.bossStatus.hp / hud.bossStatus.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* UPPER FLOATING CHEER MESSAGE & ITEM SLOT */}
      <div className="relative flex-1 flex flex-col items-center justify-start pt-3 px-4">
        {/* Top-Right Held Power-Up Box (clickable too!) */}
        <div className="absolute top-3 right-3 sm:right-6 pointer-events-auto">
          <button
            type="button"
            onClick={onUsePowerUp}
            disabled={!canFirePower}
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center shadow-xl transition-transform cursor-pointer ${
              canFirePower
                ? `bg-gradient-to-br ${powerInfo.bg} border-white animate-pulse-scale`
                : 'bg-slate-950/70 border-white/20'
            }`}
            title={powerInfo.label}
          >
            <PowerUpGraphic type={powerType} size={42} />
          </button>
          {canFirePower && (
            <div className="text-center mt-1 font-display text-[11px] sm:text-xs font-bold text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              {powerInfo.label}
            </div>
          )}
        </div>

        {/* Active Cheer Message for Esteban */}
        {hud.cheerMessage && hud.screen === 'PLAYING' && (
          <div
            key={hud.cheerMessage}
            className="animate-pop-in bg-slate-950/75 border-2 border-yellow-300/80 px-5 py-2 rounded-2xl shadow-2xl max-w-[72%]"
          >
            <p className="font-display font-bold text-base sm:text-2xl text-yellow-300 text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              {hud.cheerMessage}
            </p>
          </div>
        )}

        {/* Countdown 3 - 2 - 1 */}
        {hud.screen === 'COUNTDOWN' && (
          <div className="my-auto flex flex-col items-center gap-2">
            <div
              key={hud.countdown}
              className="animate-pop-in font-display font-bold text-8xl sm:text-9xl text-yellow-300 drop-shadow-[0_8px_24px_rgba(0,0,0,0.8)]"
            >
              {hud.countdown > 0 ? hud.countdown : '¡YA!'}
            </div>
            <p className="font-display text-xl sm:text-2xl text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)]">
              ¡Listo, Esteban!
            </p>
          </div>
        )}
      </div>

      {/* LARGE KID-FRIENDLY TOUCH CONTROLS (Bottom Left & Bottom Right Corners) */}
      {hud.screen === 'PLAYING' && (
        <div className="w-full px-3 sm:px-6 pb-3 sm:pb-5 flex items-end justify-between pointer-events-none">
          {/* Left & Right Steering Buttons */}
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              aria-label="Girar a la izquierda"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onSteer('left', true);
              }}
              onPointerUp={() => onSteer('left', false)}
              onPointerCancel={() => onSteer('left', false)}
              onPointerLeave={() => onSteer('left', false)}
              className="w-[74px] h-[74px] sm:w-[86px] sm:h-[86px] rounded-2xl bg-slate-900/75 active:bg-sky-500 border-2 border-white/35 active:border-white flex items-center justify-center text-white shadow-xl active:scale-95 transition-transform touch-none cursor-pointer"
            >
              <ChevronLeft className="w-12 h-12 stroke-[3]" />
            </button>

            <button
              type="button"
              aria-label="Girar a la derecha"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onSteer('right', true);
              }}
              onPointerUp={() => onSteer('right', false)}
              onPointerCancel={() => onSteer('right', false)}
              onPointerLeave={() => onSteer('right', false)}
              className="w-[74px] h-[74px] sm:w-[86px] sm:h-[86px] rounded-2xl bg-slate-900/75 active:bg-sky-500 border-2 border-white/35 active:border-white flex items-center justify-center text-white shadow-xl active:scale-95 transition-transform touch-none cursor-pointer"
            >
              <ChevronRight className="w-12 h-12 stroke-[3]" />
            </button>
          </div>

          {/* Right Big Power-Up Button */}
          <div className="pointer-events-auto">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onUsePowerUp();
              }}
              disabled={!canFirePower}
              aria-label="Usar poder espacial"
              className={`min-w-[92px] h-[76px] sm:min-w-[116px] sm:h-[88px] px-4 rounded-2xl border-2 font-display font-bold flex flex-col items-center justify-center gap-0.5 shadow-xl transition-all touch-none cursor-pointer ${
                canFirePower
                  ? `bg-gradient-to-br ${powerInfo.bg} border-white text-white shadow-[0_6px_0_rgba(0,0,0,0.45)] active:translate-y-1 animate-pulse-scale`
                  : 'bg-slate-900/65 border-white/20 text-slate-400 opacity-75'
              }`}
            >
              <PowerUpGraphic type={powerType} size={36} />
              <span className="text-xs sm:text-sm tracking-wide">
                {canFirePower ? powerInfo.emojiLabel : 'PODER'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {hud.screen === 'PAUSED' && (
        <div className="fixed inset-0 z-30 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-sm bg-slate-900 border-2 border-white/20 rounded-2xl p-6 text-center shadow-2xl animate-pop-in">
            <h2 className="font-display font-bold text-3xl text-yellow-300 mb-2">
              Carrera en Pausa
            </h2>
            <p className="text-sm text-slate-300 mb-5">
              ¿Listo para seguir volando, Esteban?
            </p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onResume}
                className="w-full min-h-[52px] rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-display font-bold text-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                <span>Seguir jugando</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full min-h-[48px] rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Reiniciar circuito</span>
              </button>
              <button
                type="button"
                onClick={onExitToTitle}
                className="w-full min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Volver al inicio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
