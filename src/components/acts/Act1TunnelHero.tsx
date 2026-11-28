import { useEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import { ACTS, SITE_MANIFEST } from '../../data/siteManifest';
import { scrollDirector } from '../../core/scrollDirector';

interface Act1TunnelHeroProps {
  webglActive: boolean;
}

/**
 * Ato I (0vh – 240vh) · O Jog Wheel da Ilha de Edição e a Íris Magnética.
 *
 * - Dá FUNÇÃO REAL ao núcleo magnético à direita: ele é o cabeçote / dial óptico da mesa Sony
 *   cercado por um anel graduado de 24fps que gira junto com a roda do mouse!
 * - Zero sobreposição com o título à esquerda (`max-w-[650px]`).
 * - Quando o usuário rola, o dial gira, a íris líquida abre um furo limpo no centro da tela
 *   e você atravessa por dentro da íris direto para os sistemas reais!
 */
export function Act1TunnelHero({ webglActive }: Act1TunnelHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const openingThesisRef = useRef<HTMLDivElement | null>(null);
  const jogDialRef = useRef<SVGSVGElement | null>(null);
  const dialCaptionRef = useRef<HTMLDivElement | null>(null);
  const zPlane1Ref = useRef<HTMLDivElement | null>(null);
  const portalCoreBridgeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    return scrollDirector.subscribeFrame((snap) => {
      const section = sectionRef.current;
      if (!section) return;

      const viewportH = Math.max(window.innerHeight, 1);
      const travel = Math.max(section.offsetHeight - viewportH, 1);
      const p = Math.min(Math.max(snap.scrollY / travel, 0), 1);

      // 1. Dial Jog-Wheel gira fisicamente conforme o scroll e expande junto com a íris
      if (jogDialRef.current) {
        const rotDeg = p * 320;
        const scale = 1 + Math.pow(Math.max(0, (p - 0.08) / 0.85), 1.35) * 3.4;
        const opacity = p < 0.55 ? 0.85 : Math.max(0, 0.85 * (1 - (p - 0.55) / 0.35));
        jogDialRef.current.style.transform = `rotate(${rotDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        jogDialRef.current.style.opacity = opacity.toFixed(3);
      }

      if (dialCaptionRef.current) {
        dialCaptionRef.current.style.opacity = Math.max(0, 1 - p * 6.5).toFixed(3);
      }

      // 2. Tese inicial abre passagem limpa antes de a íris cruzar o centro
      if (openingThesisRef.current) {
        if (p > 0.30) {
          openingThesisRef.current.style.visibility = 'hidden';
          openingThesisRef.current.style.opacity = '0';
        } else {
          const t = p / 0.30;
          const scale = 1 + t * 0.22;
          const tx = -t * 64;
          const opacity = Math.max(0, 1 - Math.pow(t, 1.25));
          openingThesisRef.current.style.visibility = 'visible';
          openingThesisRef.current.style.opacity = opacity.toFixed(3);
          openingThesisRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0) scale(${scale.toFixed(4)})`;
        }
      }

      // 3. Quadro intermediário emergindo NÍTIDO pelo centro aberto da íris (0.34 -> 0.72)
      if (zPlane1Ref.current) {
        if (p < 0.32 || p > 0.74) {
          zPlane1Ref.current.style.visibility = 'hidden';
          zPlane1Ref.current.style.opacity = '0';
        } else {
          const local = (p - 0.32) / 0.42;
          const D = 2.8 - local * 2.15;
          const scale = 1 / Math.max(D, 0.45);
          const fadeIn = Math.min(1, local * 3.5);
          const fadeOut = local > 0.72 ? Math.max(0, 1 - (local - 0.72) / 0.28) : 1;
          zPlane1Ref.current.style.visibility = 'visible';
          zPlane1Ref.current.style.opacity = (fadeIn * fadeOut).toFixed(3);
          zPlane1Ref.current.style.transform = `translate3d(-50%, -50%, 0) scale(${scale.toFixed(4)})`;
        }
      }

      // 4. Chegada do Ato II nascendo de dentro do centro aberto da íris (0.66 -> 1.0)
      if (portalCoreBridgeRef.current) {
        if (p < 0.64) {
          portalCoreBridgeRef.current.style.visibility = 'hidden';
          portalCoreBridgeRef.current.style.opacity = '0';
        } else {
          const local = Math.min((p - 0.64) / 0.36, 1);
          const eased = 1 - Math.pow(1 - local, 2.2);
          const scale = 0.42 + eased * 0.58;
          portalCoreBridgeRef.current.style.visibility = 'visible';
          portalCoreBridgeRef.current.style.opacity = Math.min(1, local * 1.8).toFixed(3);
          portalCoreBridgeRef.current.style.transform = `scale(${scale.toFixed(4)})`;
        }
      }
    });
  }, []);

  return (
    <section
      ref={sectionRef}
      id={ACTS[0].id}
      aria-label="Abertura — Ilha de Edição Magnética"
      className="relative h-[240vh]"
    >
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden">
        {/* Luz atmosférica sutil dual (cobre quente à direita + cobalto frio no topo) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_76%_48%,rgba(232,80,40,0.09)_0%,rgba(56,189,248,0.04)_28%,rgba(10,11,14,0)_62%)]"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-8 px-5 sm:px-10 lg:grid-cols-12 lg:px-16">
          {/* Esquerda (Cols 1–7): Tese Editorial 100% livre de sobreposição! */}
          <div
            ref={openingThesisRef}
            className="lg:col-span-7 max-w-[660px] origin-left will-change-transform pt-8"
          >
            {/* Selos de cor por disciplina (dão cor funcional desde o primeiro segundo) */}
            <div className="mb-7 flex flex-wrap items-center gap-3 font-mono-tech text-[11px]">
              <span className="inline-flex items-center gap-2 text-[#E85028]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E85028]" />
                MES Industrial
              </span>
              <span className="text-[#F2F0EA]/20">/</span>
              <span className="inline-flex items-center gap-2 text-[#38BDF8]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                Python &amp; Dados
              </span>
              <span className="text-[#F2F0EA]/20">/</span>
              <span className="inline-flex items-center gap-2 text-[#34D399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                Arquitetura Full-Stack
              </span>
            </div>

            <h1
              className="font-display font-extrabold text-[#F2F0EA] leading-[0.93]"
              style={{ fontSize: 'clamp(2.5rem, 4.9vw, 4.75rem)' }}
            >
              {SITE_MANIFEST.hero.headlineLine1}
            </h1>

            <p
              className="mt-5 max-w-[27ch] font-display font-semibold text-[#F2F0EA]/82 leading-[1.08]"
              style={{ fontSize: 'clamp(1.25rem, 2.15vw, 1.95rem)' }}
            >
              {SITE_MANIFEST.hero.headlineLine2}
            </p>

            <p className="mt-7 max-w-[49ch] text-[15.5px] leading-[1.68] text-[#F2F0EA]/60">
              {SITE_MANIFEST.hero.subtitle}
            </p>

            <div className="mt-10 flex items-center gap-6">
              <button
                type="button"
                onClick={() => scrollDirector.scrollToElement('ato-2')}
                className="group inline-flex items-center gap-2.5 bg-[#E85028] px-4 py-2.5 font-mono-tech text-[11px] font-medium uppercase tracking-[0.14em] text-[#0A0B0E] hover:bg-[#F2F0EA] transition-colors cursor-pointer"
              >
                <span>Atravessar para a prova real</span>
                <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5" />
              </button>
            </div>
          </div>

          {/* Direita (Cols 8–12): Anel Graduado do Jog-Wheel cercando a Gota Compacta de Ferrofluido */}
          <div className="hidden lg:col-span-5 lg:flex flex-col items-center justify-center relative">
            <div className="relative flex h-[380px] w-[380px] items-center justify-center">
              <svg
                ref={jogDialRef}
                viewBox="0 0 380 380"
                className="pointer-events-none h-full w-full will-change-transform"
                style={{ opacity: 0.85 }}
              >
                <circle
                  cx="190"
                  cy="190"
                  r="168"
                  fill="none"
                  stroke="rgba(242,240,234,0.10)"
                  strokeWidth="1"
                />
                <circle
                  cx="190"
                  cy="190"
                  r="168"
                  fill="none"
                  stroke="#E85028"
                  strokeWidth="1.5"
                  strokeDasharray="48 1010"
                  strokeLinecap="round"
                />
                <circle
                  cx="190"
                  cy="190"
                  r="146"
                  fill="none"
                  stroke="rgba(56,189,248,0.18)"
                  strokeWidth="1"
                  strokeDasharray="2 10"
                />
                {Array.from({ length: 24 }).map((_, i) => {
                  const angle = (i / 24) * Math.PI * 2;
                  const r1 = i % 6 === 0 ? 156 : 162;
                  const r2 = 168;
                  const x1 = 190 + Math.cos(angle) * r1;
                  const y1 = 190 + Math.sin(angle) * r1;
                  const x2 = 190 + Math.cos(angle) * r2;
                  const y2 = 190 + Math.sin(angle) * r2;
                  return (
                    <line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={i === 0 ? '#E85028' : 'rgba(242,240,234,0.28)'}
                      strokeWidth={i % 6 === 0 ? '1.5' : '1'}
                    />
                  );
                })}
              </svg>

              {!webglActive && (
                <div className="pointer-events-none absolute h-48 w-48 rounded-full bg-[radial-gradient(circle_at_32%_28%,#272b36_0%,#08090d_62%,#040507_100%)] shadow-[inset_-12px_-10px_28px_rgba(232,80,40,0.45),inset_10px_10px_24px_rgba(56,189,248,0.35)]" />
              )}
            </div>

            <div
              ref={dialCaptionRef}
              className="mt-2 text-center font-mono-tech text-[10.5px] tracking-[0.16em] uppercase text-[#F2F0EA]/44"
            >
              JOG WHEEL · 24 FPS · Gire o scroll para abrir a lente
            </div>
          </div>
        </div>

        {/* Quadro espacial dentro do furo aberto da íris */}
        <div
          ref={zPlane1Ref}
          aria-hidden="true"
          style={{ visibility: 'hidden', opacity: 0 }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 w-[86vw] max-w-[660px] text-center will-change-transform"
        >
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.24em] text-[#38BDF8] mb-3">
            CÂMARA DE CORTE · ENTRANDO EM PRODUÇÃO
          </p>
          <p
            className="font-display font-extrabold text-[#F2F0EA] leading-[0.95]"
            style={{ fontSize: 'clamp(1.9rem, 4vw, 3.6rem)' }}
          >
            Onde o papel some, o PDF vira prova e a geometria corta devoluções.
          </p>
        </div>

        {/* Ponte de chegada: Ato II nascendo nítido de dentro da íris aberta */}
        <div
          ref={portalCoreBridgeRef}
          style={{ visibility: 'hidden', opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-10 flex items-end pb-16 px-5 sm:px-10 lg:px-16 origin-center will-change-transform"
        >
          <div className="mx-auto w-full max-w-[1440px]">
            <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#E85028] mb-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
              <span>03 Sistemas Vivos · Interaja Abaixo</span>
            </div>
            <h2
              className="max-w-[17ch] font-display font-extrabold leading-[0.93] text-[#F2F0EA]"
              style={{ fontSize: 'clamp(2.3rem, 4.8vw, 4.4rem)' }}
            >
              Três máquinas reais operando diante de você.
            </h2>
          </div>
        </div>
      </div>
    </section>
  );
}
