import { useCallback, useEffect, useRef, useState } from 'react';
import { PodiumScreen } from './components/PodiumScreen';
import { RaceHud } from './components/RaceHud';
import { TitleScreen } from './components/TitleScreen';
import {
  cropImageToCircleDataUrl,
  ESTEBAN_DEFAULT_PHOTO_URL,
  getDefaultSpaceAvatarDataUrl,
  loadImageAsync,
} from './game/avatar';
import { GalaxyKartEngine } from './game/engine';
import { soundEngine } from './game/sound';
import {
  AvatarMode,
  CircuitId,
  HudSnapshot,
  RaceSummary,
  SpeedMode,
} from './game/types';

const STORAGE_STARS_KEY = 'esteban_galaxy_kart_stars_v1';
const STORAGE_PHOTO_KEY = 'esteban_galaxy_kart_photo_v1';

const INITIAL_HUD: HudSnapshot = {
  screen: 'TITLE',
  circuitId: 'rainbow',
  speedMode: 'easy',
  countdown: 0,
  lap: 1,
  totalLaps: 3,
  progress: 0,
  position: 1,
  coins: 0,
  starBits: 0,
  villainsZapped: 0,
  speedKmh: 0,
  heldPowerUp: null,
  rouletteActive: false,
  rouletteDisplay: null,
  activeTurboLeft: 0,
  activeStarLeft: 0,
  isFlying: false,
  cheerMessage: null,
  bulletWarning: null,
  bossStatus: {
    active: false,
    hp: 2,
    maxHp: 2,
    defeated: false,
  },
};

function loadBestStars(): Record<CircuitId, number> {
  try {
    const raw = localStorage.getItem(STORAGE_STARS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        rainbow: Number(parsed.rainbow) || 0,
        luma: Number(parsed.luma) || 0,
        bowser: Number(parsed.bowser) || 0,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { rainbow: 0, luma: 0, bowser: 0 };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GalaxyKartEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedCircuit, setSelectedCircuit] = useState<CircuitId>('rainbow');
  const [speedMode, setSpeedMode] = useState<SpeedMode>('easy');
  const [muted, setMuted] = useState(false);
  const [summary, setSummary] = useState<RaceSummary | null>(null);
  const [bestStars, setBestStars] = useState<Record<CircuitId, number>>(loadBestStars);

  // Avatar state: default cute space avatar + Esteban's real photo cropped to circle
  const [defaultAvatarUrl] = useState<string>(() => getDefaultSpaceAvatarDataUrl());
  const [photoAvatarUrl, setPhotoAvatarUrl] = useState<string | null>(null);
  const [avatarMode, setAvatarMode] = useState<AvatarMode>('default');

  const activeAvatarUrl =
    avatarMode === 'photo' && photoAvatarUrl ? photoAvatarUrl : defaultAvatarUrl;

  // Load saved photo OR Esteban's included smiling photo on mount
  useEffect(() => {
    let cancelled = false;

    const initPhoto = async () => {
      try {
        const saved = localStorage.getItem(STORAGE_PHOTO_KEY);
        if (saved && saved.startsWith('data:image/')) {
          if (!cancelled) {
            setPhotoAvatarUrl(saved);
            setAvatarMode('photo');
          }
          return;
        }
      } catch {
        // Ignore storage error
      }

      // Load Esteban's attached portrait with face-centered circular crop
      try {
        const img = await loadImageAsync(ESTEBAN_DEFAULT_PHOTO_URL);
        if (cancelled) return;
        const cropped = cropImageToCircleDataUrl(img, {
          cx: 0.54,
          cy: 0.30,
          zoom: 1.55,
        });
        if (cropped && !cancelled) {
          setPhotoAvatarUrl(cropped);
          setAvatarMode('photo');
        }
      } catch {
        // Keep cute built-in space avatar seamlessly
      }
    };

    initPhoto();
    return () => {
      cancelled = true;
    };
  }, []);

  // Push active circular avatar HTMLImageElement into the 60fps Canvas engine
  useEffect(() => {
    let cancelled = false;
    loadImageAsync(activeAvatarUrl)
      .then((img) => {
        if (!cancelled) {
          engineRef.current?.setAvatarImage(img);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeAvatarUrl]);

  // Initialize Canvas Game Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GalaxyKartEngine(
      canvas,
      (snapshot) => {
        setHud(snapshot);
      },
      (raceSummary) => {
        setSummary(raceSummary);
        setBestStars((prev) => {
          const updated = {
            ...prev,
            [raceSummary.circuitId]: Math.max(
              prev[raceSummary.circuitId] || 0,
              raceSummary.starsEarned
            ),
          };
          try {
            localStorage.setItem(STORAGE_STARS_KEY, JSON.stringify(updated));
          } catch {
            // Ignore storage quota errors
          }
          return updated;
        });
      }
    );

    engineRef.current = engine;

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Sync preview background road when selecting circuits on title screen
  useEffect(() => {
    if (hud.screen === 'TITLE') {
      engineRef.current?.setPreviewCircuit(selectedCircuit);
    }
  }, [selectedCircuit, hud.screen]);

  // Keyboard controls: Arrows / WASD + Space (Power) + Escape/P (Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        engine.setControl('left', true);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        engine.setControl('right', true);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        engine.setControl('up', true);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engine.setControl('down', true);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (hud.screen === 'PLAYING') {
          e.preventDefault();
          engine.usePowerUp();
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (hud.screen === 'PLAYING') {
          engine.pause();
        } else if (hud.screen === 'PAUSED') {
          engine.resume();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        engine.setControl('left', false);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        engine.setControl('right', false);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        engine.setControl('up', false);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        engine.setControl('down', false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [hud.screen]);

  // Upload photo from computer or mobile -> automatic circular crop in space helmet
  const handleUploadPhoto = useCallback((file: File) => {
    soundEngine.unlock();
    soundEngine.playButtonClick();
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      try {
        const img = await loadImageAsync(reader.result);
        const cropped = cropImageToCircleDataUrl(img);
        if (cropped) {
          setPhotoAvatarUrl(cropped);
          setAvatarMode('photo');
          try {
            localStorage.setItem(STORAGE_PHOTO_KEY, cropped);
          } catch {
            // Ignore localStorage quota if huge
          }
        }
      } catch {
        // Ignore unreadable image
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nowMuted = soundEngine.toggleMute();
    setMuted(nowMuted);
    if (!nowMuted) {
      soundEngine.playButtonClick();
    }
  }, []);

  const handleStartRace = useCallback(
    (circuitOverride?: CircuitId) => {
      soundEngine.unlock();
      soundEngine.playButtonClick();
      const targetCircuit = circuitOverride ?? selectedCircuit;
      setSelectedCircuit(targetCircuit);
      setSummary(null);
      engineRef.current?.startRace(targetCircuit, speedMode);
    },
    [selectedCircuit, speedMode]
  );

  const handleSteer = useCallback((dir: 'left' | 'right', active: boolean) => {
    engineRef.current?.setControl(dir, active);
  }, []);

  const handleUsePowerUp = useCallback(() => {
    engineRef.current?.usePowerUp();
  }, []);

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#090d24]">
      {/* Full-Viewport 60fps Galaxy Kart Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full block z-0"
      />

      {/* Start Menu */}
      {hud.screen === 'TITLE' && (
        <TitleScreen
          avatarUrl={activeAvatarUrl}
          avatarMode={avatarMode}
          hasPhoto={Boolean(photoAvatarUrl)}
          onSelectAvatarMode={(mode) => {
            soundEngine.unlock();
            soundEngine.playButtonClick();
            setAvatarMode(mode);
          }}
          onUploadPhoto={handleUploadPhoto}
          selectedCircuit={selectedCircuit}
          onSelectCircuit={(id) => {
            soundEngine.unlock();
            soundEngine.playButtonClick();
            setSelectedCircuit(id);
          }}
          speedMode={speedMode}
          onSelectSpeedMode={(mode) => {
            soundEngine.unlock();
            soundEngine.playButtonClick();
            setSpeedMode(mode);
          }}
          bestStars={bestStars}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartRace={() => handleStartRace()}
        />
      )}

      {/* Active Race HUD & Touch Controls */}
      {(hud.screen === 'COUNTDOWN' ||
        hud.screen === 'PLAYING' ||
        hud.screen === 'PAUSED') && (
        <RaceHud
          hud={hud}
          avatarUrl={activeAvatarUrl}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.pause()}
          onResume={() => engineRef.current?.resume()}
          onRestart={() => handleStartRace()}
          onExitToTitle={() => {
            soundEngine.playButtonClick();
            setSummary(null);
            engineRef.current?.goToTitle();
          }}
          onSteer={handleSteer}
          onUsePowerUp={handleUsePowerUp}
        />
      )}

      {/* End-of-Race Champion Podium */}
      {hud.screen === 'PODIUM' && summary && (
        <PodiumScreen
          summary={summary}
          avatarUrl={activeAvatarUrl}
          onReplay={() => handleStartRace(summary.circuitId)}
          onNextCircuit={(nextId) => handleStartRace(nextId)}
          onGoTitle={() => {
            soundEngine.playButtonClick();
            setSummary(null);
            engineRef.current?.goToTitle();
          }}
        />
      )}
    </main>
  );
}
