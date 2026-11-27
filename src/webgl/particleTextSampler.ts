/**
 * Samples crisp, high-legibility 3D particle target coordinates forming the opening
 * typography ("DARKMODE.ID" / "FELIPE TELES · SOFTWARE & DADOS" / "MOVA O CURSOR").
 * Allocates a balanced per-line particle budget with tight jitter so even the smaller
 * interactive cue line reads clearly on pitch black before dissolving into the dark void.
 */
export function sampleParticleTextPositions(
  particleCount: number,
  nextRand: () => number,
): Float32Array {
  const out = new Float32Array(particleCount * 3);

  try {
    const canvas = document.createElement('canvas');
    const width = 1200;
    const height = 480;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
      return fillFallbackRibbon(out, particleCount, nextRand);
    }

    const sampleLine = (
      text: string,
      font: string,
      centerY: number,
      step: number,
      extraStrokePx: number,
    ): Array<[number, number]> => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font;
      if (extraStrokePx > 0) {
        ctx.lineWidth = extraStrokePx;
        ctx.strokeText(text, width / 2, centerY);
      }
      ctx.fillText(text, width / 2, centerY);

      const imgData = ctx.getImageData(0, 0, width, height).data;
      const pts: Array<[number, number]> = [];
      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          if (imgData[(y * width + x) * 4] > 105) {
            pts.push([x, y]);
          }
        }
      }
      return pts;
    };

    const line1 = sampleLine(
      'DARKMODE.ID',
      '800 142px "Bricolage Grotesque", "DM Sans", system-ui, sans-serif',
      height * 0.28,
      2,
      0,
    );

    const line2 = sampleLine(
      'FELIPE TELES  ·  SOFTWARE & DADOS',
      '700 46px "Bricolage Grotesque", "DM Sans", system-ui, sans-serif',
      height * 0.56,
      1,
      1.2,
    );

    const line3 = sampleLine(
      'MOVA O CURSOR PARA REVELAR O CÉU',
      '700 40px "Bricolage Grotesque", "DM Sans", system-ui, sans-serif',
      height * 0.78,
      1,
      1.4,
    );

    if (line1.length < 80 || line2.length < 40 || line3.length < 40) {
      return fillFallbackRibbon(out, particleCount, nextRand);
    }

    const worldWidth = 4.75;
    const worldHeight = worldWidth * (height / width);

    // Guaranteed balanced particle budget per line so every line is razor sharp:
    // 52% wordmark, 23% author/craft, 20% action cue, 5% faint ambient starlight dust
    const n1 = Math.floor(particleCount * 0.52);
    const n2 = Math.floor(particleCount * 0.23);
    const n3 = Math.floor(particleCount * 0.2);

    const writePixel = (i: number, px: [number, number], jitter: number) => {
      const i3 = i * 3;
      const nx = px[0] / width - 0.5;
      const ny = 0.5 - px[1] / height;
      out[i3] = nx * worldWidth + (nextRand() - 0.5) * jitter;
      out[i3 + 1] = ny * worldHeight + (nextRand() - 0.5) * jitter;
      out[i3 + 2] = (nextRand() - 0.5) * 0.04;
    };

    for (let i = 0; i < particleCount; i++) {
      if (i < n1) {
        writePixel(i, line1[Math.floor(nextRand() * line1.length)], 0.008);
      } else if (i < n1 + n2) {
        writePixel(i, line2[Math.floor(nextRand() * line2.length)], 0.0045);
      } else if (i < n1 + n2 + n3) {
        writePixel(i, line3[Math.floor(nextRand() * line3.length)], 0.004);
      } else {
        const i3 = i * 3;
        out[i3] = (nextRand() - 0.5) * 5.8;
        out[i3 + 1] = (nextRand() - 0.5) * 3.0;
        out[i3 + 2] = (nextRand() - 0.5) * 1.4;
      }
    }

    return out;
  } catch {
    return fillFallbackRibbon(out, particleCount, nextRand);
  }
}

function fillFallbackRibbon(
  out: Float32Array,
  particleCount: number,
  nextRand: () => number,
): Float32Array {
  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    out[i3] = (nextRand() - 0.5) * 4.2;
    out[i3 + 1] = (nextRand() - 0.5) * 1.2;
    out[i3 + 2] = (nextRand() - 0.5) * 0.3;
  }
  return out;
}
