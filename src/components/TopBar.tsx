import { useEffect, useRef } from 'react';
import { Play, Square, Volume2, VolumeX, ArrowDownRight } from 'lucide-react';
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

/**
 * Barra de comando fixa de 56px inspirada em mesa de edição + Apekon.
 * O progresso/timecode real da timeline (00:00 → 00:45) é atualizado diretamente via ref DOM
 * sem disparar re-renders no React.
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

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-[#0A0B0E]/82 backdrop-blur-md hairline-b">
      <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between px-4 sm:px-6 lg:px-10">
        {/* Esquerda: Marca e Autor */}
        <a
          href="#ato-1"
          onClick={(e) => {
            e.preventDefault();
            scrollDirector.scrollToElement('ato-1', { offset: 0 });
          }}
          className="group flex items-center gap-2.5 text-sm tracking-tight text-[#F2F0EA] focus:outline-none"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-[#E85028] transition-transform duration-300 group-hover:scale-125" />
          <span className="font-display font-bold text-[15px]">{SITE_MANIFEST.brand.domain}</span>
          <span className="hidden text-[#F2F0EA]/30 sm:inline">·</span>
          <span className="hidden text-[#F2F0EA]/64 sm:inline">{SITE_MANIFEST.brand.author}</span>
        </a>

        {/* Centro: Timecode funcional da timeline (Ato ativo + posição real em 24fps) */}
        <div
          aria-label="Posição atual na linha do tempo"
          className="hidden items-center gap-3 md:flex font-mono-tech text-[11px] tracking-wider text-[#F2F0EA]/64"
        >
          <span className="text-[#E85028]">{currentActDef.code}</span>
          <span className="text-[#F2F0EA]/25">/</span>
          <span className="uppercase">{currentActDef.title}</span>
          <span className="text-[#F2F0EA]/25">·</span>
          <span ref={timecodeRef} className="text-[#F2F0EA]/85">
            00:00:00
          </span>
        </div>

        {/* Direita: Controles táteis */}
        <nav aria-label="Comandos da Ilha de Edição" className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleTour}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-tech transition-colors cursor-pointer ${
              isTourRunning
                ? 'bg-[#E85028] text-[#0A0B0E] font-medium'
                : 'text-[#F2F0EA]/85 hover:text-[#F2F0EA] hairline-l pl-3'
            }`}
            title="Assistir corte automático de 45 segundos (qualquer scroll ou Esc cancela)"
          >
            {isTourRunning ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
            <span className="hidden sm:inline">
              {isTourRunning ? 'Parar Corte (Esc)' : 'Modo Diretor · 45s'}
            </span>
            <span className="sm:hidden">{isTourRunning ? 'Parar' : 'Tour 45s'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={isSoundEnabled}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-tech transition-colors cursor-pointer ${
              isSoundEnabled
                ? 'text-[#34D399]'
                : 'text-[#F2F0EA]/55 hover:text-[#F2F0EA]'
            }`}
            title="Ativar ou silenciar foley tátil (sempre inicia mudo)"
          >
            {isSoundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden lg:inline">{isSoundEnabled ? 'Som: Foley' : 'Som: Mudo'}</span>
          </button>

          <button
            type="button"
            onClick={onJumpContact}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#F2F0EA] hover:text-[#E85028] transition-colors hairline-l cursor-pointer"
          >
            <span>Contato</span>
            <ArrowDownRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      </div>

      {/* Linha de progresso física da timeline (1px cobre) */}
      <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-transparent overflow-hidden pointer-events-none">
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[#E85028]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
    </header>
  );
}
