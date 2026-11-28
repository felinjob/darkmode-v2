import { memo, useEffect, useState } from 'react';

/**
 * Granulação Cinematográfica 35mm Real (inspirada no shader .three--noise do MacMillan Studio).
 * Usa pixels bipolares (grãos claros de haleto de prata + micro-pontos escuros de negativo)
 * com canal alpha calibrado em `mix-blend-mode: normal`, garantindo que o granulado seja
 * perfeitamente visível tanto sobre #0A0B0E (escuro) quanto sobre #EAE4D7 (papel claro)!
 */
export const FilmGrainOverlay = memo(function FilmGrainOverlay() {
  const [grainDataUrl, setGrainDataUrl] = useState<string>('');

  useEffect(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(size, size);
    const data = img.data;

    // Hash inteiro determinístico inspirado no shader DAK3ldEJ.js do MacMillan Studio
    let seed = 1337901;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < data.length; i += 4) {
      const r = nextRand();
      if (r > 0.56) {
        // Grão claro quente (prata / papel osso)
        const intensity = Math.floor(175 + nextRand() * 80);
        data[i] = intensity;
        data[i + 1] = Math.floor(intensity * 0.97);
        data[i + 2] = Math.floor(intensity * 0.91);
        data[i + 3] = Math.floor(42 + nextRand() * 78);
      } else if (r < 0.34) {
        // Micro-estipulado escuro (funciona também sobre as lâminas claras de papel!)
        data[i] = 4;
        data[i + 1] = 5;
        data[i + 2] = 8;
        data[i + 3] = Math.floor(48 + nextRand() * 72);
      } else {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
      }
    }

    ctx.putImageData(img, 0, 0);
    setGrainDataUrl(canvas.toDataURL('image/png'));
  }, []);

  if (!grainDataUrl) return null;

  return (
    <div
      aria-hidden="true"
      className="film-grain-canvas-layer"
      style={{
        backgroundImage: `url(${grainDataUrl})`,
        backgroundRepeat: 'repeat',
        backgroundSize: '192px 192px',
        imageRendering: 'pixelated',
      }}
    />
  );
});
