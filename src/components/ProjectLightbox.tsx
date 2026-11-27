import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Radio, X } from 'lucide-react';
import { PORTFOLIO_WORKS, type PortfolioWork } from '../data/galleryData';

interface ProjectLightboxProps {
  work: PortfolioWork;
  onClose: () => void;
  onNavigateWork: (work: PortfolioWork) => void;
  onTuneMonolithStratum: (stratumIndex: number) => void;
}

export function ProjectLightbox({
  work,
  onClose,
  onNavigateWork,
  onTuneMonolithStratum,
}: ProjectLightboxProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const currentIdx = PORTFOLIO_WORKS.findIndex((item) => item.id === work.id);
  const prevWork =
    PORTFOLIO_WORKS[(currentIdx - 1 + PORTFOLIO_WORKS.length) % PORTFOLIO_WORKS.length];
  const nextWork = PORTFOLIO_WORKS[(currentIdx + 1) % PORTFOLIO_WORKS.length];

  useEffect(() => {
    setImgFailed(false);
    setPan({ x: 0, y: 0 });
  }, [work.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') onNavigateWork(nextWork);
      if (event.key === 'ArrowLeft') onNavigateWork(prevWork);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextWork, onClose, onNavigateWork, prevWork]);

  const handleStageMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setPan({ x: -nx * 14, y: -ny * 10 });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Estudo de caso ${work.title}`}
      className="fixed inset-0 z-40 bg-[#050506] text-[#F2F0EA] overflow-y-auto"
    >
      <div className="max-w-[1320px] mx-auto px-5 md:px-10 py-6 md:py-10 min-h-full flex flex-col">
        {/* Top Lightbox Controls */}
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#F2F0EA]/14">
          <div className="font-mono text-xs text-[#F2F0EA]/70 tabular-nums">
            {work.indexLabel} · {work.category} · {work.location} · {work.status}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#F2F0EA]/25 text-[#F2F0EA] hover:bg-[#F2F0EA] hover:text-[#050506] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Fechar (ESC)</span>
          </button>
        </div>

        {/* Full-bleed Kinetic Depth Stage */}
        <div
          onMouseMove={handleStageMove}
          onMouseLeave={() => setPan({ x: 0, y: 0 })}
          className="relative mt-8 w-full aspect-[16/9] max-h-[460px] overflow-hidden bg-[#0E0E11] border border-[#F2F0EA]/14"
        >
          {!imgFailed ? (
            <img
              src={work.imageSrc}
              alt={`${work.title} — vista editorial`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${
                  work.imageCropClass ? 1.24 : 1.08
                })`,
              }}
              className="w-full h-full object-cover transition-transform duration-300 ease-out"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center">
              <span className="font-mono text-xs text-[#E85028]">{work.indexLabel}</span>
              <p className="font-display text-3xl font-bold mt-2">{work.title}</p>
            </div>
          )}
        </div>

        {/* Real Production Metrics Grid */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#F2F0EA]/14 border border-[#F2F0EA]/14">
          {work.metrics.map((metric) => (
            <div key={metric.label} className="bg-[#0E0E11] px-5 py-4">
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#F2F0EA] tabular-nums">
                {metric.value}
              </p>
              <p className="font-mono text-xs text-[#F2F0EA]/58 mt-1">{metric.label}</p>
            </div>
          ))}
        </div>

        {/* Editorial Case Study Grid */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F2F0EA]">
              {work.title}
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#F2F0EA]/78 leading-relaxed max-w-2xl">
              {work.subtitle}
            </p>

            <div className="mt-8 space-y-6 max-w-2xl text-[15px] leading-relaxed text-[#F2F0EA]/84">
              <div>
                <h3 className="font-mono text-xs text-[#E85028] uppercase tracking-wider mb-2">
                  O Problema
                </h3>
                <p>{work.problem}</p>
              </div>
              <div>
                <h3 className="font-mono text-xs text-[#E85028] uppercase tracking-wider mb-2">
                  O Que Foi Feito
                </h3>
                <p>{work.solution}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#F2F0EA]/14 lg:pl-10 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F2F0EA] mb-3">
                  Stack &amp; Arquitetura
                </h3>
                <ul className="space-y-2 text-sm text-[#F2F0EA]/80">
                  {work.stack.map((item) => (
                    <li key={item} className="pb-2 border-b border-[#F2F0EA]/10 last:border-0">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 pt-2">
                <a
                  href={work.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3 bg-[#F2F0EA] text-[#050506] text-sm font-semibold hover:bg-[#E85028] hover:text-[#F2F0EA] transition-colors"
                >
                  <span>{work.liveLabel}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href={work.caseStudyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-between gap-2 px-5 py-3 border border-[#F2F0EA]/26 text-[#F2F0EA] text-sm font-medium hover:border-[#F2F0EA] hover:bg-[#111114] transition-colors"
                >
                  <span>Ler Estudo Completo no darkmode.id</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onTuneMonolithStratum(work.monolithStratum);
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#C93312] text-[#F6F5F0] text-sm font-medium hover:bg-[#DF3D18] transition-colors cursor-pointer"
            >
              <Radio className="w-4 h-4" aria-hidden="true" />
              <span>Voltar ao Início</span>
            </button>
          </div>
        </div>

        {/* Bottom Prev / Next Project Navigation */}
        <div className="mt-auto pt-6 border-t border-[#F2F0EA]/14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigateWork(prevWork)}
            className="inline-flex items-center gap-2.5 text-sm text-[#F2F0EA]/75 hover:text-[#F2F0EA] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{prevWork.title}</span>
            <span className="sm:hidden">Anterior</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateWork(nextWork)}
            className="inline-flex items-center gap-2.5 text-sm text-[#F2F0EA]/75 hover:text-[#F2F0EA] transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">{nextWork.title}</span>
            <span className="sm:hidden">Próximo</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
