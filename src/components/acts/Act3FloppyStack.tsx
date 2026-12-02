import { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ACTS, SITE_MANIFEST } from '../../data/siteManifest';
import { FloppyStackScene, type ProjectedBounds } from '../../webgl/floppy/FloppyStackScene';
import { scrollDirector } from '../../core/scrollDirector';

interface Act3FloppyStackProps {
  tourDiskTick?: number;
  onDiskHover?: () => void;
  onDiskInspect?: () => void;
}

/**
 * Ato III · Torre Helicoidal 3D de Disquetes + Retículo Orbital de Rastreio (fiel a `09-luis-bizarro-og.jpg`!).
 * - Torre contínua atravessando a tela verticalmente no fundo negro profundo (#050608).
 * - Elipses orbitais tracejadas + colchetes de rastreio 2D projetados travando em tempo real sobre
 *   o disquete ativo na torre, com ficha técnica limpa na direita.
 */
export function Act3FloppyStack({
  tourDiskTick = 0,
  onDiskHover,
  onDiskInspect,
}: Act3FloppyStackProps) {
  const disks = SITE_MANIFEST.floppyLab.disks;
  const [activeIndex, setActiveIndex] = useState(0);
  const [webglReady, setWebglReady] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<FloppyStackScene | null>(null);
  const reticleBoxRef = useRef<HTMLDivElement | null>(null);
  const orbitRingRef = useRef<SVGGElement | null>(null);
  const connectorRef = useRef<SVGPathElement | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);
  const userPinnedRef = useRef(false);
  const lastTourTickRef = useRef(0);

  const selectDisk = useCallback(
    (idx: number, manual = true) => {
      const clamped = ((idx % disks.length) + disks.length) % disks.length;
      if (manual) userPinnedRef.current = true;
      setActiveIndex(clamped);
      sceneRef.current?.setActiveIndex(clamped);
      onDiskInspect?.();
    },
    [disks.length, onDiskInspect]
  );

  const handleBoundsUpdate = useCallback((b: ProjectedBounds) => {
    const box = reticleBoxRef.current;
    const orbit = orbitRingRef.current;
    const conn = connectorRef.current;
    const insp = inspectorRef.current;
    const vp = viewportRef.current;

    if (!b.visible || !vp) {
      if (box) box.style.opacity = '0';
      if (orbit) orbit.style.opacity = '0';
      if (conn) conn.style.opacity = '0';
      return;
    }

    if (box) {
      box.style.opacity = '1';
      box.style.transform = `translate3d(${b.left.toFixed(1)}px, ${b.top.toFixed(1)}px, 0)`;
      box.style.width = `${b.width.toFixed(1)}px`;
      box.style.height = `${b.height.toFixed(1)}px`;
    }

    if (orbit) {
      orbit.style.opacity = '1';
      orbit.setAttribute('transform', `translate(${b.cx.toFixed(1)}, ${b.cy.toFixed(1)})`);
    }

    if (conn && insp && window.innerWidth >= 1024) {
      const vRect = vp.getBoundingClientRect();
      const iRect = insp.getBoundingClientRect();
      const startX = b.left + b.width;
      const startY = b.cy;
      const endX = iRect.left - vRect.left - 10;
      const endY = iRect.top - vRect.top + 16;

      if (startX < endX - 12) {
        const midX = startX + (endX - startX) * 0.5;
        conn.style.opacity = '0.7';
        conn.setAttribute(
          'd',
          `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${midX.toFixed(1)} ${startY.toFixed(1)} L ${midX.toFixed(1)} ${endY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`
        );
      } else {
        conn.style.opacity = '0';
      }
    }
  }, []);

  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return;

    const stackScene = new FloppyStackScene({
      onSelectDisk: (idx) => {
        userPinnedRef.current = true;
        setActiveIndex(idx);
        onDiskInspect?.();
      },
      onHoverDisk: (idx) => {
        if (idx !== null) onDiskHover?.();
      },
      onBoundsUpdate: handleBoundsUpdate,
    });

    sceneRef.current = stackScene;
    const mounted = stackScene.mount(container, disks);
    setWebglReady(mounted);

    return () => {
      stackScene.dispose();
      sceneRef.current = null;
    };
  }, [disks, onDiskHover, onDiskInspect, handleBoundsUpdate]);

  useEffect(() => {
    let lastScrollIdx = 0;
    return scrollDirector.subscribeFrame(() => {
      const section = sectionRef.current;
      if (!section || userPinnedRef.current) return;

      const rect = section.getBoundingClientRect();
      const viewportH = Math.max(window.innerHeight, 1);
      if (rect.top > viewportH * 0.25 || rect.bottom < viewportH * 0.4) return;

      const scrollable = Math.max(section.offsetHeight - viewportH, 1);
      const localProgress = Math.min(Math.max(-rect.top / scrollable, 0), 0.999);
      const idx = Math.floor(localProgress * disks.length);

      if (idx !== lastScrollIdx) {
        lastScrollIdx = idx;
        setActiveIndex(idx);
        sceneRef.current?.setActiveIndex(idx);
        onDiskInspect?.();
      }
    });
  }, [disks.length, onDiskInspect]);

  useEffect(() => {
    if (tourDiskTick === 0 || tourDiskTick === lastTourTickRef.current) return;
    lastTourTickRef.current = tourDiskTick;
    userPinnedRef.current = false;

    selectDisk(1, false);
    const t1 = window.setTimeout(() => selectDisk(2, false), 3000);
    return () => window.clearTimeout(t1);
  }, [tourDiskTick, selectDisk]);

  const activeDisk = disks[activeIndex];

  return (
    <section
      ref={sectionRef}
      id={ACTS[2].id}
      aria-label="Torre de Disquetes 3,5 polegadas do Laboratório"
      className="relative h-[280vh] bg-[#050608]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Canvas 3D Full-Bleed da Torre de Disquetes */}
        <div ref={viewportRef} className="absolute inset-0 z-10 h-full w-full" />

        {/* OVERLAY TRACKER 2D ESTILO `09-luis-bizarro-og.jpg`: Elipses Orbitais Tracejadas + Retículo `[ ]` */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          <g ref={orbitRingRef} style={{ opacity: 0 }}>
            <ellipse
              cx="0"
              cy="0"
              rx="255"
              ry="195"
              transform="rotate(-18)"
              fill="none"
              stroke="rgba(242,240,234,0.16)"
              strokeWidth="1"
              strokeDasharray="3 6"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="295"
              ry="225"
              transform="rotate(14)"
              fill="none"
              stroke="rgba(242,240,234,0.09)"
              strokeWidth="1"
              strokeDasharray="2 8"
            />
          </g>

          <path
            ref={connectorRef}
            fill="none"
            stroke={activeDisk.accentColor}
            strokeWidth="1"
            style={{ opacity: 0 }}
          />
        </svg>

        {/* Caixa de Rastreio 2D com cantoneiras finas travando sobre o disquete ativo na torre */}
        <div
          ref={reticleBoxRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute left-0 top-0 z-20 border border-[#F2F0EA]/22 will-change-transform"
        >
          <span className="absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-[#F2F0EA]" />
          <span className="absolute -top-1 -right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-[#F2F0EA]" />
          <span className="absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#F2F0EA]" />
          <span className="absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#F2F0EA]" />
          <span className="absolute -top-5 left-0 font-mono-tech text-[10px] tracking-wider text-[#F2F0EA] whitespace-nowrap">
            {activeDisk.serial} · {activeDisk.discipline}
          </span>
        </div>

        {!webglReady && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="w-64 aspect-[90/94] bg-[#181a20] p-4 shadow-2xl rotate-[-6deg]">
              <div className="h-14 w-32 bg-[#e2e8f2] mx-auto" />
              <div className="mt-8 bg-[#EAE4D6] p-3 text-[#121419]">
                <div className="font-mono-tech text-[10px] font-bold">{activeDisk.diskNumber}</div>
                <div className="font-display text-lg font-extrabold mt-1">{activeDisk.title}</div>
              </div>
            </div>
          </div>
        )}

        {/* Interface Periférica Minimalista estilo `bizar.ro` */}
        <div className="pointer-events-none relative z-30 mx-auto flex h-full w-full max-w-[1480px] flex-col justify-between px-5 pt-20 pb-24 sm:px-10 lg:px-14">
          {/* Topo esquerdo discreto */}
          <div className="max-w-[340px]">
            <span className="font-mono-tech text-[11px] text-[#F2F0EA]/44 block mb-1.5">
              // arquivo magnético p&amp;d
            </span>
            <h2
              className="font-display font-semibold tracking-[-0.03em] leading-[1.0] text-[#F2F0EA]"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.6rem)' }}
            >
              Torre de{' '}
              <span className="font-editorial-italic font-normal text-[#E85028]">
                código aberto.
              </span>
            </h2>
          </div>

          {/* Direita: Ficha Flutuante em Espaço Limpo */}
          <div className="flex justify-end my-auto">
            <div
              ref={inspectorRef}
              className="pointer-events-auto max-w-[350px] xl:max-w-[380px] rounded-[10px] bg-[#0B0D12]/82 backdrop-blur-md border border-[#F2F0EA]/12 p-6"
            >
              <div className="flex items-center justify-between font-mono-tech text-[10.5px]">
                <span style={{ color: activeDisk.accentColor }}>{activeDisk.diskNumber}</span>
                <span className="text-[#F2F0EA]/48">{activeDisk.status}</span>
              </div>

              <h3 className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em] leading-[1.06] text-[#F2F0EA]">
                {activeDisk.title}
              </h3>

              <p className="mt-3 text-[14px] leading-[1.62] text-[#F2F0EA]/68">
                {activeDisk.summary}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5 font-mono-tech text-[10px]">
                {activeDisk.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded px-2 py-0.5 text-[#F2F0EA]/78 bg-[#F2F0EA]/[0.06]"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-[#F2F0EA]/10 flex items-center justify-between">
                <a
                  href={activeDisk.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[#F2F0EA] hover:text-[#E85028] transition-colors"
                >
                  <span>{SITE_MANIFEST.floppyLab.repoHandle}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>

                <div className="flex items-center gap-1.5">
                  {disks.map((d, idx) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => selectDisk(idx)}
                      aria-label={`Selecionar ${d.title}`}
                      className="p-1 cursor-pointer"
                    >
                      <span
                        className="block h-2 w-2 rounded-full transition-transform"
                        style={{
                          backgroundColor: idx === activeIndex ? d.accentColor : 'rgba(242,240,234,0.22)',
                          transform: idx === activeIndex ? 'scale(1.3)' : 'scale(1)',
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Canto inferior esquerdo minimalista igual ao rodapé do bizar.ro */}
          <div className="max-w-[340px] text-xs leading-[1.55] text-[#F2F0EA]/40">
            Arraste horizontalmente ou verticalmente para orbitar a torre de disquetes 3,5&quot;, ou clique direto em uma mídia.
          </div>
        </div>
      </div>
    </section>
  );
}
