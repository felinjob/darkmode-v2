import { useState, type MouseEvent } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import {
  PORTFOLIO_WORKS,
  type PortfolioWork,
  type WorkCategory,
} from '../data/galleryData';

const CATEGORIES: readonly WorkCategory[] = [
  'Todos',
  'Sistema Industrial',
  'Dados & Web',
  'E-Commerce',
];

interface GalleryOverlayProps {
  onClose: () => void;
  onSelectWork: (work: PortfolioWork) => void;
}

interface WorkTileProps {
  work: PortfolioWork;
  featured?: boolean;
  onSelect: (work: PortfolioWork) => void;
}

function WorkTile({ work, featured, onSelect }: WorkTileProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ rx: -ny * 3.0, ry: nx * 3.0 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <button
      type="button"
      onClick={() => onSelect(work)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className={`group text-left flex flex-col bg-[#0E0E11] border border-[#F2F0EA]/14 hover:border-[#F2F0EA]/55 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E85028] ${
        featured ? 'md:col-span-2' : ''
      }`}
    >
      <div
        className={`relative w-full overflow-hidden bg-[#050506] ${
          featured ? 'aspect-[21/9]' : 'aspect-[16/10]'
        }`}
      >
        {!imgFailed ? (
          <img
            src={work.imageSrc}
            alt={work.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
              work.imageCropClass ?? ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#F2F0EA]">
            <span className="font-mono text-xs text-[#E85028] mb-2">{work.indexLabel}</span>
            <span className="font-display text-2xl font-bold">{work.title}</span>
          </div>
        )}
      </div>

      <div className="p-6 flex flex-col gap-5 flex-1 justify-between">
        <div>
          <div className="flex items-center justify-between gap-4 text-xs font-mono text-[#F2F0EA]/58 tabular-nums mb-2">
            <span>
              {work.indexLabel} · {work.category} · {work.location}
            </span>
            <span className="text-[#E85028]">{work.status}</span>
          </div>

          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F2F0EA] group-hover:text-[#E85028] transition-colors">
              {work.title}
            </h3>
            <ArrowUpRight
              className="w-5 h-5 shrink-0 text-[#F2F0EA]/48 group-hover:text-[#E85028] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              aria-hidden="true"
            />
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[#F2F0EA]/74">
            {work.subtitle}
          </p>

          {/* Production Metrics Strip */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#F2F0EA]/12 border border-[#F2F0EA]/12">
            {work.metrics.map((metric) => (
              <div key={metric.label} className="bg-[#09090B] px-3 py-2.5">
                <p className="font-display text-base sm:text-lg font-bold text-[#F2F0EA] tabular-nums">
                  {metric.value}
                </p>
                <p className="font-mono text-[10px] text-[#F2F0EA]/54 mt-0.5">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[#F2F0EA]/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#F2F0EA]/58">
          <span>{work.stack.join(' · ')}</span>
          <span className="text-[#F2F0EA]">Abrir estudo ↗</span>
        </div>
      </div>
    </button>
  );
}

export function GalleryOverlay({ onClose, onSelectWork }: GalleryOverlayProps) {
  const [activeCategory, setActiveCategory] = useState<WorkCategory>('Todos');

  const filteredWorks =
    activeCategory === 'Todos'
      ? PORTFOLIO_WORKS
      : PORTFOLIO_WORKS.filter((work) => work.category === activeCategory);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Projetos Principais — darkmode.id"
      className="fixed inset-0 top-16 z-20 bg-[#050506] concrete-grid-overlay overflow-y-auto"
    >
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#F2F0EA]/14">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#E85028] mb-2">
              01 · darkmode.id · 03 Sistemas em Uso Real
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F2F0EA]">
              Projetos desenhados e programados do zero para problemas reais.
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#F2F0EA]/25 text-[#F2F0EA] hover:bg-[#F2F0EA] hover:text-[#050506] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Voltar ao Início</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="py-6 flex flex-wrap items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Filtrar projetos por área"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#111114] border border-[#F2F0EA]/14"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#F2F0EA] text-[#050506]'
                      : 'text-[#F2F0EA]/68 hover:text-[#F2F0EA]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <p className="font-mono text-xs text-[#F2F0EA]/58 tabular-nums">
            {filteredWorks.length}{' '}
            {filteredWorks.length === 1 ? 'sistema em produção' : 'sistemas em produção'}
          </p>
        </div>

        {/* Asymmetric Editorial Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-12">
          {filteredWorks.map((work, idx) => (
            <WorkTile
              key={work.id}
              work={work}
              featured={activeCategory === 'Todos' && idx === 0}
              onSelect={onSelectWork}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
