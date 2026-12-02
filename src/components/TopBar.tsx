import { useEffect, useRef } from 'react';
import { Play, Square, Volume2, VolumeX, ArrowUpRight } from 'lucide-react';
import { ACTS, SITE_MANIFEST } from '../data/siteManifest';
import { scrollDirector } from '../core/scrollDirector';

interface TopBarProps {
  activeAct: number;
  isTourRunning: boolean;
  isSoundEnabled: boolean;
  onToggleTour: () => void;
  onToggleSound: () => void;
  onJumpContact: () => void;
}

const DOCK_ITEMS = [
  { act: 1, id: 'ato-1', label: 'Abertura' },
  { act: 2, id: 'ato-2', label: 'Sistemas' },
  { act: 3, id: 'ato-3', label: 'Laboratório' },
  { act: 4, id: 'ato-4', label: 'Autor' },
];

/**
 * Arquitetura Dupla de Navegação (extraída das capturas de Aonnoy Sengupta + Bonanza Studios):
 * 1. Topo Ultra-Limpo: Fio de progresso cobre de 2px colado no topo absoluto da janela (Aonnoy) +
 *    marca discreta à esquerda e timecode/status real à direita (mix-blend-difference para funcionar
 *    tanto sobre os atos escuros quanto sobre o Ato IV em papel osso claro!).
 * 2. Dock Flutuante Inferior em Vidro Fumê (Bonanza Studios): pílula central arredondada com
 *    navegação direta, Modo Diretor 45s, Foley e botão laranja vivo de Contato.
 */
export function TopBar({
  activeAct,
  isTourRunning,
  isSoundEnabled,
  onToggleTour,
  onToggleSound,
  onJumpContact,
}: TopBarProps) {
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const timecodeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    return scrollDirector.subscribeFrame((snap) => {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${snap.progress.toFixed(4)})`;
      }
      if (timecodeRef.current) {
        const totalFrames = Math.round(snap.progress * 45 * 24);
        const secs = Math.floor(totalFrames / 24);
        const frames = totalFrames % 24;
        timecodeRef.current.textContent = `00:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
      }
    });
  }, []);

  const currentActDef = ACTS[activeAct - 1] ?? ACTS[0];
  const isLightAct = activeAct === 4;

  return (
    <>
      {/* 1. Fio de corte superior de 2px (estilo Aonnoy Sengupta) */}
      <div className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-white/8 pointer-events-none">
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[#E85028]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Cabeçalho periférico sem barra pesada */}
      <header
        className={`pointer-events-none fixed top-0 left-0 right-0 z-40 transition-colors duration-500 ${
          isLightAct ? 'text-[#111318]' : 'text-[#F2F0EA]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between px-5 sm:px-10 lg:px-14">
          <a
            href="#ato-1"
            onClick={(e) => {
              e.preventDefault();
              scrollDirector.scrollToElement('ato-1', { offset: 0 });
            }}
            className="pointer-events-auto group flex items-center gap-2.5 text-sm tracking-tight focus:outline-none"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-[#E85028] transition-transform duration-300 group-hover:scale-125" />
            <span className="font-mono-tech font-medium text-[13px] tracking-tight">
              /*dm*/ {SITE_MANIFEST.brand.domain}
            </span>
          </a>

          <div className="hidden sm:flex items-center gap-3 font-mono-tech text-[11px] opacity-70">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#34D399]" />
            <span className="lowercase">rio de janeiro, br</span>
            <span className="opacity-35">·</span>
            <span className="uppercase">{currentActDef.code}</span>
            <span ref={timecodeRef} className="tabular-nums font-medium">
              00:00:00
            </span>
          </div>
        </div>
      </header>

      {/* 2. Dock Flutuante Inferior em Vidro Fumê (inspirado diretamente em Bonanza Studios) */}
      <nav
        aria-label="Navegação Principal e Controles"
        className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 max-w-[95vw]"
      >
        <div className="flex items-center gap-1 rounded-full bg-[#111318]/88 px-2 py-1.5 backdrop-blur-xl border border-[#F2F0EA]/12 shadow-[0_18px_50px_rgba(0,0,0,0.65)]">
          {/* Links dos Atos */}
          <div className="hidden md:flex items-center gap-0.5 pl-2 pr-1">
            {DOCK_ITEMS.map((item) => {
              const active = activeAct === item.act;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollDirector.scrollToElement(item.id, { offset: 0 })}
                  className={`rounded-full px-3 py-1.5 text-xs transition-all cursor-pointer ${
                    active
                      ? 'bg-[#F2F0EA]/12 text-[#F2F0EA] font-medium'
                      : 'text-[#F2F0EA]/58 hover:text-[#F2F0EA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <span className="hidden md:inline-block h-4 w-[1px] bg-[#F2F0EA]/12 mx-1" />

          {/* Botão Modo Diretor · 45s */}
          <button
            type="button"
            onClick={onToggleTour}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-tech text-[11px] transition-all cursor-pointer ${
              isTourRunning
                ? 'bg-[#F2F0EA] text-[#0A0B0E] font-semibold'
                : 'text-[#F2F0EA]/78 hover:text-[#F2F0EA] hover:bg-[#F2F0EA]/8'
            }`}
            title="Modo Diretor: corte guiado de 45 segundos (qualquer scroll ou Esc cancela)"
          >
            {isTourRunning ? (
              <Square className="h-2.5 w-2.5 fill-current" />
            ) : (
              <Play className="h-2.5 w-2.5 fill-current text-[#E85028]" />
            )}
            <span>{isTourRunning ? 'Parar (Esc)' : 'Tour 45s'}</span>
          </button>

          {/* Toggle Som Foley */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={isSoundEnabled}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono-tech text-[11px] transition-colors cursor-pointer ${
              isSoundEnabled
                ? 'text-[#34D399] bg-[#34D399]/10'
                : 'text-[#F2F0EA]/52 hover:text-[#F2F0EA]'
            }`}
            title="Ativar ou silenciar foley tátil"
          >
            {isSoundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isSoundEnabled ? 'Foley' : 'Mudo'}</span>
          </button>

          {/* Pílula CTA Laranja Cobre (estilo Inquire da Bonanza Studios) */}
          <button
            type="button"
            onClick={onJumpContact}
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#E85028] px-4 py-1.5 text-xs font-semibold text-[#0A0B0E] hover:bg-[#ff643b] transition-colors cursor-pointer"
          >
            <span>Contato</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </nav>
    </>
  );
}
