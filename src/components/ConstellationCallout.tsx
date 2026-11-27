import { computeCalloutLayout, type HoveredConstellationHit } from '../core/celestialCatalog';

interface ConstellationCalloutProps {
  hit: HoveredConstellationHit;
  viewportWidth: number;
  viewportHeight: number;
}

/**
 * Technical SVG leader-line + dark obsidian astronomical callout card anchored directly
 * to the hovered constellation's projected 3D star coordinates on the Celestial Globe.
 */
export function ConstellationCallout({
  hit,
  viewportWidth,
  viewportHeight,
}: ConstellationCalloutProps) {
  const layout = computeCalloutLayout(hit.anchorX, hit.anchorY, viewportWidth, viewportHeight);

  const linePath = `M ${hit.anchorX.toFixed(1)} ${hit.anchorY.toFixed(1)} L ${layout.elbowX.toFixed(1)} ${layout.elbowY.toFixed(1)} L ${layout.endX.toFixed(1)} ${layout.endY.toFixed(1)}`;
  const altRounded = Math.round(hit.altDeg);
  const horizonText = hit.aboveHorizon
    ? `ACIMA DO HORIZONTE · +${altRounded}°`
    : `HEMISFÉRIO OPOSTO · ${altRounded}°`;

  return (
    <div
      data-testid="constellation-callout"
      data-constellation-id={hit.meta.id}
      className="fixed inset-0 z-30 pointer-events-none select-none"
      aria-live="polite"
    >
      {/* Precision SVG Leader Line & Target Star Reticle */}
      <svg
        width={viewportWidth}
        height={viewportHeight}
        viewBox={`0 0 ${viewportWidth} ${viewportHeight}`}
        className="fixed inset-0 overflow-visible"
        aria-hidden="true"
      >
        {/* Outer precision target ring locked onto the constellation anchor star */}
        <circle
          cx={hit.anchorX}
          cy={hit.anchorY}
          r={12}
          fill="none"
          stroke="#E85028"
          strokeWidth={1.15}
          strokeDasharray="3 3"
          opacity={0.95}
        />
        <circle
          cx={hit.anchorX}
          cy={hit.anchorY}
          r={3.2}
          fill="#F2F0EA"
          stroke="#E85028"
          strokeWidth={1.4}
        />

        {/* Crisp elbow leader line connecting constellation to info card */}
        <path
          d={linePath}
          fill="none"
          stroke="#E85028"
          strokeWidth={1.35}
          strokeLinecap="square"
          strokeLinejoin="miter"
          opacity={0.98}
        />

        {/* Terminal node tick where the line meets the card border */}
        <circle cx={layout.endX} cy={layout.endY} r={2.8} fill="#E85028" />
      </svg>

      {/* Architectural Constellation Telemetry Card */}
      <aside
        style={{
          left: `${layout.cardLeft}px`,
          top: `${layout.cardTop}px`,
          width: `${layout.cardWidth}px`,
        }}
        className="fixed bg-[#09090D]/96 backdrop-blur-md border border-[#F2F0EA]/30 px-4 py-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.85)]"
      >
        {/* Accent top edge rule */}
        <div
          aria-hidden="true"
          className={`absolute top-0 h-[2px] w-16 bg-[#E85028] ${
            layout.side === 'right' ? 'left-0' : 'right-0'
          }`}
        />

        <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider uppercase">
          <span className="text-[#E85028] font-medium">{hit.meta.latinName}</span>
          <span className="text-[#F2F0EA]/70 tabular-nums">{horizonText}</span>
        </div>

        <h2 className="mt-1 font-display text-lg font-bold tracking-tight text-[#F2F0EA] leading-tight">
          {hit.meta.name}
        </h2>

        <p className="mt-1.5 text-xs leading-relaxed text-[#F2F0EA]/88">
          {hit.meta.fact}
        </p>

        <div className="mt-2.5 pt-2 border-t border-[#F2F0EA]/16 flex items-center justify-between gap-2 font-mono text-[10px] text-[#F2F0EA]/70 tabular-nums">
          <span className="truncate">α {hit.meta.alphaStar}</span>
          <span className="shrink-0 text-[#F2F0EA]/90">{hit.meta.distanceLy}</span>
        </div>
      </aside>
    </div>
  );
}
