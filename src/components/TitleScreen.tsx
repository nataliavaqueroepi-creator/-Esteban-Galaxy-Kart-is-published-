import React, { useRef } from 'react';
import { Camera, Play, Sparkles, Star, Volume2, VolumeX, Zap } from 'lucide-react';
import { CIRCUITS } from '../game/circuits';
import { AvatarMode, CircuitId, SpeedMode } from '../game/types';
import { SpaceHelmetPortrait } from './SpaceHelmetPortrait';

interface TitleScreenProps {
  avatarUrl: string;
  avatarMode: AvatarMode;
  hasPhoto: boolean;
  onSelectAvatarMode: (mode: AvatarMode) => void;
  onUploadPhoto: (file: File) => void;
  selectedCircuit: CircuitId;
  onSelectCircuit: (id: CircuitId) => void;
  speedMode: SpeedMode;
  onSelectSpeedMode: (mode: SpeedMode) => void;
  bestStars: Record<CircuitId, number>;
  muted: boolean;
  onToggleMute: () => void;
  onStartRace: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  avatarUrl,
  avatarMode,
  hasPhoto,
  onSelectAvatarMode,
  onUploadPhoto,
  selectedCircuit,
  onSelectCircuit,
  speedMode,
  onSelectSpeedMode,
  bestStars,
  muted,
  onToggleMute,
  onStartRace,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadPhoto(file);
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 md:p-6 overflow-y-auto">
      {/* Top Bar: Clean Brand + Mute Button */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-sky-200/90 font-medium">
          <Star className="w-5 h-5 text-yellow-300 fill-yellow-300 shrink-0" />
          <span>Edición Especial para Esteban</span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/75 hover:bg-slate-800/90 border border-white/15 text-sm font-semibold text-white transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
        >
          {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-yellow-300" />}
          <span>{muted ? 'Silencio' : 'Sonido'}</span>
        </button>
      </div>

      {/* Main Content Container */}
      <div className="w-full max-w-5xl mx-auto my-auto py-3">
        {/* Hero Title */}
        <div className="text-center mb-4 sm:mb-6">
          <h1
            className="font-display font-bold tracking-tight text-4xl sm:text-5xl md:text-6xl text-transparent bg-clip-text drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
            style={{
              backgroundImage: 'linear-gradient(90deg, #fef08a 0%, #38bdf8 48%, #f472b6 100%)',
              textWrap: 'balance',
            }}
          >
            ¡Esteban Galaxy Kart!
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-sky-100/90">
            Elige tu foto espacial, selecciona un circuito galáctico y acelera hasta el podio.
          </p>
        </div>

        {/* Two-Column Arcade Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* LEFT: Esteban's Space Helmet & Photo Upload */}
          <section className="lg:col-span-5 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-2xl p-5 flex flex-col items-center justify-between gap-4 shadow-2xl">
            <div className="text-center">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-yellow-300">
                Piloto: Esteban
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                Tu cara aparece en el kart, el marcador y el podio
              </p>
            </div>

            <div className="py-3 animate-float-slow">
              <SpaceHelmetPortrait src={avatarUrl} size={136} rainbowRing />
            </div>

            {/* Big Visible Upload Photo Button */}
            <div className="w-full flex flex-col gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[54px] px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 shadow-[0_6px_0_#0369a1] active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-6 h-6 shrink-0" />
                <span>Subir foto de Esteban</span>
              </button>

              {/* Toggle between Uploaded/Included Photo and Default Cute Space Avatar */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900/90 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => onSelectAvatarMode('photo')}
                  disabled={!hasPhoto}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    avatarMode === 'photo'
                      ? 'bg-yellow-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white disabled:opacity-40'
                  }`}
                >
                  Foto de Esteban
                </button>
                <button
                  type="button"
                  onClick={() => onSelectAvatarMode('default')}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    avatarMode === 'default'
                      ? 'bg-yellow-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Avatar Espacial
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT: Speed Mode + 3 Galactic Circuits + Start CTA */}
          <section className="lg:col-span-7 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-2xl">
            {/* Speed Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-lg font-bold text-white">Velocidad</h2>
                <span className="text-xs text-slate-300">Controles: Flechas / WASD / Táctil + Espacio</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectSpeedMode('easy')}
                  className={`min-h-[54px] px-4 py-2.5 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                    speedMode === 'easy'
                      ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(52,211,153,0.3)]'
                      : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <Sparkles className="w-6 h-6 text-emerald-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm sm:text-base leading-tight">
                      Fácil (6 años)
                    </div>
                    <div className="text-xs text-slate-300 truncate">Suave y divertido</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectSpeedMode('turbo')}
                  className={`min-h-[54px] px-4 py-2.5 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                    speedMode === 'turbo'
                      ? 'bg-amber-500/20 border-amber-400 text-white shadow-[0_0_16px_rgba(251,191,36,0.32)]'
                      : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <Zap className="w-6 h-6 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm sm:text-base leading-tight">
                      Súper Turbo
                    </div>
                    <div className="text-xs text-slate-300 truncate">¡Máxima velocidad!</div>
                  </div>
                </button>
              </div>
            </div>

            {/* 3 Cosmic Circuits */}
            <div>
              <h2 className="font-display text-lg font-bold text-white mb-2">
                Elige tu circuito espacial
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CIRCUITS.map((c) => {
                  const active = selectedCircuit === c.id;
                  const earned = bestStars[c.id] || 0;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectCircuit(c.id)}
                      className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-slate-800/95 border-yellow-300 shadow-[0_0_18px_rgba(250,204,21,0.35)] -translate-y-0.5'
                          : 'bg-slate-900/75 border-white/10 hover:border-white/30'
                      }`}
                    >
                      {/* Mini thematic preview strip */}
                      <div
                        className="h-10 w-full rounded-lg relative overflow-hidden"
                        style={{
                          background:
                            c.id === 'rainbow'
                              ? 'linear-gradient(90deg, #ef4444, #fb923c, #facc15, #4ade80, #38bdf8, #a855f7)'
                              : c.id === 'luma'
                              ? 'linear-gradient(135deg, #0f2c67 0%, #2563eb 55%, #facc15 100%)'
                              : 'linear-gradient(135deg, #27272a 0%, #991b1b 60%, #fb923c 100%)',
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      </div>

                      <div>
                        <div className="font-display font-bold text-sm sm:text-base text-white leading-snug">
                          {c.name}
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 line-clamp-2">
                          {c.subtitle}
                        </p>
                      </div>

                      {/* Earned trophy stars */}
                      <div className="flex items-center gap-1 pt-0.5" aria-label={`${earned} de 3 estrellas`}>
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              n <= earned
                                ? 'text-yellow-300 fill-yellow-300'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dominant Primary Play CTA */}
            <button
              type="button"
              onClick={onStartRace}
              className="w-full min-h-[62px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-400 hover:from-yellow-300 hover:to-orange-300 text-slate-950 font-display font-bold text-xl sm:text-2xl flex items-center justify-center gap-3 shadow-[0_7px_0_#b45309,0_12px_28px_rgba(245,158,11,0.45)] active:translate-y-1 transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-7 h-7 fill-slate-950 shrink-0" />
              <span>¡A CORRER, ESTEBAN!</span>
            </button>
          </section>
        </div>
      </div>

      {/* Subtle Bottom Tips Line */}
      <div className="w-full max-w-5xl mx-auto text-center text-xs sm:text-sm text-sky-200/80 pb-1">
        Recoge monedas y trozos de estrella · Salta en las Estrellas de Lanzamiento · Usa las cajas «?» para vencer a Bowser Jr.
      </div>
    </div>
  );
};
