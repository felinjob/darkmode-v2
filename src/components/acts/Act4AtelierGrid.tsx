import { useState } from 'react';
import { ACTS, SITE_MANIFEST } from '../../data/siteManifest';

/**
 * Ato IV · Ruptura Cromática em Papel Osso Analógico (#E6E1D6) — extraída diretamente das capturas
 * de `MacMillan Studio` (`13-macmillan-studio-hero.jpg`), `Genomines` (`08-genomines-mid.jpg`) e `Team Cafeteria`!
 *
 * - Depois de três atos densos no escuro, o site respira luz editorial quente sobre papel 35mm granulado!
 * - Tipografia monumental sangrando nas margens + linhas arquiteturais finas com cruzetas `+` +
 *   escada diagonal irregular de 3 sprints em Cobre, Azul-Prússia e Verde-Floresta.
 */
export function Act4AtelierGrid() {
  const [portraitAvailable, setPortraitAvailable] = useState(true);

  return (
    <section
      id={ACTS[3].id}
      aria-label="Sobre Felipe Teles e Método de Entrega"
      className="relative bg-[#E6E1D6] text-[#111318] pt-20 pb-36 overflow-hidden"
    >
      {/* Palavra-monumento sangrando no topo como em `13-macmillan-studio-hero.jpg` */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden border-b border-[#111318]/12 pt-4 pb-4"
      >
        <div
          className="mx-auto max-w-[1480px] px-4 font-display font-bold tracking-[-0.05em] leading-[0.82] text-[#111318]"
          style={{ fontSize: 'clamp(3.8rem, 11.2vw, 11rem)' }}
        >
          CORTE{' '}
          <span className="font-editorial-italic font-normal text-[#C83E1B]">seco</span>{' '}
          STUDIO
        </div>
      </div>

      {/* Grade arquitetural com cruzetas `+` (Team Cafeteria) */}
      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-14 pt-20">
        <span aria-hidden="true" className="pointer-events-none absolute top-6 left-5 sm:left-10 lg:left-14 font-mono-tech text-xs text-[#111318]/35">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-6 right-5 sm:right-10 lg:right-14 font-mono-tech text-xs text-[#111318]/35">+</span>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
          {/* Cols 1–4: Fotograma P&B em Corte Seco sobre o Papel Claro */}
          <figure className="lg:col-start-1 lg:col-span-4 m-0">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#111318] shadow-[0_24px_60px_rgba(17,19,24,0.18)]">
              {portraitAvailable ? (
                <img
                  src="/assets/felipe-portrait.jpg"
                  alt="Felipe Teles — Retrato em preto e branco"
                  onError={() => setPortraitAvailable(false)}
                  className="h-full w-full object-cover grayscale contrast-125"
                />
              ) : (
                <div className="relative flex h-full w-full flex-col justify-between p-6 bg-[#111318] text-[#F2F0EA]">
                  <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.2em] text-[#F2F0EA]/55">
                    <span>ILFORD HP5 · 400</span>
                    <span className="text-[#E85028]">● REC</span>
                  </div>

                  <svg viewBox="0 0 240 280" className="my-auto w-full h-56" aria-hidden="true">
                    <polygon points="34,36 172,22 138,162 24,146" fill="#E6E1D6" />
                    <polygon points="138,162 216,86 196,246 84,236" fill="#1B4D89" />
                    <polygon points="84,118 158,102 136,198" fill="#E85028" />
                  </svg>

                  <div className="flex items-center justify-between border-t border-[#F2F0EA]/14 pt-3 font-mono-tech text-[10px] tracking-widest text-[#F2F0EA]/55">
                    <span>FELIPE TELES</span>
                    <span>RIO DE JANEIRO</span>
                  </div>
                </div>
              )}
            </div>

            <figcaption className="mt-3.5 font-mono-tech text-[10.5px] tracking-[0.12em] text-[#111318]/60">
              {SITE_MANIFEST.atelier.portraitCaption}
            </figcaption>
          </figure>

          {/* Cols 6–12: Manifesto Editorial sobre Papel Osso */}
          <div className="lg:col-start-6 lg:col-span-7 lg:mt-10">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#C83E1B] block mb-4">
              // biografia &amp; método de engenharia
            </span>

            <h2
              className="font-display font-semibold tracking-[-0.04em] leading-[0.98] text-[#111318] max-w-[16ch]"
              style={{ fontSize: 'clamp(2.35rem, 4.6vw, 4.25rem)' }}
            >
              Quinze anos de{' '}
              <span className="font-editorial-italic font-normal text-[#C83E1B]">
                ilha de edição
              </span>{' '}
              aplicados ao código.
            </h2>

            <div className="mt-9 space-y-5 max-w-[54ch] text-[16.5px] leading-[1.7] text-[#111318]/78">
              {SITE_MANIFEST.atelier.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <blockquote
              className="mt-12 border-l-2 border-[#C83E1B] pl-6 font-editorial-italic text-[#111318] leading-[1.15]"
              style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.4rem)' }}
            >
              &ldquo;{SITE_MANIFEST.atelier.quote}&rdquo;
            </blockquote>
          </div>
        </div>

        {/* Escada Assimétrica dos 3 Sprints sobre Papel Osso */}
        <div className="mt-28 border-t border-[#111318]/14 pt-16 grid grid-cols-1 gap-y-14 lg:grid-cols-12 lg:gap-x-10">
          {SITE_MANIFEST.atelier.sprints.map((sprint, i) => {
            const posClass =
              i === 0
                ? 'lg:col-start-1 lg:col-span-4'
                : i === 1
                ? 'lg:col-start-5 lg:col-span-4 lg:mt-12'
                : 'lg:col-start-9 lg:col-span-4 lg:mt-24';
            const sprintColor = i === 0 ? '#C83E1B' : i === 1 ? '#184B8A' : '#0E6B50';
            return (
              <div key={sprint.code} className={posClass}>
                <div
                  className="flex items-baseline justify-between pt-4"
                  style={{ borderTop: `2px solid ${sprintColor}` }}
                >
                  <span
                    className="font-display font-bold tabular-nums leading-none"
                    style={{ fontSize: 'clamp(2.4rem, 3.6vw, 3.4rem)', color: sprintColor }}
                  >
                    0{i + 1}
                  </span>
                  <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#111318]/55">
                    {sprint.duration}
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-2xl font-semibold tracking-[-0.02em] leading-[1.1] text-[#111318]">
                  {sprint.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.64] text-[#111318]/72">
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
