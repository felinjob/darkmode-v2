import { ArrowLeft, LocateFixed, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import { formatSkyCoordinates, type SkyObserver } from '../core/celestialCatalog';

export type ActiveView = 'monolith' | 'projetos' | 'lab' | 'sobre' | 'contato';

interface TopBarProps {
  activeView: ActiveView;
  hasLightboxOpen: boolean;
  onSelectView: (view: ActiveView) => void;
  onReturnHome: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  observer: SkyObserver;
  gpsStatus: 'idle' | 'locating' | 'locked' | 'denied';
  onRequestLocation: () => void;
}

const MOBILE_NAV_ITEMS: ReadonlyArray<{ id: ActiveView; label: string }> = [
  { id: 'monolith', label: 'Início · Mapa Celeste' },
  { id: 'projetos', label: '01 · Projetos' },
  { id: 'lab', label: '02 · Lab & GitHub' },
  { id: 'sobre', label: '03 · Sobre & Stack' },
  { id: 'contato', label: '04 · Contato' },
];

export function TopBar({
  activeView,
  hasLightboxOpen,
  onSelectView,
  onReturnHome,
  audioEnabled,
  onToggleAudio,
  observer,
  gpsStatus,
  onRequestLocation,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isInsideSection = activeView !== 'monolith' || hasLightboxOpen;

  const handleSelect = (view: ActiveView) => {
    onSelectView(view);
    setMobileMenuOpen(false);
  };

  const coordText = formatSkyCoordinates(observer.latDeg, observer.lonDeg);
  const gpsLabel =
    gpsStatus === 'locating'
      ? 'Localizando...'
      : observer.isLiveGps
        ? coordText
        : 'Meu Céu (GPS)';

  return (
    <header className="fixed top-0 left-0 right-0 z-30 bg-[#050506]/95 border-b border-[#F2F0EA]/10">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-4">
        {/* Left Zone: Brand wordmark + effortless Return Home control when inside any menu */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => {
              onReturnHome();
              setMobileMenuOpen(false);
            }}
            className="flex items-baseline gap-2.5 group whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-display text-xl font-extrabold tracking-tight text-[#F2F0EA] group-hover:text-[#E85028] transition-colors">
              darkmode<span className="text-[#E85028]">.</span>id
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#F2F0EA]/48">
              Felipe Teles // Software &amp; Dados
            </span>
          </button>

          {isInsideSection && (
            <button
              type="button"
              onClick={() => {
                onReturnHome();
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-[#111114] border border-[#F2F0EA]/24 text-[#F2F0EA] hover:bg-[#F2F0EA] hover:text-[#050506] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Voltar ao Início</span>
            </button>
          )}
        </div>

        {/* Right Zone: Live GPS Sky Sync + Audio synthesis toggle + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRequestLocation}
            title={
              observer.isLiveGps
                ? `Mapa celeste sincronizado com sua posição (${coordText})`
                : 'Sincronizar o mapa celeste com sua localização exata'
            }
            className={`hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-mono tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              observer.isLiveGps
                ? 'bg-[#121216] text-[#F2F0EA] border-[#E85028]/70 hover:border-[#F2F0EA]'
                : 'bg-transparent text-[#F2F0EA]/82 border-[#F2F0EA]/20 hover:border-[#E85028] hover:text-[#F2F0EA]'
            }`}
          >
            <LocateFixed
              className={`w-3.5 h-3.5 shrink-0 ${
                observer.isLiveGps ? 'text-[#E85028]' : 'text-[#F2F0EA]/65'
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums">{gpsLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioEnabled}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              audioEnabled
                ? 'bg-[#F2F0EA] text-[#050506] border-[#F2F0EA] hover:bg-[#E85028] hover:text-[#F2F0EA] hover:border-[#E85028]'
                : 'bg-transparent text-[#F2F0EA] border-[#F2F0EA]/24 hover:border-[#F2F0EA] hover:bg-[#F2F0EA] hover:text-[#050506]'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{audioEnabled ? 'Silenciar' : 'Ativar Som'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 border border-[#F2F0EA]/22 text-[#F2F0EA] hover:bg-[#F2F0EA] hover:text-[#050506] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile drawer (replaces side rail on narrow phones) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navegação mobile"
          className="md:hidden bg-[#0A0A0D] border-t border-[#F2F0EA]/12 px-5 py-4 flex flex-col gap-1"
        >
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left py-2.5 px-2 text-base font-display font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                  isActive ? 'text-[#E85028]' : 'text-[#F2F0EA]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && <span className="text-xs font-mono">Ativo</span>}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onRequestLocation();
              setMobileMenuOpen(false);
            }}
            className="mt-2 w-full flex items-center justify-between py-2.5 px-2 border-t border-[#F2F0EA]/12 font-mono text-xs text-[#E85028] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
              {observer.isLiveGps ? `Céu sincronizado · ${coordText}` : 'Sincronizar Mapa Celeste (GPS)'}
            </span>
          </button>
        </nav>
      )}
    </header>
  );
}
