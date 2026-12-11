import React, { useEffect, useRef } from 'react';
import { ArrowRight, Home, RotateCcw, Star, Trophy } from 'lucide-react';
import { CIRCUITS, getCircuitById } from '../game/circuits';
import { CircuitId, RaceSummary } from '../game/types';
import { SpaceHelmetPortrait } from './SpaceHelmetPortrait';

interface PodiumScreenProps {
  summary: RaceSummary;
  avatarUrl: string;
  onReplay: () => void;
  onNextCircuit: (nextId: CircuitId) => void;
  onGoTitle: () => void;
}

export const PodiumScreen: React.FC<PodiumScreenProps> = ({
  summary,
  avatarUrl,
  onReplay,
  onNextCircuit,
  onGoTitle,
}) => {
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const circuit = getCircuitById(summary.circuitId);
  const currentIdx = CIRCUITS.findIndex((c) => c.id === summary.circuitId);
  const nextCircuit = CIRCUITS[(currentIdx + 1) % CIRCUITS.length];

  // Animated rainbow confetti celebration!
  useEffect(() => {
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#facc15', '#38bdf8', '#f472b6', '#4ade80', '#fb923c', '#c084fc', '#ffffff'];
    const pieces = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height * 0.6,
      w: 7 + Math.random() * 7,
      h: 10 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 90,
      vy: 90 + Math.random() * 140,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of pieces) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.y > canvas.height + 24) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const headline =
    summary.position === 1
      ? '¡¡ESTEBAN ES EL CAMPEÓN GALÁCTICO!!'
      : summary.position === 2
      ? '¡¡GRAN PODIO DE PLATA, ESTEBAN!!'
      : '¡¡SÚPER CARRERA, ESTEBAN!!';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Confetti Canvas */}
      <canvas
        ref={confettiRef}
        className="fixed inset-0 pointer-events-none z-0"
      />

      {/* Celebration Card */}
      <div className="relative z-10 w-full max-w-2xl bg-slate-950/85 backdrop-blur-md border-2 border-yellow-300/60 rounded-3xl p-5 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.7)] animate-pop-in text-center">
        {/* Earned Stars */}
        <div className="flex items-center justify-center gap-2 mb-2">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`w-9 h-9 sm:w-11 sm:h-11 transition-transform ${
                n <= summary.starsEarned
                  ? 'text-yellow-300 fill-yellow-300 drop-shadow-[0_0_12px_rgba(250,204,21,0.85)]'
                  : 'text-slate-700'
              }`}
            />
          ))}
        </div>

        <h1 className="font-display font-bold text-2xl sm:text-4xl text-yellow-300 leading-tight">
          {headline}
        </h1>
        <p className="text-sm sm:text-base text-sky-200 mt-1">
          {circuit.name} · {summary.position}.º puesto
          {summary.bossDefeated ? ' · ¡Bowser Jr. derrotado!' : ''}
        </p>

        {/* 3-TIER GALACTIC PODIUM */}
        <div className="mt-8 mb-6 flex items-end justify-center gap-3 sm:gap-5 px-2">
          {/* 2nd Place (Left) */}
          <div className="flex flex-col items-center w-24 sm:w-32">
            <div className={`mb-2 flex flex-col items-center ${summary.position === 2 ? 'animate-float-slow' : ''}`}>
              {summary.position === 2 ? (
                <SpaceHelmetPortrait src={avatarUrl} size={78} rainbowRing />
              ) : (
                <div className="w-14 h-14 rounded-full bg-yellow-300/20 border-2 border-yellow-300 flex items-center justify-center">
                  <Star className="w-8 h-8 text-yellow-300 fill-yellow-300" />
                </div>
              )}
              <span className={`font-display font-bold mt-1 ${summary.position === 2 ? 'text-base text-yellow-300' : 'text-xs sm:text-sm text-white'}`}>
                {summary.position === 2 ? 'Esteban' : 'Destello'}
              </span>
            </div>
            <div className="w-full h-20 sm:h-24 rounded-t-xl bg-gradient-to-b from-slate-300 to-slate-500 border-t-4 border-white flex flex-col items-center justify-center text-slate-950 font-display font-bold text-2xl shadow-lg">
              2.º
            </div>
          </div>

          {/* 1st Place (Center Champion!) */}
          <div className="flex flex-col items-center w-32 sm:w-40">
            <div className={`mb-3 flex flex-col items-center ${summary.position === 1 || summary.position === 4 ? 'animate-float-slow' : ''}`}>
              {summary.position === 1 || summary.position === 4 ? (
                <SpaceHelmetPortrait
                  src={avatarUrl}
                  size={96}
                  showCrown={summary.position === 1}
                  rainbowRing
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-emerald-500/25 border-2 border-emerald-400 flex items-center justify-center">
                  <div className="w-9 h-9 rounded-full bg-emerald-400 border-2 border-white" />
                </div>
              )}
              <span className="font-display font-bold text-base sm:text-lg text-yellow-300 mt-1.5">
                {summary.position === 1 ? 'Esteban' : summary.position === 4 ? '¡Esteban!' : 'Yoshi Cósmico'}
              </span>
            </div>
            <div className="w-full h-28 sm:h-32 rounded-t-2xl bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-600 border-t-4 border-yellow-100 flex flex-col items-center justify-center text-slate-950 font-display font-bold text-3xl shadow-[0_0_25px_rgba(250,204,21,0.45)]">
              <Trophy className="w-7 h-7 mb-0.5 text-amber-950" />
              <span>1.º</span>
            </div>
          </div>

          {/* 3rd Place (Right) */}
          <div className="flex flex-col items-center w-24 sm:w-32">
            <div className={`mb-2 flex flex-col items-center ${summary.position === 3 ? 'animate-float-slow' : ''}`}>
              {summary.position === 3 ? (
                <SpaceHelmetPortrait src={avatarUrl} size={74} rainbowRing />
              ) : (
                <div className="w-14 h-14 rounded-full bg-rose-500/20 border-2 border-rose-400 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                    <div className="w-4 h-4 rounded-full bg-red-500" />
                  </div>
                </div>
              )}
              <span className={`font-display font-bold mt-1 ${summary.position === 3 ? 'text-base text-yellow-300' : 'text-xs sm:text-sm text-white'}`}>
                {summary.position === 3 ? 'Esteban' : 'Toad Espacial'}
              </span>
            </div>
            <div className="w-full h-16 sm:h-20 rounded-t-xl bg-gradient-to-b from-amber-600 to-amber-800 border-t-4 border-amber-400 flex flex-col items-center justify-center text-white font-display font-bold text-2xl shadow-lg">
              3.º
            </div>
          </div>
        </div>

        {/* Clean Unboxed Stats Strip */}
        <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-2xl bg-slate-900/80 border border-white/10 mb-5 tabular-nums">
          <div>
            <div className="text-xs text-slate-400">Monedas</div>
            <div className="font-display font-bold text-xl sm:text-2xl text-yellow-300">
              {summary.coins}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Trozos de Estrella</div>
            <div className="font-display font-bold text-xl sm:text-2xl text-pink-300">
              {summary.starBits}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Villanos vencidos</div>
            <div className="font-display font-bold text-xl sm:text-2xl text-sky-300">
              {summary.villainsZapped}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[54px] px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Jugar otra vez</span>
          </button>

          <button
            type="button"
            onClick={() => onNextCircuit(nextCircuit.id)}
            className="min-h-[54px] px-4 py-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-400 hover:from-yellow-300 hover:to-amber-300 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_4px_0_#b45309] cursor-pointer whitespace-nowrap"
          >
            <span>{nextCircuit.name}</span>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onGoTitle}
            className="min-h-[54px] px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-white font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-5 h-5" />
            <span>Inicio</span>
          </button>
        </div>
      </div>
    </div>
  );
};
