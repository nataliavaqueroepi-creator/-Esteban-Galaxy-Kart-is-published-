export const ESTEBAN_DEFAULT_PHOTO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-09_at_19.14.51__1__2a8a8a0f.jpeg';

export interface CropFocus {
  cx: number; // 0..1
  cy: number; // 0..1
  zoom: number; // >= 1
}

/**
 * Generates a crisp 256x256 circularly cropped portrait PNG data URL from any HTMLImageElement.
 * Automatically frames portrait photos near the upper third so kids' smiling faces stay centered.
 */
export function cropImageToCircleDataUrl(
  img: HTMLImageElement,
  customFocus?: CropFocus
): string {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const isPortrait = ih > iw * 1.15;

  const focus: CropFocus = customFocus ?? {
    cx: 0.5,
    cy: isPortrait ? 0.31 : 0.44,
    zoom: isPortrait ? 1.45 : 1.12,
  };

  const baseSide = Math.min(iw, ih);
  const cropSide = baseSide / focus.zoom;
  let sx = iw * focus.cx - cropSide / 2;
  let sy = ih * focus.cy - cropSide / 2;

  sx = Math.max(0, Math.min(iw - cropSide, sx));
  sy = Math.max(0, Math.min(ih - cropSide, sy));

  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  // Soft cosmic backdrop in case transparent PNG is uploaded
  const bg = ctx.createRadialGradient(size * 0.5, size * 0.4, 10, size * 0.5, size * 0.5, size * 0.6);
  bg.addColorStop(0, '#38bdf8');
  bg.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

/**
 * Generates a cheerful built-in Space Pilot avatar (Esteban Astro-Boy) as a crisp 256x256 PNG data URL
 * so the game can be played instantly without uploading a photo.
 */
let cachedDefaultAvatarUrl: string | null = null;

export function getDefaultSpaceAvatarDataUrl(): string {
  if (cachedDefaultAvatarUrl) return cachedDefaultAvatarUrl;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 128, 0, Math.PI * 2);
  ctx.clip();

  // Starry blue backdrop inside helmet
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#1e3a8a');
  bg.addColorStop(1, '#0284c7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Tiny background stars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  const stars = [
    [36, 46, 3],
    [214, 52, 4],
    [48, 165, 2.5],
    [210, 148, 3],
    [186, 34, 2],
  ];
  for (const [sx, sy, sr] of stars) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blue space suit shoulders
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.ellipse(128, 245, 92, 62, 0, Math.PI, 0);
  ctx.fill();

  // White racing stripe on shoulders
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(76, 206);
  ctx.lineTo(180, 206);
  ctx.stroke();

  // Golden star chest emblem
  drawMiniStar(ctx, 128, 224, 12, '#facc15');

  // Neck
  ctx.fillStyle = '#f6c39c';
  ctx.fillRect(108, 174, 40, 32);

  // Ears
  ctx.fillStyle = '#f6c39c';
  ctx.beginPath();
  ctx.arc(66, 134, 15, 0, Math.PI * 2);
  ctx.arc(190, 134, 15, 0, Math.PI * 2);
  ctx.fill();

  // Smiling face
  ctx.fillStyle = '#fdd2b1';
  ctx.beginPath();
  ctx.ellipse(128, 132, 62, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
  ctx.beginPath();
  ctx.ellipse(88, 148, 13, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(168, 148, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Playful brown hair tufts
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.arc(128, 92, 64, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(175, 108, 154, 96);
  ctx.quadraticCurveTo(132, 116, 108, 96);
  ctx.quadraticCurveTo(85, 114, 65, 98);
  ctx.closePath();
  ctx.fill();

  // Red Mario-Galaxy-inspired racer cap with yellow E badge!
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(128, 86, 62, Math.PI * 1.05, Math.PI * 1.95);
  ctx.closePath();
  ctx.fill();

  // Cap visor
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(128, 84, 68, 16, 0, Math.PI, 0);
  ctx.fill();

  // White circle badge with bold E
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 56, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 26px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E', 128, 58);

  // Sparkling expressive eyes
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(104, 128, 9, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(152, 128, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye sparkles
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(107, 124, 3.5, 0, Math.PI * 2);
  ctx.arc(155, 124, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Big joyful kid smile
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 146, 24, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();

  // Little white teeth grin highlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 150, 17, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  cachedDefaultAvatarUrl = canvas.toDataURL('image/png');
  return cachedDefaultAvatarUrl;
}

export function drawMiniStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws Esteban's circular portrait inside a shiny glass space helmet directly on any 2D Canvas.
 */
export function drawSpaceHelmetOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  portraitImg: HTMLImageElement | null,
  options?: {
    rainbowGlow?: boolean;
    rainbowHue?: number;
    showAntenna?: boolean;
    tilt?: number;
  }
) {
  ctx.save();
  ctx.translate(x, y);
  if (options?.tilt) {
    ctx.rotate(options.tilt);
  }

  // Optional Rainbow Star invincibility aura
  if (options?.rainbowGlow) {
    const hue = options.rainbowHue ?? 0;
    ctx.save();
    ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
    ctx.shadowBlur = radius * 0.7;
    ctx.strokeStyle = `hsl(${hue}, 100%, 68%)`;
    ctx.lineWidth = Math.max(3, radius * 0.14);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Little cosmic antenna on top
  if (options?.showAntenna !== false) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(2, radius * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.02);
    ctx.lineTo(0, -radius * 1.32);
    ctx.stroke();

    drawMiniStar(ctx, 0, -radius * 1.38, radius * 0.22, '#facc15');
  }

  // Side ear-pods on helmet
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.5, radius * 0.05);
  ctx.beginPath();
  ctx.roundRect(-radius * 1.15, -radius * 0.26, radius * 0.22, radius * 0.52, radius * 0.08);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(radius * 0.93, -radius * 0.26, radius * 0.22, radius * 0.52, radius * 0.08);
  ctx.fill();
  ctx.stroke();

  // Outer white-silver space helmet rim
  const rimGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  rimGrad.addColorStop(0, '#ffffff');
  rimGrad.addColorStop(0.5, '#cbd5e1');
  rimGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.06, 0, Math.PI * 2);
  ctx.fill();

  // Golden inner bezel ring
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2);
  ctx.stroke();

  // Circular photo clip
  const innerR = radius * 0.9;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.clip();

  if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
    ctx.drawImage(portraitImg, -innerR, -innerR, innerR * 2, innerR * 2);
  } else {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(innerR)}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', 0, 2);
  }

  // Glossy glass helmet visor reflection
  const glassGrad = ctx.createLinearGradient(-innerR, -innerR, innerR, innerR);
  glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  glassGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.06)');
  glassGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.05)');
  glassGrad.addColorStop(1, 'rgba(14, 165, 233, 0.24)');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);

  // Curved top-left specular crescent
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-innerR * 0.36, -innerR * 0.44, innerR * 0.34, innerR * 0.14, -0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Crisp outer contour
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.5, radius * 0.05);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.06, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function loadImageAsync(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
