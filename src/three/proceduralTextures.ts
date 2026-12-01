import * as THREE from 'three';

export function createIrisTexture(eyeColorHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.48;

  // Sclera base
  ctx.fillStyle = '#F7F5F2';
  ctx.fillRect(0, 0, size, size);

  // Subtle sclera ambient shadow near outer edge
  const scleraGrad = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
  scleraGrad.addColorStop(0, 'rgba(255,255,255,0)');
  scleraGrad.addColorStop(1, 'rgba(180,175,185,0.28)');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Iris disc
  const irisR = size * 0.24;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.clip();

  const irisGrad = ctx.createRadialGradient(cx, cy, irisR * 0.25, cx, cy, irisR);
  irisGrad.addColorStop(0, '#141418');
  irisGrad.addColorStop(0.28, eyeColorHex);
  irisGrad.addColorStop(0.85, eyeColorHex);
  irisGrad.addColorStop(1, '#0D0E14');
  ctx.fillStyle = irisGrad;
  ctx.fillRect(cx - irisR, cy - irisR, irisR * 2, irisR * 2);

  // Radial iris fibers
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * irisR * 0.32, cy + Math.sin(angle) * irisR * 0.32);
    ctx.lineTo(cx + Math.cos(angle) * irisR * 0.92, cy + Math.sin(angle) * irisR * 0.92);
    ctx.stroke();
  }

  // Pupil
  ctx.fillStyle = '#07070A';
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Crisp studio catchlight
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(cx - irisR * 0.28, cy - irisR * 0.28, irisR * 0.16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(cx + irisR * 0.24, cy + irisR * 0.24, irisR * 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createStudioFloorTexture(
  variant: 'obsidian' | 'loft' | 'terrace' | 'neon',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'obsidian') {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.5);
    grad.addColorStop(0, '#1B1B26');
    grad.addColorStop(0.6, '#101018');
    grad.addColorStop(1, '#09090D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric studio rings & fine grid
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.14)';
    ctx.lineWidth = 2;
    [120, 230, 340, 450].forEach((radius) => {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else if (variant === 'loft') {
    ctx.fillStyle = '#332924';
    ctx.fillRect(0, 0, size, size);
    const plankH = 64;
    for (let y = 0; y < size; y += plankH) {
      const shade = 44 + ((y / plankH) % 3) * 5;
      ctx.fillStyle = `rgb(${shade + 10}, ${shade}, ${shade - 6})`;
      ctx.fillRect(0, y, size, plankH - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + plankH - 2, size, 2);
    }
  } else if (variant === 'terrace') {
    ctx.fillStyle = '#1E222D';
    ctx.fillRect(0, 0, size, size);
    const tile = 128;
    for (let x = 0; x < size; x += tile) {
      for (let y = 0; y < size; y += tile) {
        const alt = ((x + y) / tile) % 2 === 0;
        ctx.fillStyle = alt ? '#232836' : '#1D212E';
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }
  } else {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.5);
    grad.addColorStop(0, '#221329');
    grad.addColorStop(0.45, '#130D1B');
    grad.addColorStop(1, '#09090D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(236, 72, 153, 0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 160, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(139, 92, 246, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 260, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
