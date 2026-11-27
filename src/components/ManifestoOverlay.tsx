import { ArrowUpRight, Code2, X } from 'lucide-react';
import { LAB_EXPERIMENTS } from '../data/galleryData';

interface ManifestoOverlayProps {
  highlightedExperimentId?: string | null;
  onReturnToMonolith: () => void;
  onOpenGallery: () => void;
}

export function ManifestoOverlay({
  highlightedExperimentId,
  onReturnToMonolith,
  onOpenGallery,
}: ManifestoOverlayProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lab & Experimentos no GitHub — darkmode.id"
      className="fixed inset-0 top-16 z-20 bg-[#050506] concrete-grid-overlay overflow-y-auto"
    >
      <div className="max-w-[1200px] mx-auto px-5 md:px-10 py-10 md:py-14">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#F2F0EA]/14">
          <div className="max-w-3xl">
            <p className="font-mono text-xs text-[#E85028] mb-2">
              02 · Lab &amp; Experimentos · github.com/felinjob
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F2F0EA] leading-[1.06]">
              Estudos, automações RPA e código aberto.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <a
              href="https://github.com/felinjob"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#F2F0EA] text-[#050506] hover:bg-[#E85028] hover:text-[#F2F0EA] transition-colors whitespace-nowrap shrink-0"
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>GitHub @felinjob ↗</span>
            </a>

            <button
              type="button"
              onClick={onReturnToMonolith}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#F2F0EA]/25 text-[#F2F0EA] hover:bg-[#F2F0EA] hover:text-[#050506] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Voltar ao Início</span>
            </button>
          </div>
        </div>

        {/* Intro Thesis */}
        <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-[#F2F0EA]/14">
          <div className="lg:col-span-5">
            <p className="font-display text-xl sm:text-2xl font-semibold text-[#F2F0EA] leading-snug">
              Projetos pessoais, ferramentas utilitárias e estudos práticos em Python, IA e web.
            </p>
          </div>
          <div className="lg:col-span-7 text-[15px] leading-relaxed text-[#F2F0EA]/78">
            <p>
              Além dos sistemas em produção, mantenho experimentos abertos no GitHub explorando
              simulação de vida artificial (ECS + PyTorch), automação de processos com BotCity e
              Selenium, análise preditiva de cinema com NLP e utilitários escritos em Python puro.
            </p>
          </div>
        </div>

        {/* 5 Real GitHub / Lab Projects */}
        <div className="py-10 space-y-5">
          {LAB_EXPERIMENTS.map((exp) => {
            const isHighlighted = highlightedExperimentId === exp.id;
            const statusColor =
              exp.status === 'EM ESTUDO'
                ? 'text-[#F5A623]'
                : exp.status === 'CONCLUÍDO'
                  ? 'text-[#E85028]'
                  : 'text-[#F2F0EA]/48';

            return (
              <article
                key={exp.id}
                className={`p-6 md:p-8 border transition-colors ${
                  isHighlighted
                    ? 'bg-[#141419] border-[#E85028]'
                    : 'bg-[#0E0E11] border-[#F2F0EA]/14 hover:border-[#F2F0EA]/40'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-4">
                    <p className={`font-mono text-xs tabular-nums mb-2 ${statusColor}`}>
                      {exp.numberLabel} · {exp.status}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F2F0EA]">
                      {exp.title}
                    </h3>
                    <p className="mt-2 font-mono text-[11px] text-[#F2F0EA]/48 break-all">
                      {exp.repoLabel}
                    </p>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <p className="text-[15px] leading-relaxed text-[#F2F0EA]/82">
                      {exp.description}
                    </p>
                    <p className="font-mono text-xs text-[#F2F0EA]/55">
                      {exp.stack.join(' · ')}
                    </p>
                  </div>

                  <div className="lg:col-span-3 flex lg:justify-end">
                    <a
                      href={exp.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#F2F0EA]/28 text-[#F2F0EA] hover:bg-[#F2F0EA] hover:text-[#050506] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Ver Código</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Footer CTA to Production Projects */}
        <div className="pt-4 pb-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#F2F0EA]/14">
          <p className="text-sm text-[#F2F0EA]/70">
            Quer ver os sistemas completos rodando em clientes reais?
          </p>
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F2F0EA] text-[#050506] text-sm font-medium hover:bg-[#E85028] hover:text-[#F2F0EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explorar Projetos Principais</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
