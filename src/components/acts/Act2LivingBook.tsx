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

const CHAPTER_THEMES = [
  {
    fileTab: 'dora-mes.tsx',
    bg: '#151010',
    ink: '#F2F0EA',
    muted: 'rgba(242, 240, 234, 0.66)',
    subtle: 'rgba(242, 240, 234, 0.36)',
    border: 'rgba(232, 80, 40, 0.32)',
    accent: '#E85028',
    halo: 'rgba(232, 80, 40, 0.08)',
  },
  {
    fileTab: 'santos-prep.py',
    bg: '#0D1522',
    ink: '#F2F0EA',
    muted: 'rgba(242, 240, 234, 0.68)',
    subtle: 'rgba(242, 240, 234, 0.38)',
    border: 'rgba(56, 189, 248, 0.32)',
    accent: '#38BDF8',
    halo: 'rgba(56, 189, 248, 0.09)',
  },
  {
    fileTab: 'use-azevedo.ts',
    bg: '#EAE4D7',
    ink: '#111318',
    muted: 'rgba(17, 19, 24, 0.72)',
    subtle: 'rgba(17, 19, 24, 0.44)',
    border: 'rgba(17, 19, 24, 0.16)',
    accent: '#C8431F',
    halo: 'rgba(52, 211, 153, 0.08)',
  },
] as const;

/**
 * Ato II · Fusão Cirúrgica de `07-aonnoy-sengupta-mid.jpg` + `Stay22`:
 * - Cabeçalho com contraste tipográfico sans + Instrument Serif Italic ("Sistemas *em campo.*").
 * - Esquerda: Lâminas físicas sobrepostas (Stay22) com numeração editorial numerada linha a linha (1..5).
 * - Direita: Janela arquitetural de arquivo por abas (`dora-mes.tsx`, `santos-prep.py`, `use-azevedo.ts`)
 *   com `// live preview` interno, leader lines ortogonais sem cruzamento e barra de status inferior.
 */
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
        if (rect.top <= viewportH * 0.45) {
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
          Math.max((viewportH * 0.88 - nextRect.top) / (viewportH * 0.66), 0),
          1
        );

        const scale = 1 - coverProgress * 0.048;
        const ty = -coverProgress * 22;
        const bright = 1 - coverProgress * 0.34;

        lamina.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, ${ty.toFixed(1)}px, 0)`;
        lamina.style.filter = `brightness(${bright.toFixed(3)})`;
      }
    });
  }, [cases.length, onLaminaTurn]);

  const handleSelectChapter = (idx: number) => {
    setActiveIndex(idx);
    activeIndexRef.current = idx;
    const slot = slotRefs.current[idx];
    if (slot) {
      scrollDirector.scrollToElement(slot, { offset: -84 });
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
  const stageAccent = activeIndex === 1 ? '#38BDF8' : activeIndex === 2 ? '#34D399' : '#E85028';

  return (
    <section
      id={ACTS[1].id}
      aria-label="Sistemas em Produção"
      className="relative bg-[#0A0B0E] pt-24 pb-36 overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 72% 45%, ${activeStageTheme.halo} 0%, rgba(10,11,14,0) 62%)`,
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-14">
        {/* Cabeçalho Editorial estilo Aonnoy Sengupta */}
        <div className="mb-14 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#F2F0EA]/10 pb-7">
          <div>
            <span className="font-mono-tech text-[11px] text-[#F2F0EA]/44 block mb-2">
              // sistemas em produção real
            </span>
            <h2
              className="font-display font-semibold tracking-[-0.04em] text-[#F2F0EA] leading-[0.98]"
              style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.85rem)' }}
            >
              Prova técnica{' '}
              <span className="font-editorial-italic font-normal text-[#E85028]">
                em campo.
              </span>
            </h2>
          </div>
          <span className="font-mono-tech text-[11px] text-[#F2F0EA]/44">
            // um simulador vivo por projeto
          </span>
        </div>

        {/* DESKTOP */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-10">
          {/* Esquerda (5 cols): Livro Animado de Lâminas numeradas linha a linha */}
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
                  className={idx < cases.length - 1 ? 'min-h-[94vh] pb-16' : 'min-h-[78vh]'}
                >
                  <article
                    ref={(el) => {
                      laminaRefs.current[idx] = el;
                    }}
                    style={{
                      zIndex: 10 + idx,
                      backgroundColor: theme.bg,
                      color: theme.ink,
                      border: `1px solid ${theme.border}`,
                    }}
                    className="sticky top-[84px] rounded-[12px] p-8 xl:p-9 shadow-[0_-24px_60px_rgba(0,0,0,0.75)] will-change-transform origin-top"
                  >
                    {/* Linha 1: // resultado */}
                    <div className="grid grid-cols-[22px_1fr] gap-2 items-baseline">
                      <span className="font-mono-tech text-[11px]" style={{ color: theme.subtle }}>
                        1
                      </span>
                      <span className="font-mono-tech text-[11px]" style={{ color: theme.accent }}>
                        // {item.meta.toLowerCase()}
                      </span>
                    </div>

                    {/* Linha 2: Headline escultural */}
                    <div className="mt-3 grid grid-cols-[22px_1fr] gap-2 items-baseline">
                      <span className="font-mono-tech text-[11px]" style={{ color: theme.subtle }}>
                        2
                      </span>
                      <h3
                        className="font-display text-[25px] xl:text-[28px] font-semibold tracking-[-0.03em] leading-[1.08]"
                        style={{ color: theme.ink }}
                      >
                        {item.title}
                      </h3>
                    </div>

                    {/* Linha 3: Gargalo */}
                    <div className="mt-5 grid grid-cols-[22px_1fr] gap-2 items-baseline">
                      <span className="font-mono-tech text-[11px]" style={{ color: theme.subtle }}>
                        3
                      </span>
                      <p className="text-[14.5px] leading-[1.66]" style={{ color: theme.muted }}>
                        {item.bottleneck}
                      </p>
                    </div>

                    {/* Linha 4: O Corte */}
                    <div className="mt-4 grid grid-cols-[22px_1fr] gap-2 items-baseline">
                      <span className="font-mono-tech text-[11px]" style={{ color: theme.subtle }}>
                        4
                      </span>
                      <p
                        className="text-[14.5px] font-medium leading-[1.64] pl-3.5"
                        style={{
                          color: theme.ink,
                          borderLeft: `2px solid ${theme.accent}`,
                        }}
                      >
                        {item.cut}
                      </p>
                    </div>

                    {/* Linha 5: Metadados estruturados estilo Aonnoy */}
                    <div className="mt-6 grid grid-cols-[22px_1fr] gap-2 items-baseline font-mono-tech text-[11.5px]">
                      <span style={{ color: theme.subtle }}>5</span>
                      <div className="space-y-1">
                        <div className="flex gap-4">
                          <span style={{ color: theme.subtle }} className="w-12">stack</span>
                          <span style={{ color: theme.ink }} className="font-medium">
                            {item.stack.join(', ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Linha 6: Botões pílula refinados */}
                    <div className="mt-7 grid grid-cols-[22px_1fr] gap-2 items-center">
                      <span className="font-mono-tech text-[11px]" style={{ color: theme.subtle }}>
                        6
                      </span>
                      <div className="flex flex-wrap items-center gap-4">
                        <a
                          href={item.primaryLink.href}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            border: `1px solid ${theme.border}`,
                            color: theme.ink,
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium hover:opacity-75 transition-opacity"
                        >
                          <span>{item.primaryLink.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href={item.caseLink.href}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: theme.muted }}
                          className="inline-flex items-center gap-1 font-mono-tech text-xs hover:opacity-100"
                        >
                          <span>{item.caseLink.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>

          {/* Direita (7 cols): Janela Arquitetural por Abas estilo Aonnoy Sengupta (`Selected work`) */}
          <div className="lg:col-span-7">
            <div className="sticky top-[84px] overflow-hidden rounded-[12px] border border-[#F2F0EA]/10 bg-[#0D0F14] shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
              {/* Barra superior de abas de arquivos */}
              <div className="flex items-center border-b border-[#F2F0EA]/10 bg-[#0A0B0E]/60 overflow-x-auto">
                {cases.map((c, idx) => {
                  const active = idx === activeIndex;
                  const tabTheme = CHAPTER_THEMES[idx];
                  const dotColor = idx === 1 ? '#38BDF8' : idx === 2 ? '#34D399' : '#E85028';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectChapter(idx)}
                      className={`flex items-center gap-2.5 px-5 py-3.5 border-r border-[#F2F0EA]/8 font-mono-tech text-xs whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0D0F14] text-[#F2F0EA]'
                          : 'text-[#F2F0EA]/40 hover:text-[#F2F0EA]/75'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: active ? dotColor : 'transparent', border: active ? 'none' : '1px solid rgba(242,240,234,0.25)' }}
                      />
                      <span className="font-sans font-medium">
                        {c.id === 'dora-mes' ? 'Dora MES' : c.id === 'santos-prep' ? 'Santos PREP' : 'Use Azevedo'}
                      </span>
                      <span className="opacity-45">{tabTheme.fileTab}</span>
                    </button>
                  );
                })}
              </div>

              {/* Área interna `// preview ao vivo` */}
              <div className="p-6 xl:p-8">
                <div className="mb-3 flex items-center justify-between font-mono-tech text-[11px] text-[#F2F0EA]/40">
                  <span>// preview interativo em código real</span>
                  <span style={{ color: stageAccent }}>● ativo</span>
                </div>

                {/* Palco interno emoldurado com precisão */}
                <div
                  key={activeCase.id}
                  className="rounded-[10px] border border-[#F2F0EA]/[0.08] bg-[#08090C] p-5 xl:p-6"
                >
                  {renderSimulator(activeCase)}
                </div>

                {/* Canal Infográfico Dedicado de Leader Lines Ortogonais (Genomines — 0% cruzamento!) */}
                <div className="mt-3">
                  <svg
                    viewBox="0 0 600 46"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="h-10 w-full overflow-visible"
                  >
                    <circle cx="120" cy="4" r="3" fill={stageAccent} />
                    <path
                      d="M 120 4 L 120 23 L 40 23 L 40 42"
                      fill="none"
                      stroke={stageAccent}
                      strokeWidth="1.2"
                      strokeOpacity="0.8"
                    />
                    <circle cx="40" cy="42" r="2.5" fill="#0D0F14" stroke={stageAccent} strokeWidth="1.3" />

                    <circle cx="430" cy="4" r="3" fill={stageAccent} />
                    <path
                      d="M 430 4 L 430 23 L 342 23 L 342 42"
                      fill="none"
                      stroke={stageAccent}
                      strokeWidth="1.2"
                      strokeOpacity="0.8"
                    />
                    <circle cx="342" cy="42" r="2.5" fill="#0D0F14" stroke={stageAccent} strokeWidth="1.3" />
                  </svg>

                  <div className="grid grid-cols-2 gap-8 pt-1">
                    {activeCase.metrics.map((metric, idx) => (
                      <div key={metric.label} className={idx === 1 ? 'pl-3' : 'pl-2'}>
                        <div
                          className="font-display font-semibold tracking-[-0.04em] tabular-nums text-[#F2F0EA] leading-none"
                          style={{ fontSize: 'clamp(2.2rem, 3.6vw, 3.4rem)' }}
                        >
                          {metric.value}
                        </div>
                        <div
                          className="mt-1.5 font-mono-tech text-[10.5px] uppercase tracking-[0.14em]"
                          style={{ color: stageAccent }}
                        >
                          {metric.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Barra de status inferior estilo IDE (Aonnoy Sengupta) */}
              <div className="flex items-center justify-between border-t border-[#F2F0EA]/10 bg-[#0A0B0E]/70 px-6 py-3 font-mono-tech text-[11px] text-[#F2F0EA]/48">
                <span>main · {activeStageTheme.fileTab}</span>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums text-[#F2F0EA]/80">0{activeIndex + 1} / 03</span>
                  <div className="h-[2px] w-16 bg-[#F2F0EA]/12 overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${((activeIndex + 1) / 3) * 100}%`,
                        backgroundColor: stageAccent,
                      }}
                    />
                  </div>
                  <span className="hidden sm:inline">role para o próximo sistema ↓</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE (< 1024px) */}
        <div className="flex flex-col gap-16 lg:hidden">
          {cases.map((item, idx) => {
            const theme = CHAPTER_THEMES[idx];
            return (
              <div key={item.id} id={`${item.id}-mobile`} className="flex flex-col gap-4">
                <article
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.ink,
                    border: `1px solid ${theme.border}`,
                  }}
                  className="rounded-[12px] p-6 shadow-xl"
                >
                  <span className="font-mono-tech text-[11px]" style={{ color: theme.accent }}>
                    0{idx + 1} // {theme.fileTab}
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-semibold leading-tight">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.62]" style={{ color: theme.muted }}>
                    {item.bottleneck}
                  </p>
                  <p
                    className="mt-3 text-sm font-medium leading-[1.62] pl-3.5"
                    style={{ borderLeft: `2px solid ${theme.accent}` }}
                  >
                    {item.cut}
                  </p>
                </article>

                <div className="rounded-[10px] border border-[#F2F0EA]/10 bg-[#0D0F14] p-4">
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
