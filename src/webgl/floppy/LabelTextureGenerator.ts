import * as THREE from 'three';
import type { FloppyExperiment } from '../../data/siteManifest';

/**
 * Texturas fotográficas procedurais para Disquetes 3,5" HD de mesa (estilo Sony / Verbatim anos 90):
 * - Etiqueta de papel com desgaste sutil nas bordas, sombra de colagem, linhas pautadas,
 *   tipografia carimbada em tinta real (leve variação de pressão) e código de barras técnico.
 * - Aço inox escovado anisotrópico com gravação "HD" em baixo-relevo para o obturador móvel.
 * - Plástico ABS com micro-porosidade real de injeção industrial.
 */

export function createFloppyLabelTexture(disk: FloppyExperiment, index: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // 1. Papel adesivo real off-white / creme envelhecido sutilmente nas extremidades
  const baseTones = ['#ECE6D8', '#E6DFCF', '#EFEAE0', '#E3DCCB', '#EAE4D6', '#E7E0D2'];
  ctx.fillStyle = baseTones[index % baseTones.length];
  ctx.fillRect(0, 0, size, size);

  // Vinheta sutil de envelhecimento natural da cola nas bordas do adesivo
  const edgeGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.28, size * 0.5, size * 0.5, size * 0.72);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, 'rgba(38, 30, 18, 0.11)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, size, size);

  // Fibras orgânicas de celulose do papel
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 3;
    const alpha = 0.018 + Math.random() * 0.032;
    ctx.fillStyle = Math.random() > 0.48 ? `rgba(28,24,18,${alpha})` : `rgba(255,252,245,${alpha * 1.2})`;
    ctx.fillRect(x, y, w, 1);
  }

  // 2. Cabeçalho clássico de disquete de arquivo (faixa superior dupla)
  const headerH = 162;
  ctx.fillStyle = '#14161B';
  ctx.fillRect(0, 0, size, headerH);

  ctx.fillStyle = disk.accentColor;
  ctx.fillRect(0, headerH, size, 16);

  // Marca de indexação estilo fita de estúdio
  ctx.fillStyle = '#F2F0EA';
  ctx.font = '700 42px "IBM Plex Mono", monospace';
  ctx.fillText(disk.diskNumber, 48, 74);

  ctx.fillStyle = 'rgba(242, 240, 234, 0.56)';
  ctx.font = '500 26px "IBM Plex Mono", monospace';
  ctx.fillText(`${disk.serial} · ARCHIVE`, 48, 122);

  ctx.textAlign = 'right';
  ctx.fillStyle = disk.accentColor;
  ctx.font = '700 28px "IBM Plex Mono", monospace';
  ctx.fillText(disk.discipline, size - 48, 74);

  ctx.fillStyle = 'rgba(242, 240, 234, 0.72)';
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillText('MF2HD · 1.44 MB', size - 48, 122);
  ctx.textAlign = 'left';

  // 3. Pauta impressa clássica
  ctx.strokeStyle = 'rgba(24, 26, 32, 0.16)';
  ctx.lineWidth = 2;
  for (let y = 268; y <= 848; y += 72) {
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(size - 48, y);
    ctx.stroke();
  }

  // 4. Título principal com aspecto de tinta sobre papel fosco
  ctx.fillStyle = '#121419';
  ctx.font = '800 62px "Bricolage Grotesque", sans-serif';
  const words = disk.title.split(' ');
  let l1 = '';
  let l2 = '';
  for (const w of words) {
    if ((l1 + ' ' + w).trim().length <= 18) l1 = (l1 + ' ' + w).trim();
    else l2 = (l2 + ' ' + w).trim();
  }
  ctx.fillText(l1, 48, 326);
  if (l2) ctx.fillText(l2, 48, 398);

  // 5. Stack técnica anotada na pauta
  ctx.fillStyle = '#2B2F3A';
  ctx.font = '600 31px "IBM Plex Mono", monospace';
  ctx.fillText(disk.stack.join(' / ').toUpperCase(), 48, l2 ? 472 : 412);

  // 6. Carimbo físico levemente inclinado (tinta forte bem legível sobre o papel creme!)
  ctx.save();
  ctx.translate(195, 624);
  ctx.rotate(-0.035 + (index % 3) * 0.018);
  ctx.fillStyle = 'rgba(18, 20, 26, 0.06)';
  ctx.fillRect(-145, -36, 290, 68);
  ctx.strokeStyle = '#181B22';
  ctx.lineWidth = 6;
  ctx.strokeRect(-145, -36, 290, 68);
  ctx.fillStyle = '#181B22';
  ctx.font = '800 30px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(disk.status, 0, 10);
  ctx.restore();
  ctx.textAlign = 'left';

  // 7. Diagrama técnico + código de barras vetorial na base
  drawTechnicalEmblem(ctx, index, size - 196, 636, disk.accentColor);

  ctx.fillStyle = '#181B22';
  ctx.font = '600 26px "IBM Plex Mono", monospace';
  ctx.fillText(disk.capacityLabel, 48, 756);

  // Código de barras serial minimalista no rodapé esquerdo
  let barX = 48;
  for (let b = 0; b < 34; b++) {
    const bw = ((b * 7 + index * 3) % 3) * 2 + 2;
    ctx.fillStyle = '#181A20';
    ctx.fillRect(barX, 868, bw, 56);
    barX += bw + (((b + index) % 2) + 1) * 3;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(18, 20, 26, 0.62)';
  ctx.font = '600 23px "IBM Plex Mono", monospace';
  ctx.fillText('FELIPE TELES // LAB', size - 48, 908);
  ctx.textAlign = 'left';

  // Borda de corte sutil do papel adesivo
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, size - 6, size - 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function drawTechnicalEmblem(
  ctx: CanvasRenderingContext2D,
  index: number,
  cx: number,
  cy: number,
  accent: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(20, 22, 28, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-72, -72, 144, 144);

  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3;

  const variant = index % 6;
  if (variant === 0) {
    const pts = [[-38, -34], [38, -34], [0, 0], [-38, 34], [38, 34]];
    ctx.beginPath();
    pts.forEach(([x, y]) => {
      ctx.moveTo(0, 0);
      ctx.lineTo(x, y);
    });
    ctx.stroke();
    pts.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (variant === 1) {
    [46, 30, 15].forEach((r) => {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.25, Math.PI * 1.78);
      ctx.stroke();
    });
  } else if (variant === 2) {
    ctx.beginPath();
    ctx.moveTo(-46, 34);
    ctx.lineTo(-8, 34);
    ctx.lineTo(-8, -24);
    ctx.lineTo(46, -24);
    ctx.stroke();
    ctx.fillRect(-52, 28, 12, 12);
    ctx.fillRect(40, -30, 12, 12);
  } else if (variant === 3) {
    [-40, -20, 0, 20, 40].forEach((x, i) => {
      const h = [26, 60, 88, 46, 32][i];
      ctx.fillRect(x - 6, 46 - h, 12, h);
    });
  } else if (variant === 4) {
    for (let row = -26; row <= 26; row += 26) {
      ctx.beginPath();
      for (let x = -48; x <= 48; x += 4) {
        const y = row + Math.sin(x * 0.11) * 9;
        if (x === -48) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else {
    ctx.strokeRect(-40, -40, 80, 30);
    ctx.strokeRect(-40, 4, 36, 36);
    ctx.fillRect(6, 4, 34, 36);
  }

  ctx.restore();
}

export function createBrushedSteelTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Gradiente metálico base com variação realista de laminação de aço inox
  const grad = ctx.createLinearGradient(0, 0, size, size * 0.25);
  grad.addColorStop(0, '#9aa3b2');
  grad.addColorStop(0.45, '#cfd6e2');
  grad.addColorStop(0.75, '#8c95a4');
  grad.addColorStop(1, '#b8c1cf');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const delta = (Math.random() - 0.5) * 44;
    const base = 165 + delta;
    ctx.fillStyle = `rgba(${base}, ${base + 4}, ${base + 10}, 0.35)`;
    ctx.fillRect(0, y, size, 1);
  }

  for (let i = 0; i < 1400; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const w = 50 + Math.random() * 200;
    const bright = Math.random() > 0.5 ? 235 : 70;
    ctx.fillStyle = `rgba(${bright}, ${bright + 4}, ${bright + 8}, 0.22)`;
    ctx.fillRect(x, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createAbsMicroBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 108 + Math.floor(Math.random() * 40);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.needsUpdate = true;
  return tex;
}

export function createMagneticPlatterTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#0e1015';
  ctx.fillRect(0, 0, size, size);

  for (let r = 42; r < 248; r += 2.5) {
    const alpha = 0.05 + (Math.floor(r) % 8 === 0 ? 0.08 : 0);
    ctx.strokeStyle = `rgba(195, 206, 228, ${alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Reflexo anisotrópico característico de mídia magnética giratória
  ctx.save();
  ctx.translate(cx, cy);
  const conic = ctx.createRadialGradient(0, 0, 35, 0, 0, 245);
  conic.addColorStop(0, 'rgba(217, 119, 54, 0.22)');
  conic.addColorStop(0.5, 'rgba(30, 34, 44, 0.05)');
  conic.addColorStop(1, 'rgba(220, 228, 242, 0.18)');
  ctx.fillStyle = conic;
  ctx.fillRect(-cx, -cy, size, size);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
