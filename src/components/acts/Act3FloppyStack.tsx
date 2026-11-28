import { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ACTS, SITE_MANIFEST } from '../../data/siteManifest';
import { FloppyStackScene, type ProjectedReticle } from '../../webgl/floppy/FloppyStackScene';
import { scrollDirector } from '../../core/scrollDirector';

interface Act3FloppyStackProps {
  tourDiskTick?: number;
  onDiskHover?: () => void;
  onDiskInspect?: () => void;
}

/**
 * Ato III · Pilha Física Irregular Full-Bleed de 6 Disquetes 3,5" (Sem Caixas, Zero Colisão Texto/3D).
 * - Os 6 disquetes ficam na metade centro-esquerda da tela; a ficha técnica flutua limpa no terço direito
 *   (`lg:w-[360px]`), conectada ao pino lateral direito do disquete por um fio ortogonal dinâmico
 *   que NUNCA cruza por cima de nenhuma etiqueta nem de nenhum parágrafo!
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
  const trackerLineRef = useRef<SVGPathElement | null>(null);
  const trackerDotRef = useRef<SVGCircleElement | null>(null);
  const inspectorAnchorRef = useRef<HTMLDivElement | null>(null);
  const userPinnedRef = useRef(false);
  const lastTourTickRef = useRef(0);

  const selectDisk = useCallback(
    (idx: number, manual = true) => {
      const clamped = (idx + disks.length) % disks.length;
      if (manual) userPinnedRef.current = true;
      setActiveIndex(clamped);
      sceneRef.current?.setActiveIndex(clamped);
      onDiskInspect?.();
    },
    [disks.length, onDiskInspect]
  );

  const handleReticleUpdate = useCallback((pos: ProjectedReticle) => {
    const line = trackerLineRef.current;
    const dot = trackerDotRef.current;
    const anchor = inspectorAnchorRef.current;
    const viewport = viewportRef.current;
    if (!line || !dot || !anchor || !viewport || window.innerWidth < 1024 || !pos.visible) {
      if (line) line.style.opacity = '0';
      if (dot) dot.style.opacity = '0';
      return;
    }

    const vRect = viewport.getBoundingClientRect();
    const aRect = anchor.getBoundingClientRect();
    const tx = aRect.left - vRect.left - 12;
    const ty = aRect.top - vRect.top + 14;

    // Só desenha a linha se o pino 3D estiver à esquerda da ficha (evita linha cruzando o texto durante rotação)
    if (pos.x >= tx - 16) {
      line.style.opacity = '0';
      dot.style.opacity = '0';
      return;
    }

    const elbowX = pos.x + (tx - pos.x) * 0.55;
    line.style.opacity = '0.65';
    dot.style.opacity = '1';
    dot.setAttribute('cx', pos.x.toFixed(1));
    dot.setAttribute('cy', pos.y.toFixed(1));
    line.setAttribute(
      'd',
      `M ${pos.x.toFixed(1)} ${pos.y.toFixed(1)} L ${elbowX.toFixed(1)} ${pos.y.toFixed(1)} L ${elbowX.toFixed(1)} ${ty.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`
    );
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
      onReticleUpdate: handleReticleUpdate,
    });

    sceneRef.current = stackScene;
    const mounted = stackScene.mount(container, disks);
    setWebglReady(mounted);

    return () => {
      stackScene.dispose();
      sceneRef.current = null;
    };
  }, [disks, onDiskHover, onDiskInspect, handleReticleUpdate]);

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
      aria-label="Arquivo Magnético de Disquetes 3,5 polegadas"
      className="relative h-[260vh] bg-[#0A0B0E]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Halo cromático dinâmico acompanhando a cor da disciplina do disquete ativo! */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 42% 54%, ${activeDisk.accentColor}1c 0%, rgba(20,26,38,0.28) 34%, rgba(10,11,14,0) 68%)`,
          }}
        />

        {/* Palco 3D Full-Bleed */}
        <div ref={viewportRef} className="absolute inset-0 z-10 h-full w-full" />

        {/* Tracker SVG Ortogonal Sem Colisão */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          <path
            ref={trackerLineRef}
            fill="none"
            stroke={activeDisk.accentColor}
            strokeWidth="1.2"
            style={{ opacity: 0 }}
          />
          <circle
            ref={trackerDotRef}
            r="3.5"
            fill="#0A0B0E"
            stroke={activeDisk.accentColor}
            strokeWidth="1.5"
            style={{ opacity: 0 }}
          />
        </svg>

        {!webglReady && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="w-64 aspect-[90/94] bg-[#181a20] p-4 shadow-2xl rotate-[-4deg]">
              <div className="h-14 w-32 bg-[#e2e8f2] mx-auto" />
              <div className="mt-8 bg-[#EAE4D6] p-3 text-[#121419]">
                <div className="font-mono-tech text-[10px] font-bold">{activeDisk.diskNumber}</div>
                <div className="font-display text-lg font-extrabold mt-1">{activeDisk.title}</div>
              </div>
            </div>
          </div>
        )}

        {/* Layout Assimétrico de 3 Zonas Limpas (Topo-Esq, Base-Esq, Centro-Direita) */}
        <div className="pointer-events-none relative z-30 mx-auto flex h-full w-full max-w-[1480px] flex-col justify-between px-5 pt-20 pb-9 sm:px-10 lg:px-14">
          <div className="max-w-[380px]">
            <h2
              className="font-display font-extrabold leading-[0.94] text-[#F2F0EA]"
              style={{ fontSize: 'clamp(1.9rem, 3.3vw, 3.1rem)' }}
            >
              {SITE_MANIFEST.floppyLab.heading}
            </h2>
            <p className="mt-2.5 max-w-[34ch] text-[14px] leading-[1.58] text-[#F2F0EA]/56">
              Seis discos físicos empilhados sob gravidade real. Clique em qualquer disco da pilha ou arraste para girar.
            </p>
          </div>

          {/* Ficha flutuante reservada estritamente à coluna direita em desktop (zero sobreposição com o 3D!) */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between my-auto">
            <div className="hidden lg:block" />

            <div
              ref={inspectorAnchorRef}
              className="pointer-events-auto lg:w-[350px] xl:w-[380px] pl-5"
              style={{ borderLeft: `2px solid ${activeDisk.accentColor}` }}
            >
              <div
                className="font-mono-tech text-[11px] uppercase tracking-[0.16em]"
                style={{ color: activeDisk.accentColor }}
              >
                {activeDisk.diskNumber} · {activeDisk.status}
              </div>

              <h3 className="mt-2 font-display text-2xl xl:text-3xl font-extrabold leading-[1.03] text-[#F2F0EA]">
                {activeDisk.title}
              </h3>

              <p className="mt-3.5 text-[14.5px] leading-[1.64] text-[#F2F0EA]/72">
                {activeDisk.summary}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 font-mono-tech text-[10.5px]">
                {activeDisk.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2 py-0.5 text-[#F2F0EA]/80"
                    style={{ backgroundColor: 'rgba(242,240,234,0.06)' }}
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-6">
                <a
                  href={activeDisk.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-medium text-[#F2F0EA] pb-0.5 transition-colors hover:opacity-80"
                  style={{ borderBottom: `1px solid ${activeDisk.accentColor}` }}
                >
                  <span>Abrir código ({SITE_MANIFEST.floppyLab.repoHandle})</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Barra Inferior Horizontal de Seleção dos 6 Disquetes (zero colisão com a pilha 3D!) */}
          <nav
            aria-label="Selecionar disquete na pilha"
            className="pointer-events-auto flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#F2F0EA]/12 pt-4"
          >
            {disks.map((disk, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={disk.id}
                  type="button"
                  onClick={() => selectDisk(idx)}
                  className={`flex items-center gap-2 text-left transition-all cursor-pointer ${
                    selected
                      ? 'text-[#F2F0EA]'
                      : 'text-[#F2F0EA]/42 hover:text-[#F2F0EA]/85'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: selected ? disk.accentColor : 'rgba(242,240,234,0.22)',
                    }}
                  />
                  <span className="font-mono-tech text-[10.5px] opacity-65">0{idx + 1}</span>
                  <span className="font-display text-sm font-bold tracking-tight">
                    {disk.title}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </section>
  );
}
