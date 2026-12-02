import { useEffect, useRef } from 'react';
import { ACTS } from '../../data/siteManifest';
import { scrollDirector } from '../../core/scrollDirector';

interface Act1TunnelHeroProps {
  webglActive: boolean;
}

/**
 * Ato I (0vh – 250vh) · O Túnel Z de Quadros Luminosos (extraído visualmente das capturas da Bonanza Studios + Adam Perlis).
 *
 * - Simetria espacial cinematográfica: um feixe vertical de matriz de luz alimenta a cápsula
 *   de metal líquido cromático acima da headline centralizada (com destaque em itálico editorial + cobre!).
 * - Ao girar o scroll, o visitante NÃO rola uma folha plana: 3 molduras ópticas concêntricas
 *   (laranja-cobre e azul-gelo pontilhado, igual à captura `04-bonanza-studios-mid.jpg`) avançam
 *   em perspectiva Z real (`scale = focal / D`) enquanto a cápsula de metal líquido abre passagem
 *   para a bancada de código vivo do Ato II!
 */
export function Act1TunnelHero({ webglActive }: Act1TunnelHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const heroTextRef = useRef<HTMLDivElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const frameOuterRef = useRef<HTMLDivElement | null>(null);
  const frameInnerRef = useRef<HTMLDivElement | null>(null);
  const zStatement1Ref = useRef<HTMLDivElement | null>(null);
  const zStatement2Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const projectFrame = (
      el: HTMLElement | null,
      p: number,
      startP: number,
      endP: number,
      minD: number,
      maxD: number
    ) => {
      if (!el) return;
      if (p < startP || p > endP) {
        el.style.visibility = 'hidden';
        el.style.opacity = '0';
        return;
      }
      const t = (p - startP) / (endP - startP);
      const D = maxD - t * (maxD - minD);
      const scale = 1 / Math.max(D, 0.22);
      const fadeIn = Math.min(1, t * 3.8);
      const fadeOut = t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.25) : 1;
      el.style.visibility = 'visible';
      el.style.opacity = (fadeIn * fadeOut).toFixed(3);
      el.style.transform = `translate3d(-50%, -50%, 0) scale(${scale.toFixed(4)})`;
    };

    return scrollDirector.subscribeFrame((snap) => {
      const section = sectionRef.current;
      if (!section) return;

      const viewportH = Math.max(window.innerHeight, 1);
      const travel = Math.max(section.offsetHeight - viewportH, 1);
      const p = Math.min(Math.max(snap.scrollY / travel, 0), 1);

      // 1. Feixe vertical superior recolhe conforme entramos no túnel
      if (beamRef.current) {
        beamRef.current.style.opacity = Math.max(0, 1 - p * 4.2).toFixed(3);
      }

      // 2. Headline principal avança em direção à câmera (scale 1 -> 1.45) e libera o eixo Z
      if (heroTextRef.current) {
        if (p > 0.28) {
          heroTextRef.current.style.visibility = 'hidden';
          heroTextRef.current.style.opacity = '0';
        } else {
          const t = p / 0.28;
          const scale = 1 + Math.pow(t, 1.4) * 0.42;
          const ty = t * 48;
          const opacity = Math.max(0, 1 - Math.pow(t, 1.2));
          heroTextRef.current.style.visibility = 'visible';
          heroTextRef.current.style.opacity = opacity.toFixed(3);
          heroTextRef.current.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        }
      }

      // 3. Molduras Ópticas Concêntricas no Eixo Z (inspiradas em 04-bonanza-studios-mid.jpg!)
      projectFrame(frameOuterRef.current, p, 0.14, 0.86, 0.32, 3.2);
      projectFrame(frameInnerRef.current, p, 0.28, 0.96, 0.35, 3.6);

      // 4. Frases espaciais emergindo em sequência limpa (sem sobreposição temporal!)
      projectFrame(zStatement1Ref.current, p, 0.24, 0.53, 0.52, 3.4);
      projectFrame(zStatement2Ref.current, p, 0.57, 0.94, 0.68, 3.1);
    });
  }, []);

  return (
    <section
      ref={sectionRef}
      id={ACTS[0].id}
      aria-label="Abertura — Túnel Óptico da Ilha de Edição"
      className="relative h-[250vh] bg-[#08090C]"
    >
      <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden">
        {/* Matriz sutil de pontos de profundidade estilo Bonanza Studios + perspectiva de chão */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(rgba(232, 80, 40, 0.28) 1px, transparent 1px), radial-gradient(rgba(56, 189, 248, 0.16) 1px, transparent 1px)',
            backgroundSize: '24px 24px, 48px 48px',
            backgroundPosition: '0 0, 12px 12px',
            maskImage: 'radial-gradient(ellipse 68% 62% at 50% 42%, black 10%, transparent 78%)',
            WebkitMaskImage: 'radial-gradient(ellipse 68% 62% at 50% 42%, black 10%, transparent 78%)',
          }}
        />

        {/* Feixe luminoso vertical alimentando o totem de metal líquido no topo (Bonanza Hero) */}
        <div
          ref={beamRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[34vh] w-[140px] flex justify-center"
        >
          <div className="h-full w-[2px] bg-gradient-to-b from-[#FF8A4C] via-[#E85028] to-transparent shadow-[0_0_32px_8px_rgba(232,80,40,0.45)]" />
          <div className="h-full w-[44px] -ml-[22px] bg-gradient-to-b from-[#38BDF8]/18 via-[#E85028]/12 to-transparent blur-xl" />
        </div>

        {/* Linhas arquiteturais finas com cruzetas `+` nos cantos (Team Cafeteria) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 sm:inset-x-12 lg:inset-x-20 top-20 bottom-20 border-x border-[#F2F0EA]/[0.05]"
        >
          <span className="absolute -top-2 -left-[4.5px] font-mono-tech text-[11px] text-[#F2F0EA]/25">+</span>
          <span className="absolute -top-2 -right-[4.5px] font-mono-tech text-[11px] text-[#F2F0EA]/25">+</span>
          <span className="absolute -bottom-2 -left-[4.5px] font-mono-tech text-[11px] text-[#F2F0EA]/25">+</span>
          <span className="absolute -bottom-2 -right-[4.5px] font-mono-tech text-[11px] text-[#F2F0EA]/25">+</span>
        </div>

        {/* MOLDURA Z #1 (Portal Quadrado Luminoso Âmbar-Cobre — inspirado em 04-bonanza-studios-mid.jpg) */}
        <div
          ref={frameOuterRef}
          aria-hidden="true"
          style={{ visibility: 'hidden', opacity: 0 }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-15 h-[420px] w-[420px] rounded-[36px] border-2 border-[#FF7A3D]/85 shadow-[0_0_50px_rgba(232,80,40,0.35),inset_0_0_40px_rgba(232,80,40,0.22)] will-change-transform"
        />

        {/* MOLDURA Z #2 (Anel Óptico Ciano Interno — inspirado em 04-bonanza-studios-mid.jpg) */}
        <div
          ref={frameInnerRef}
          aria-hidden="true"
          style={{ visibility: 'hidden', opacity: 0 }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-15 h-[290px] w-[290px] rounded-full border border-dashed border-[#7DD3FC]/75 shadow-[0_0_40px_rgba(56,189,248,0.25)] will-change-transform"
        />

        {/* Tese Centralizada Escultural abaixo do Totem de Metal Líquido (Frame Zero) */}
        <div
          ref={heroTextRef}
          className="relative z-20 mx-auto mt-[34vh] max-w-[920px] px-5 text-center will-change-transform"
        >
          {!webglActive && (
            <div className="mx-auto -mt-36 mb-8 h-28 w-28 rounded-3xl bg-gradient-to-br from-[#dce5f5] via-[#1a1d26] to-[#e85028] shadow-2xl" />
          )}

          <h1
            className="font-display font-semibold tracking-[-0.04em] text-[#F2F0EA] leading-[0.98]"
            style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.85rem)' }}
          >
            Da ilha de edição ao{' '}
            <span className="font-editorial-italic font-normal text-[#E85028] pr-1">
              chão de fábrica.
            </span>
          </h1>

          <p
            className="mx-auto mt-4 max-w-[36ch] font-display font-normal text-[#F2F0EA]/78 leading-[1.16]"
            style={{ fontSize: 'clamp(1.15rem, 2vw, 1.68rem)' }}
          >
            Uma prática de um homem só que corta o ruído, constrói a máquina e coloca sistemas reais em produção.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono-tech text-[11px] text-[#F2F0EA]/48">
            <span>// 15 anos de montagem</span>
            <span className="text-[#E85028]">•</span>
            <span>Next.js &amp; Sistemas Offline</span>
            <span className="text-[#38BDF8]">•</span>
            <span>Pipelines Python &amp; RPA</span>
          </div>
        </div>

        {/* Quadro Z #1 dentro do túnel */}
        <div
          ref={zStatement1Ref}
          aria-hidden="true"
          style={{ visibility: 'hidden', opacity: 0 }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 w-[84vw] max-w-[620px] text-center will-change-transform"
        >
          <span className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#7DD3FC] block mb-3">
            // 01 · A FÍSICA DO CORTE SECO
          </span>
          <p
            className="font-display font-semibold text-[#F2F0EA] leading-[1.02]"
            style={{ fontSize: 'clamp(1.85rem, 3.8vw, 3.35rem)' }}
          >
            Sem slides de consultoria. Sem mockups falsos.{' '}
            <span className="font-editorial-italic text-[#FF7A3D]">Código rodando na veia.</span>
          </p>
        </div>

        {/* Quadro Z #2 abrindo para o Ato II */}
        <div
          ref={zStatement2Ref}
          aria-hidden="true"
          style={{ visibility: 'hidden', opacity: 0 }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 w-[84vw] max-w-[680px] text-center will-change-transform"
        >
          <span className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#34D399] block mb-3">
            // 02 · PROVA EM PRODUÇÃO
          </span>
          <p
            className="font-display font-semibold text-[#F2F0EA] leading-[1.0]"
            style={{ fontSize: 'clamp(2.1rem, 4.3vw, 3.8rem)' }}
          >
            Teste os três sistemas{' '}
            <span className="font-editorial-italic text-[#F2F0EA]/85">ao vivo agora.</span>
          </p>
        </div>
      </div>
    </section>
  );
}
