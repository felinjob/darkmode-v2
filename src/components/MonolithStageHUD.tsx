import { useState } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import {
  MONOLITH_FACES,
  computeKineticText,
  type MonolithFaceId,
  type MonolithFaceQuickItem,
  type MorphStage,
} from '../core/monolithPhysics';
import { formatSkyCoordinates, type SkyObserver } from '../core/celestialCatalog';
import type { CelestialSkyStats } from '../webgl/MonolithEngine';

export interface HudSnapshot {
  morphStage: MorphStage;
  textMorph: number;
  cohesion: number;
  agitation: number;
  spinSpeed: number;
  textVisibility: number;
  rotationRad: number;
  rotationXRad: number;
  activeFaceIndex: number;
  entropy: number;
  subBass: number;
  phaseTick: number;
}

interface MonolithStageHUDProps {
  hud: HudSnapshot;
  observer: SkyObserver;
  skyStats: CelestialSkyStats;
  onSelectFace: (faceIndex: number) => void;
  onMenuHoverChange: (hovered: boolean) => void;
  onWakeStage: () => void;
  onOpenSection: (faceId: MonolithFaceId) => void;
  onOpenQuickItem: (faceId: MonolithFaceId, item: MonolithFaceQuickItem) => void;
}

export function MonolithStageHUD({
  hud,
  observer,
  skyStats,
  onSelectFace,
  onMenuHoverChange,
  onWakeStage,
  onOpenSection,
  onOpenQuickItem,
}: MonolithStageHUDProps) {
  const [hoveredFaceIndex, setHoveredFaceIndex] = useState<number | null>(null);

  const isOpeningText = hud.morphStage === 'text';

  // Hovering any item on the right-side rail previews that window's mini-summary in the top-left
  // and expands its accordion submenu smoothly under the cursor.
  const displayedFaceIndex =
    hoveredFaceIndex !== null ? hoveredFaceIndex : hud.activeFaceIndex;
  const displayedFace = MONOLITH_FACES[displayedFaceIndex] ?? MONOLITH_FACES[0];

  const effectiveVisibility =
    hoveredFaceIndex !== null ? 1 : hud.textVisibility;

  const kineticHeadline = computeKineticText(
    displayedFace.poeticHeadline,
    effectiveVisibility,
    hud.phaseTick,
  );
  const kineticFragment = computeKineticText(
    displayedFace.poeticFragment,
    effectiveVisibility,
    hud.phaseTick + 3,
  );

  const textBlockOpacity = isOpeningText
    ? 0
    : hoveredFaceIndex !== null
      ? 1
      : Math.max(0.06, Math.min(1, effectiveVisibility));

  const kickerColorClass =
    hud.agitation > 0.45 ? 'text-[#F5A623]' : 'text-[#E85028]';

  const coordText = formatSkyCoordinates(observer.latDeg, observer.lonDeg);
  const constellationsText = skyStats.featuredConstellations.slice(0, 3).join(' · ');

  const handleEnterItem = (index: number) => {
    setHoveredFaceIndex(index);
    onMenuHoverChange(true);
    onSelectFace(index);
  };

  const handleLeaveRail = () => {
    setHoveredFaceIndex(null);
    onMenuHoverChange(false);
  };

  // Pure unobstructed opening state: crisp luminous white particle typography on pitch black
  if (isOpeningText) {
    return (
      <div className="fixed inset-0 z-10 pointer-events-none select-none">
        <h1 className="sr-only">darkmode.id — Felipe Teles, Software, Dados e Mapa Celeste</h1>

        {/* Minimal Contact-Only Bottom Bar */}
        <footer className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100vw-2rem)] max-w-[560px] flex items-center justify-between gap-4 px-4 py-2.5 bg-[#0C0C0F] border border-[#F2F0EA]/14 pointer-events-auto">
          <button
            type="button"
            onClick={onWakeStage}
            className="font-mono text-[11px] text-[#F2F0EA]/72 hover:text-[#F2F0EA] transition-colors cursor-pointer whitespace-nowrap"
          >
            Mova o cursor para revelar o céu
          </button>

          <button
            type="button"
            onClick={() => onOpenSection('contato')}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F2F0EA] text-[#050506] text-xs font-display font-semibold hover:bg-[#E85028] hover:text-[#F2F0EA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Contato</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </footer>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Top-Left Mini Summary of the Active / Hovered Menu Window */}
      <section
        aria-label="Resumo da janela ativa"
        className="absolute top-20 left-5 right-5 md:right-auto md:top-24 md:left-10 md:max-w-[315px] xl:max-w-[340px] transition-opacity duration-300"
        style={{ opacity: textBlockOpacity }}
      >
        <p
          className={`font-mono text-[11px] sm:text-xs tracking-wide tabular-nums mb-1.5 transition-colors ${kickerColorClass}`}
        >
          {`0${displayedFace.index + 1} · ${displayedFace.stratumTitle} · ${displayedFace.cardinal}`}
        </p>

        <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-bold leading-[1.06] tracking-tight text-[#F2F0EA]">
          {kineticHeadline}
        </h1>

        <p className="mt-2 sm:mt-3 text-xs sm:text-sm leading-relaxed text-[#F2F0EA]/74 tracking-[0.01em] max-w-xs sm:max-w-sm">
          {kineticFragment}
        </p>

        {/* Crisp mini-summary list of what lives inside this menu window */}
        {effectiveVisibility > 0.42 && (
          <ul className="hidden sm:block mt-4 pt-3 border-t border-[#F2F0EA]/12 space-y-1.5">
            {displayedFace.miniHighlights.map((line) => (
              <li
                key={line}
                className="font-mono text-[11px] leading-snug text-[#F2F0EA]/62 flex items-start gap-2"
              >
                <span className="text-[#E85028] shrink-0" aria-hidden="true">
                  —
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Quiet Live Celestial Sky Readout (real coordinates & visible constellations overhead right now) */}
        {effectiveVisibility > 0.42 && (
          <p className="hidden md:block mt-4 pt-3 border-t border-[#F2F0EA]/10 font-mono text-[10px] tracking-wide text-[#F2F0EA]/48 tabular-nums">
            <span className="text-[#E85028]">
              {observer.isLiveGps ? 'CÉU AO VIVO' : observer.label.toUpperCase()}
            </span>
            {` · ${coordText}`}
            {constellationsText ? ` · ${constellationsText}` : ''}
          </p>
        )}
      </section>

      {/* Quiet Void Hint when cursor hasn't sculpted the celestial map yet */}
      {hud.morphStage === 'void' && hoveredFaceIndex === null && (
        <div
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 pointer-events-none transition-opacity duration-500"
        >
          <p className="font-mono text-xs text-[#F2F0EA]/58 whitespace-nowrap">
            Continue movendo o cursor para condensar o mapa celeste
          </p>
        </div>
      )}

      {/* Right-Side Mouse-Responsive Hover Menu Rail (submenus expand fluidly on hover/focus) */}
      <nav
        aria-label="Menu lateral interativo"
        onMouseLeave={handleLeaveRail}
        className="hidden md:flex flex-col items-end gap-2 absolute top-24 right-10 pointer-events-auto w-[256px]"
      >
        {MONOLITH_FACES.map((face) => {
          const isHovered = hoveredFaceIndex === face.index;
          const isAligned = hud.activeFaceIndex === face.index;

          return (
            <div
              key={face.id}
              onMouseEnter={() => handleEnterItem(face.index)}
              className="w-full flex flex-col items-end"
            >
              <button
                type="button"
                onClick={() => onOpenSection(face.id)}
                onFocus={() => handleEnterItem(face.index)}
                aria-expanded={isHovered}
                className={`w-full group flex items-center justify-between gap-3 px-4 py-2.5 border transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  isHovered
                    ? 'bg-[#F2F0EA] text-[#050506] border-[#F2F0EA] translate-x-0'
                    : isAligned
                      ? 'bg-[#101015] text-[#F2F0EA] border-[#E85028]/75 translate-x-0'
                      : 'bg-[#0B0B0E]/95 text-[#F2F0EA]/78 border-[#F2F0EA]/16 hover:border-[#F2F0EA]/55 translate-x-1.5'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isHovered
                        ? 'text-[#C93312]'
                        : isAligned
                          ? 'text-[#E85028]'
                          : 'text-[#F2F0EA]/45'
                    }`}
                  >
                    0{face.index + 1}
                  </span>
                  <span className="font-display text-sm font-semibold tracking-tight truncate">
                    {face.navLabel}
                  </span>
                </span>
                <ArrowUpRight
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                    isHovered
                      ? 'text-[#050506]'
                      : isAligned
                        ? 'text-[#E85028]'
                        : 'text-[#F2F0EA]/45'
                  }`}
                  aria-hidden="true"
                />
              </button>

              {/* Smooth Accordion Submenu — expands ONLY when hovered or focused */}
              <div
                className={`w-full grid transition-all duration-250 ease-out ${
                  isHovered
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="w-full bg-[#0C0C0F] border-x border-b border-[#F2F0EA]/20 divide-y divide-[#F2F0EA]/10">
                    {face.quickItems.map((item) =>
                      item.href ? (
                        <a
                          key={item.label}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs text-[#F2F0EA]/84 hover:bg-[#17171D] hover:text-[#F2F0EA] transition-colors"
                        >
                          <span className="font-medium truncate">{item.label}</span>
                          <span className="font-mono text-[10px] text-[#E85028] shrink-0">
                            {item.meta} ↗
                          </span>
                        </a>
                      ) : (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => onOpenQuickItem(face.id, item)}
                          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs text-[#F2F0EA]/84 hover:bg-[#17171D] hover:text-[#F2F0EA] transition-colors cursor-pointer"
                        >
                          <span className="font-medium truncate">{item.label}</span>
                          <span className="font-mono text-[10px] text-[#F2F0EA]/55 shrink-0">
                            {item.meta}
                          </span>
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Minimal Bottom Bar — Strictly Contact Only */}
      <footer
        aria-label="Contato direto"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100vw-2rem)] max-w-[600px] bg-[#0D0D11] border border-[#F2F0EA]/16 px-4 py-2.5 flex items-center justify-between gap-4 pointer-events-auto"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-[11px] text-[#E85028] shrink-0">CONTATO</span>
          <div className="hidden sm:flex items-center gap-3 text-xs font-mono text-[#F2F0EA]/62">
            <a
              href="https://github.com/felinjob"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F2F0EA] transition-colors whitespace-nowrap"
            >
              GitHub ↗
            </a>
            <a
              href="https://www.linkedin.com/in/felinjob/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F2F0EA] transition-colors whitespace-nowrap"
            >
              LinkedIn ↗
            </a>
            <a
              href="https://wa.me/5521975659408?text=Ol%C3%A1%20Felipe%2C%20vi%20seu%20site%20no%20darkmode.id%20e%20gostaria%20de%20conversar."
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F2F0EA] transition-colors whitespace-nowrap"
            >
              WhatsApp ↗
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenSection('contato')}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#F2F0EA] text-[#050506] text-xs font-display font-semibold hover:bg-[#E85028] hover:text-[#F2F0EA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Enviar Mensagem</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
}
