import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ACTS, SITE_MANIFEST, type LivingBookCase } from '../../data/siteManifest';
import { scrollDirector } from '../../core/scrollDirector';
import { DoraMesLiveStage } from '../live-uis/DoraMesLiveStage';
import { SantosPrepLiveStage } from '../live-uis/SantosPrepLiveStage';
import { UseAzevedoLiveStage } from '../live-uis/UseAzevedoLiveStage';

interface Act2LivingBookProps {
  tourSimulatorTicks: {
    dora: number;
    santos: number;
    azevedo: number;
  };
  onLaminaTurn?: () => void;
  onSimulatorAudio?: (cue: 'wifi-down' | 'wifi-sync' | 'click' | 'parser-tick' | 'detent') => void;
}

/**
 * Paleta Tátil de Cartão 300g por Capítulo (inspirada em Stay22 + MacMillan Studio + Autópsia p.13):
 * - Capítulo 01 (Dora MES): Terracota-Obsidiana Escura (#181110) + Cobre Vermelhão (#E85028)
 * - Capítulo 02 (Santos PREP): Azul-Prússia Arquivo (#0D1624) + Ciano Técnico (#38BDF8)
 * - Capítulo 03 (Use Azevedo): Papel Osso Quente (#EAE4D7) com tinta preta editorial (#111318) e Cobre (#C8431F)!
 *
 * ZERO LINHAS CRUZANDO TEXTO: As leader lines ortogonais SVG operam exclusivamente no canal
 * infográfico dedicado de 44px entre a base do instrumento vivo e os números de impacto!
 */
const CHAPTER_THEMES = [
  {
    bg: '#171110',
    ink: '#F2F0EA',
    muted: 'rgba(242, 240, 234, 0.66)',
    subtle: 'rgba(242, 240, 234, 0.42)',
    accent: '#E85028',
    topBar: '#E85028',
    halo: 'rgba(232, 80, 40, 0.08)',
  },
  {
    bg: '#0D1624',
    ink: '#F2F0EA',
    muted: 'rgba(242, 240, 234, 0.68)',
    subtle: 'rgba(242, 240, 234, 0.45)',
    accent: '#38BDF8',
    topBar: '#38BDF8',
    halo: 'rgba(56, 189, 248, 0.09)',
  },
  {
    bg: '#EAE4D7',
    ink: '#111318',
    muted: 'rgba(17, 19, 24, 0.74)',
    subtle: 'rgba(17, 19, 24, 0.50)',
    accent: '#C8431F',
    topBar: '#C8431F',
    halo: 'rgba(52, 211, 153, 0.08)',
  },
] as const;

export function Act2LivingBook({
  tourSimulatorTicks,
  onLaminaTurn,
  onSimulatorAudio,
}: Act2LivingBookProps) {
  const cases = SITE_MANIFEST.livingBookCases;
  const [activeIndex, setActiveIndex] = useState(0);

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const laminaRefs = useRef<(HTMLElement | null)[]>([]);
  const activeIndexRef = useRef(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return scrollDirector.subscribeFrame(() => {
      if (window.innerWidth < 1024) return;

      const viewportH = Math.max(window.innerHeight, 1);
      let nextActive = 0;

      for (let i = 0; i < cases.length; i++) {
        const slot = slotRefs.current[i];
        if (!slot) continue;
        const rect = slot.getBoundingClientRect();
        if (rect.top <= viewportH * 0.46) {
          nextActive = i;
        }
      }

      if (nextActive !== activeIndexRef.current) {
        activeIndexRef.current = nextActive;
        setActiveIndex(nextActive);
        onLaminaTurn?.();
      }

      if (reducedMotion) return;

      for (let i = 0; i < cases.length; i++) {
        const lamina = laminaRefs.current[i];
        const nextSlot = slotRefs.current[i + 1];
        if (!lamina) continue;

        if (!nextSlot) {
          lamina.style.transform = 'scale(1) translate3d(0, 0, 0)';
          lamina.style.filter = 'brightness(1)';
          continue;
        }

        const nextRect = nextSlot.getBoundingClientRect();
        const coverProgress = Math.min(
          Math.max((viewportH * 0.90 - nextRect.top) / (viewportH * 0.68), 0),
          1
        );

        const scale = 1 - coverProgress * 0.05;
        const ty = -coverProgress * 24;
        const rot = (i % 2 === 0 ? -1 : 1) * coverProgress * 0.8;
        const bright = 1 - coverProgress * 0.32;

        lamina.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
        lamina.style.filter = `brightness(${bright.toFixed(3)})`;
      }
    });
  }, [cases.length, onLaminaTurn]);

  const handleSelectChapter = (idx: number) => {
    setActiveIndex(idx);
    activeIndexRef.current = idx;
    const slot = slotRefs.current[idx];
    if (slot) {
      scrollDirector.scrollToElement(slot, { offset: -92 });
    }
  };

  const renderSimulator = (item: LivingBookCase) => {
    if (item.simulator === 'sim-offline-queue') {
      return (
        <DoraMesLiveStage
          tourTriggerTick={tourSimulatorTicks.dora}
          onAudioCue={onSimulatorAudio}
        />
      );
    }
    if (item.simulator === 'sim-pdf-parser') {
      return (
        <SantosPrepLiveStage
          tourTriggerTick={tourSimulatorTicks.santos}
          onAudioCue={onSimulatorAudio}
        />
      );
    }
    return (
      <UseAzevedoLiveStage
        tourTriggerTick={tourSimulatorTicks.azevedo}
        onAudioCue={onSimulatorAudio}
      />
    );
  };

  const activeCase = cases[activeIndex];
  const activeStageTheme = CHAPTER_THEMES[activeIndex];
  // No monitor escuro à direita usamos o acento luminoso correspondente
  const stageAccent = activeIndex === 1 ? '#38BDF8' : activeIndex === 2 ? '#34D399' : '#E85028';

  return (
    <section
      id={ACTS[1].id}
      aria-label="Sistemas em Produção"
      className="relative bg-[#0A0B0E] pt-12 pb-36 overflow-x-clip"
    >
      {/* Luz ambiente dinâmica do capítulo ativo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 72% 45%, ${activeStageTheme.halo} 0%, rgba(10,11,14,0) 60%)`,
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16">
        {/* DESKTOP: Lâminas Físicas Color-Coded Empilháveis (Esq) + Instrumento Vivo Sem Cruzamento de Linhas (Dir) */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-12">
          {/* Esquerda (Cols 1–5): Livro Animado com contraste real de folhas físicas (Terracota -> Cobalto -> Papel Osso!) */}
          <div className="lg:col-span-5 relative">
            {cases.map((item, idx) => {
              const theme = CHAPTER_THEMES[idx];
              return (
                <div
                  key={item.id}
                  id={item.id}
                  ref={(el) => {
                    slotRefs.current[idx] = el;
                  }}
                  className={idx < cases.length - 1 ? 'min-h-[96vh] pb-16' : 'min-h-[80vh]'}
                >
                  <article
                    ref={(el) => {
                      laminaRefs.current[idx] = el;
                    }}
                    style={{
                      zIndex: 10 + idx,
                      backgroundColor: theme.bg,
                      color: theme.ink,
                      borderTop: `4px solid ${theme.topBar}`,
                    }}
                    className="sticky top-[88px] p-8 xl:p-10 shadow-[0_-26px_60px_rgba(0,0,0,0.72)] will-change-transform origin-top"
                  >
                    <div className="flex items-baseline justify-between">
                      <span
                        className="font-display font-extrabold tabular-nums leading-none"
                        style={{
                          fontSize: 'clamp(2.8rem, 3.8vw, 4rem)',
                          color: theme.accent,
                        }}
                      >
                        0{idx + 1}
                      </span>
                      <span
                        className="font-mono-tech text-[10.5px] tracking-wider text-right"
                        style={{ color: theme.subtle }}
                      >
                        {item.meta}
                      </span>
                    </div>

                    <h3
                      className="mt-5 font-display text-[27px] xl:text-[31px] font-extrabold leading-[1.04]"
                      style={{ color: theme.ink }}
                    >
                      {item.title}
                    </h3>

                    <p
                      className="mt-5 text-[15px] leading-[1.66]"
                      style={{ color: theme.muted }}
                    >
                      {item.bottleneck}
                    </p>

                    <p
                      className="mt-4 text-[15px] font-medium leading-[1.65] pl-4"
                      style={{
                        color: theme.ink,
                        borderLeft: `2px solid ${theme.accent}`,
                      }}
                    >
                      {item.cut}
                    </p>

                    <div
                      className="mt-6 flex flex-wrap gap-x-2.5 gap-y-1 font-mono-tech text-[11px]"
                      style={{ color: theme.subtle }}
                    >
                      {item.stack.map((tech, tIdx) => (
                        <span key={tech}>
                          {tIdx > 0 && '· '}
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div
                      className="mt-8 flex flex-wrap items-center gap-7 pt-5 font-mono-tech text-xs"
                      style={{ borderTop: `1px solid ${theme.subtle}33` }}
                    >
                      <a
                        href={item.primaryLink.href}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: theme.accent }}
                        className="inline-flex items-center gap-1.5 font-semibold hover:opacity-75 transition-opacity"
                      >
                        <span>{item.primaryLink.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={item.caseLink.href}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: theme.muted }}
                        className="inline-flex items-center gap-1.5 hover:opacity-100 transition-opacity"
                      >
                        <span>{item.caseLink.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>

          {/* Direita (Cols 7–12): Bancada de Código Viva + Canal Infográfico Dedicado (0% linhas sobre texto!) */}
          <div className="lg:col-start-7 lg:col-span-6 lg:mt-8">
            <div className="sticky top-[96px] relative pt-4 pb-6 pl-4">
              {/* Barra seletora cromática */}
              <div className="flex items-center justify-between gap-4 pb-5 hairline-b">
                <div className="flex items-center gap-6 font-mono-tech text-xs">
                  {cases.map((c, idx) => {
                    const active = idx === activeIndex;
                    const tabColor = idx === 1 ? '#38BDF8' : idx === 2 ? '#34D399' : '#E85028';
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectChapter(idx)}
                        style={{
                          borderBottom: active ? `2px solid ${tabColor}` : '2px solid transparent',
                          color: active ? '#F2F0EA' : 'rgba(242,240,234,0.40)',
                        }}
                        className="pb-1.5 transition-colors cursor-pointer"
                      >
                        0{idx + 1} · {c.id === 'dora-mes' ? 'Dora MES' : c.id === 'santos-prep' ? 'Santos PREP' : 'Use Azevedo'}
                      </button>
                    );
                  })}
                </div>
                <span
                  className="font-mono-tech text-[10px] tracking-widest uppercase"
                  style={{ color: stageAccent }}
                >
                  CÓDIGO VIVO
                </span>
              </div>

              {/* Corpo do Simulador Vivo (totalmente limpo, zero linhas passando por cima!) */}
              <div key={activeCase.id} className="my-7">
                {renderSimulator(activeCase)}
              </div>

              {/* CANAL INFOGRÁFICO DEDICADO DE LEADER LINES ORTOGONAIS (Estilo Genomines — Zero Cruzamento!) */}
              <div className="mt-4 pt-2">
                <svg
                  viewBox="0 0 600 54"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="h-12 w-full overflow-visible"
                >
                  {/* Pino e Chamada Ortogonal Esquerda -> Métrica 01 */}
                  <circle cx="110" cy="4" r="3.5" fill={stageAccent} />
                  <path
                    d="M 110 4 L 110 26 L 44 26 L 44 50"
                    fill="none"
                    stroke={stageAccent}
                    strokeWidth="1.3"
                    strokeOpacity="0.85"
                  />
                  <circle cx="44" cy="50" r="2.8" fill="#0A0B0E" stroke={stageAccent} strokeWidth="1.4" />

                  {/* Pino e Chamada Ortogonal Direita -> Métrica 02 (estritamente à direita, impossível cruzar!) */}
                  <circle cx="420" cy="4" r="3.5" fill={stageAccent} />
                  <path
                    d="M 420 4 L 420 26 L 348 26 L 348 50"
                    fill="none"
                    stroke={stageAccent}
                    strokeWidth="1.3"
                    strokeOpacity="0.85"
                  />
                  <circle cx="348" cy="50" r="2.8" fill="#0A0B0E" stroke={stageAccent} strokeWidth="1.4" />
                </svg>

                <div className="grid grid-cols-2 gap-8 pt-2">
                  {activeCase.metrics.map((metric, idx) => (
                    <div key={metric.label} className={idx === 1 ? 'pl-4' : 'pl-2'}>
                      <div
                        className="font-display font-extrabold tabular-nums text-[#F2F0EA] leading-[0.9]"
                        style={{ fontSize: 'clamp(2.6rem, 4.2vw, 4.2rem)' }}
                      >
                        {metric.value}
                      </div>
                      <div
                        className="mt-2 font-mono-tech text-[11px] uppercase tracking-[0.14em]"
                        style={{ color: stageAccent }}
                      >
                        {metric.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE (< 1024px) */}
        <div className="flex flex-col gap-20 lg:hidden">
          {cases.map((item, idx) => {
            const theme = CHAPTER_THEMES[idx];
            return (
              <div key={item.id} id={`${item.id}-mobile`} className="flex flex-col gap-6">
                <article
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.ink,
                    borderTop: `4px solid ${theme.topBar}`,
                  }}
                  className="p-6 shadow-xl"
                >
                  <span
                    className="font-display text-4xl font-extrabold tabular-nums"
                    style={{ color: theme.accent }}
                  >
                    0{idx + 1}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight">
                    {item.title}
                  </h3>
                  <p className="mt-4 text-[15px] leading-[1.62]" style={{ color: theme.muted }}>
                    {item.bottleneck}
                  </p>
                  <p
                    className="mt-3 text-[15px] font-medium leading-[1.62] pl-3.5"
                    style={{ borderLeft: `2px solid ${theme.accent}` }}
                  >
                    {item.cut}
                  </p>
                </article>

                <div className="pl-2">
                  {renderSimulator(item)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
