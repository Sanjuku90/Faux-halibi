import * as THREE from 'three';
import { EvidencePiece } from '../engine/types';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#171a20';
  ctx.fillRect(0, 0, 512, 512);

  const tile = 128;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const shade = 22 + ((x / tile + y / tile) % 2) * 5;
      ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 7})`;
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      ctx.strokeStyle = 'rgba(255,255,255,0.025)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }

  for (let i = 0; i < 750; i++) {
    const rx = Math.random() * 512;
    const ry = Math.random() * 512;
    const alpha = Math.random() * 0.04;
    ctx.fillStyle =
      Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 2})`;
    ctx.fillRect(rx, ry, 2 + Math.random() * 8, 1 + Math.random() * 2);
  }

  return finalizeColorTexture(canvas, anisotropy, 5, 5);
}

export function createWallTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1b212a');
  grad.addColorStop(0.55, '#242b35');
  grad.addColorStop(1, '#181d24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical acoustic panel seams + horizontal dado band
  ctx.strokeStyle = 'rgba(0,0,0,0.32)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(12, 15, 20, 0.35)';
  ctx.fillRect(0, 340, 512, 8);

  for (let i = 0; i < 950; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  return finalizeColorTexture(canvas, anisotropy, 2, 1);
}

export function createTableTopTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#303842';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const shade = 44 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgba(${shade}, ${shade + 6}, ${shade + 12}, 0.22)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 26, 1);
  }

  // Subtle coffee cup stain ring
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(330, 190, 26, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

export function createWoodTableTexture(
  anisotropy: number,
  darkWalnut = false,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkWalnut ? '#2b1c14' : '#3d281b';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.06) * 8;
    const shade = darkWalnut
      ? 28 + Math.floor(((Math.sin(y * 0.14) + 1) * 0.5) * 18)
      : 48 + Math.floor(((Math.sin(y * 0.14) + 1) * 0.5) * 24);
    ctx.fillStyle = `rgba(${shade + 18}, ${shade + 5}, ${Math.max(10, shade - 6)}, 0.42)`;
    ctx.fillRect(0, y + wave * 0.05, 512, 2);
  }

  // Fine wood fibers
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(220,175,130,0.05)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 18 + Math.random() * 64, 1);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createNightWindowTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#070b14');
  sky.addColorStop(0.65, '#0f172a');
  sky.addColorStop(1, '#1a2438');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  // Haussmannian roofline silhouettes
  ctx.fillStyle = '#090d16';
  const buildings = [
    [0, 260, 110, 252],
    [100, 220, 130, 292],
    [220, 275, 95, 237],
    [305, 210, 125, 302],
    [420, 250, 92, 262],
  ];
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillRect(bx, by, bw, bh);
    // Warm scattered distant windows
    for (let wy = by + 26; wy < 470; wy += 32) {
      for (let wx = bx + 14; wx < bx + bw - 16; wx += 24) {
        if (Math.random() > 0.68) {
          ctx.fillStyle =
            Math.random() > 0.35 ? 'rgba(251, 191, 36, 0.45)' : 'rgba(147, 197, 253, 0.32)';
          ctx.fillRect(wx, wy, 9, 14);
        }
      }
    }
    ctx.fillStyle = '#090d16';
  }

  // Subtle rain streaks on window pane
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.13)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 65; i++) {
    const rx = Math.random() * 512;
    const ry = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 18 + Math.random() * 28);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createAsphaltRainTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d1016';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    const shade = 12 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 10}, 0.4)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Faint wet road markings
  ctx.fillStyle = 'rgba(203, 213, 225, 0.16)';
  ctx.fillRect(246, 30, 18, 120);
  ctx.fillRect(246, 220, 18, 120);
  ctx.fillRect(246, 410, 18, 90);

  return finalizeColorTexture(canvas, anisotropy, 3, 3);
}

export function createDashboardTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, 512, 192);

  const drawGauge = (cx: number, cy: number, r: number, color: string, label: string) => {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 8, Math.PI * 0.85, Math.PI * 1.4);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 6);
  };

  drawGauge(130, 102, 58, '#38bdf8', '0 km/h');
  drawGauge(382, 102, 58, '#f59e0b', '800 tr');

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('23:38', 256, 86);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '13px monospace';
  ctx.fillText('P · 8°C', 256, 114);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createParticleSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.45, 'rgba(226, 232, 240, 0.45)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createDossierTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ede7da';
  ctx.fillRect(0, 0, 512, 640);

  ctx.fillStyle = '#1b2028';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('PRÉFECTURE DE POLICE · BRB', 38, 56);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('DOSSIER N° 2026-VASSEUR-04', 38, 84);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(38, 102);
  ctx.lineTo(474, 102);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  for (let y = 140; y < 560; y += 32) {
    const w = 310 + ((y * 37) % 120);
    ctx.fillRect(38, y, w, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(38, y + 12, w - 45, 4);
    ctx.fillStyle = '#334155';
  }

  ctx.save();
  ctx.translate(350, 490);
  ctx.rotate(-0.22);
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.78)';
  ctx.lineWidth = 4;
  ctx.strokeRect(-72, -24, 144, 48);
  ctx.fillStyle = 'rgba(185, 28, 28, 0.82)';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AUDITION', 0, 7);
  ctx.restore();

  return finalizeColorTexture(canvas, anisotropy);
}

export function createEvidenceTexture(
  piece: EvidencePiece,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (piece.propType === 'photo') {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#181c22';
    ctx.fillRect(24, 24, 464, 404);

    ctx.strokeStyle = '#3f4752';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, 340);
    ctx.lineTo(230, 170);
    ctx.lineTo(488, 300);
    ctx.stroke();

    const rad = ctx.createRadialGradient(165, 110, 6, 165, 110, 130);
    rad.addColorStop(0, 'rgba(220,230,245,0.55)');
    rad.addColorStop(1, 'rgba(24,28,34,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(24, 24, 464, 404);

    ctx.fillStyle = '#090b0e';
    ctx.beginPath();
    ctx.ellipse(262, 232, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(236, 250, 52, 112);

    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 26; y < 424; y += 6) {
      ctx.fillRect(24, y, 464, 2);
    }

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('CAM-04 · RUE VIVIENNE', 40, 62);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(piece.timestampLabel, 40, 406);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`${piece.code} — VIDÉOSURVEILLANCE`, 28, 474);
  } else if (piece.propType === 'ticket') {
    ctx.fillStyle = '#f4eedc';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 74);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(piece.code, 30, 47);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PIÈCE MATÉRIELLE · RELEVÉ', 30, 128);
    ctx.font = '20px monospace';
    ctx.fillStyle = '#b91c1c';
    ctx.fillText(`HORODATAGE : ${piece.timestampLabel}`, 30, 195);
    ctx.fillStyle = '#334155';
    ctx.fillText(piece.title.slice(0, 32), 30, 240);
    ctx.fillText('INDEXÉ AU DOSSIER D’ENQUÊTE', 30, 285);

    ctx.fillStyle = '#0f172a';
    for (let x = 36; x < 460; x += 12) {
      const w = x % 24 === 0 ? 6 : 3;
      ctx.fillRect(x, 360, w, 96);
    }
  } else {
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(piece.code, 34, 58);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText('PROCÈS-VERBAL & ANALYSE', 34, 90);

    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(34, 108);
    ctx.lineTo(478, 108);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(piece.timestampLabel, 34, 162);
    ctx.fillStyle = '#b91c1c';
    ctx.fillText(piece.title.slice(0, 30), 34, 198);

    ctx.fillStyle = '#334155';
    ctx.font = '18px sans-serif';
    ctx.fillText(piece.summary.slice(0, 40), 34, 260);
    ctx.fillText(piece.summary.slice(40, 80), 34, 288);

    ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(230, 365, 232, 68);
    ctx.fillStyle = 'rgba(185, 28, 28, 0.88)';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PIÈCE SCELLÉE', 252, 408);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createClockDialTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8e6df';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 92 : 102;
    const r2 = 114;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(ang) * r1, 128 + Math.sin(ang) * r1);
    ctx.lineTo(128 + Math.cos(ang) * r2, 128 + Math.sin(ang) * r2);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createParquetTexture(anisotropy: number, darkTone = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkTone ? '#1a120d' : '#2a1c13';
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankH = 128;
  for (let y = 0; y < 512; y += plankH) {
    for (let x = 0; x < 512; x += plankW) {
      const idx = (x / plankW + y / plankH) % 4;
      const base = darkTone ? 24 : 42;
      const tone = base + idx * 7;
      ctx.fillStyle = `rgb(${tone + 18}, ${tone + 6}, ${Math.max(8, tone - 6)})`;
      ctx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let g = 0; g < 6; g++) {
        ctx.fillRect(x + 4 + g * 9, y + 4, 1, plankH - 8);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, plankW - 2, plankH - 2);
    }
  }

  return finalizeColorTexture(canvas, anisotropy, 4, 4);
}

export function createGalleryWallTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1c1822');
  grad.addColorStop(0.62, '#2a222d');
  grad.addColorStop(1, '#141118');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical gallery damask stripes
  ctx.fillStyle = 'rgba(255, 240, 220, 0.025)';
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 12, 360);
  }

  // Moulding dado rail & paneled wainscoting
  ctx.fillStyle = '#151218';
  ctx.fillRect(0, 355, 512, 157);
  ctx.fillStyle = 'rgba(212, 175, 110, 0.25)';
  ctx.fillRect(0, 352, 512, 5);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 3;
  for (let x = 24; x < 512; x += 128) {
    ctx.strokeRect(x, 376, 84, 110);
  }

  return finalizeColorTexture(canvas, anisotropy, 2, 1);
}

export function createPaintingTexture(
  variant: 'atelier_octobre' | 'nocturne_seine' | 'portrait_rouge' | 'uv_forged',
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'atelier_octobre' || variant === 'uv_forged') {
    const bg = ctx.createLinearGradient(0, 0, 512, 384);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(0.55, '#47362b');
    bg.addColorStop(1, '#1f1712');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 384);

    // Warm autumn atelier window light + easel composition
    ctx.fillStyle = '#d97706';
    ctx.globalAlpha = 0.65;
    ctx.fillRect(64, 48, 120, 210);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(130, 112, 36, 0, Math.PI * 2);
    ctx.fill();

    // Bold brushwork strokes
    const palette = ['#b45309', '#f59e0b', '#38bdf8', '#991b1b', '#fef3c7'];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = palette[i % palette.length];
      ctx.globalAlpha = 0.45 + (i % 3) * 0.15;
      ctx.fillRect(40 + ((i * 53) % 410), 60 + ((i * 37) % 250), 26 + (i % 4) * 14, 10);
    }
    ctx.globalAlpha = 1;

    if (variant === 'uv_forged') {
      // Fluorescent UV overpaint anomalies revealed under blacklight
      ctx.fillStyle = 'rgba(192, 132, 252, 0.85)';
      ctx.fillRect(90, 90, 175, 135);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.strokeRect(86, 86, 183, 143);

      ctx.fillStyle = '#e879f9';
      ctx.font = 'bold 24px monospace';
      ctx.fillText('VERNIS RÉCENT · UV', 105, 165);
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('COPIE ANOMALIE #03', 105, 198);
    }
  } else if (variant === 'nocturne_seine') {
    const sky = ctx.createLinearGradient(0, 0, 0, 384);
    sky.addColorStop(0, '#090d1a');
    sky.addColorStop(0.55, '#1e3a5f');
    sky.addColorStop(1, '#0c1322');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 384);

    // Bridge arches + golden water reflections
    ctx.fillStyle = '#0a0d14';
    ctx.fillRect(0, 210, 512, 42);
    for (let x = 40; x < 460; x += 110) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x + 20, 186, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.fillRect(x + 12, 260, 16, 95);
    }
  } else {
    ctx.fillStyle = '#18141c';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(256, 170, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5e6d3';
    ctx.fillRect(190, 95, 130, 180);
    ctx.fillStyle = '#111827';
    ctx.fillRect(210, 130, 90, 110);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createPoliceTapeTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 512, 64);

  ctx.fillStyle = '#111827';
  for (let x = -40; x < 540; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 22, 0);
    ctx.lineTo(x + 4, 64);
    ctx.lineTo(x - 18, 64);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#facc15';
  ctx.fillRect(58, 14, 396, 36);
  ctx.fillStyle = '#090d14';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POLICE · NE PAS FRANCHIR · SCÈNE FIGÉE', 256, 39);

  return finalizeColorTexture(canvas, anisotropy, 2, 1);
}

export function createReserveFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const v = 18 + Math.floor(Math.random() * 18);
    ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 464);

  return finalizeColorTexture(canvas, anisotropy, 3, 3);
}

export function createReserveWallTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#11161f');
  grad.addColorStop(0.5, '#19212e');
  grad.addColorStop(1, '#0e131a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Industrial steel vault seams & rivets
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  for (let x = 0; x < 512; x += 128) {
    ctx.strokeRect(x, 0, 128, 512);
  }
  ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  for (let x = 16; x < 512; x += 128) {
    for (let y = 32; y < 512; y += 96) {
      ctx.fillRect(x, y, 4, 4);
      ctx.fillRect(x + 92, y, 4, 4);
    }
  }

  return finalizeColorTexture(canvas, anisotropy, 2, 1);
}
