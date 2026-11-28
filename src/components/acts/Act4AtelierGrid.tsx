import { useState } from 'react';
import { ACTS, SITE_MANIFEST } from '../../data/siteManifest';

/**
 * Ato IV · O Homem na Ilha de Edição (Colagem Editorial Irregular + Tira de Película Analógica).
 * - Se `/assets/felipe-portrait.jpg` existir, renderiza o retrato P&B em corte seco.
 * - Enquanto não houver foto local, exibe uma composição autoral de Tira de Contato 35mm /
 *   Moviola Neoconcreta (sem texto de caminho de arquivo quebrando a imersão!).
 */
export function Act4AtelierGrid() {
  const [portraitAvailable, setPortraitAvailable] = useState(true);

  return (
    <section
      id={ACTS[3].id}
      aria-label="Sobre Felipe Teles e Método de Entrega"
      className="relative bg-[#0A0B0E] pt-36 pb-36"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
          {/* Cols 1–4: Fotograma Analógico 35mm em Corte Seco */}
          <figure className="lg:col-start-1 lg:col-span-4 m-0">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#12151d]">
              {portraitAvailable ? (
                <img
                  src="/assets/felipe-portrait.jpg"
                  alt="Felipe Teles — Retrato em preto e branco"
                  onError={() => setPortraitAvailable(false)}
                  className="h-full w-full object-cover grayscale contrast-125 brightness-95"
                />
              ) : (
                /* Arte Gráfica Neoconcreta de Prova de Contato 35mm (sem cara de placeholder quebrado!) */
                <div className="relative flex h-full w-full flex-col justify-between p-6 bg-[linear-gradient(160deg,#191d28_0%,#0d1017_55%,#171110_100%)]">
                  {/* Perfurações laterais sutis de película 35mm */}
                  <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.2em] text-[#EAE4D7]/55">
                    <span>KODAK 5222 · DOUBLE-X</span>
                    <span className="text-[#E85028]">▶ 24A</span>
                  </div>

                  {/* Composição geométrica Lygia Clark (planos dobrados em osso, cobre e cobalto) */}
                  <svg viewBox="0 0 240 280" className="my-auto w-full h-56" aria-hidden="true">
                    <polygon points="34,36 168,24 134,158 26,142" fill="#EAE4D7" fillOpacity="0.92" />
                    <polygon points="134,158 214,88 196,244 86,236" fill="#1B3B6B" fillOpacity="0.88" />
                    <polygon points="86,120 156,104 134,196" fill="#E85028" />
                    <line x1="20" y1="158" x2="222" y2="158" stroke="#F2F0EA" strokeOpacity="0.28" strokeWidth="1" />
                  </svg>

                  <div className="flex items-center justify-between border-t border-[#F2F0EA]/14 pt-3 font-mono-tech text-[10px] tracking-widest text-[#F2F0EA]/50">
                    <span>15 ANOS DE MONTAGEM</span>
                    <span className="text-[#38BDF8]">RIO · BR</span>
                  </div>
                </div>
              )}
            </div>

            <figcaption className="mt-3.5 font-mono-tech text-[10.5px] tracking-[0.14em] text-[#F2F0EA]/52">
              {SITE_MANIFEST.atelier.portraitCaption}
            </figcaption>
          </figure>

          {/* Cols 5–12: Manifesto Assimétrico */}
          <div className="lg:col-start-5 lg:col-span-8 lg:mt-20">
            <h2
              className="font-display font-extrabold leading-[0.93] text-[#F2F0EA] max-w-[15ch]"
              style={{ fontSize: 'clamp(2.5rem, 5.1vw, 4.8rem)' }}
            >
              {SITE_MANIFEST.atelier.heading}
            </h2>

            <div className="mt-11 lg:ml-[14%] space-y-6 max-w-[52ch] text-[16.5px] leading-[1.72] text-[#F2F0EA]/72">
              {SITE_MANIFEST.atelier.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>

        {/* Bloco de Citação Editorial em Papel Osso Quente (quebra dramática de cor e ritmo!) */}
        <div className="mt-28 lg:ml-[8.33%] max-w-[880px] bg-[#EAE4D7] text-[#111318] p-8 sm:p-12 shadow-2xl">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#C8431F] block mb-4">
            DIREÇÃO HUMANA SOBRE A MÁQUINA
          </span>
          <blockquote
            className="font-display font-extrabold leading-[1.06] text-[#111318]"
            style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2.45rem)' }}
          >
            &ldquo;{SITE_MANIFEST.atelier.quote}&rdquo;
          </blockquote>
        </div>

        {/* Escada Diagonal Irregular de 3 Sprints com Acentos Cromáticos Distintos */}
        <div className="mt-32 grid grid-cols-1 gap-y-16 lg:grid-cols-12 lg:gap-x-10">
          {SITE_MANIFEST.atelier.sprints.map((sprint, i) => {
            const posClass =
              i === 0
                ? 'lg:col-start-1 lg:col-span-4'
                : i === 1
                ? 'lg:col-start-5 lg:col-span-4 lg:mt-16'
                : 'lg:col-start-9 lg:col-span-4 lg:mt-32';
            const sprintColor = i === 0 ? '#E85028' : i === 1 ? '#38BDF8' : '#34D399';
            return (
              <div key={sprint.code} className={posClass}>
                <div
                  className="flex items-baseline justify-between pt-5"
                  style={{ borderTop: `2px solid ${sprintColor}` }}
                >
                  <span
                    className="font-display font-extrabold tabular-nums leading-none"
                    style={{ fontSize: 'clamp(2.6rem, 4vw, 3.8rem)', color: sprintColor }}
                  >
                    0{i + 1}
                  </span>
                  <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#F2F0EA]/55">
                    {sprint.duration}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold leading-[1.08] text-[#F2F0EA]">
                  {sprint.title}
                </h3>
                <p className="mt-3 text-[15px] leading-[1.65] text-[#F2F0EA]/64">
                  {sprint.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
