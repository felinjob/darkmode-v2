import { useState, useMemo } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { ACTS, SITE_MANIFEST } from '../../data/siteManifest';
import { buildDirectInquiry } from '../../core/inquiryBuilder';

interface Act5MissionTerminalProps {
  onChipClick?: () => void;
}

/**
 * Ato V · O Corte Final — Mesa de Corte Aberta (Sem Card de Formulário).
 * Diagramação direta e crua sobre o fundo obsidiana: chaves horizontais em corte seco,
 * linha única de prompt e disparo imediato.
 */
export function Act5MissionTerminal({ onChipClick }: Act5MissionTerminalProps) {
  const missions = SITE_MANIFEST.terminal.missions;
  const [selectedId, setSelectedId] = useState<string>(missions[0].id);
  const [note, setNote] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const selectedMission = useMemo(
    () => missions.find((m) => m.id === selectedId) ?? missions[0],
    [missions, selectedId]
  );

  const inquiry = useMemo(
    () => buildDirectInquiry(selectedMission, note),
    [selectedMission, note]
  );

  const handleSelectMission = (id: string) => {
    setSelectedId(id);
    onChipClick?.();
  };

  const handleCopyAndEmail = async () => {
    onChipClick?.();
    try {
      await navigator.clipboard.writeText(inquiry.summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard indisponível
    }
    window.location.href = inquiry.mailtoUrl;
  };

  return (
    <section
      id={ACTS[4].id}
      aria-label="Contato Direto"
      className="relative min-h-screen bg-[#0A0B0E] pt-28 pb-12 flex flex-col justify-between"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-10 lg:px-16">
        {/* Título Monumental Assimétrico */}
        <div className="max-w-[920px]">
          <h2
            className="font-display font-extrabold leading-[0.91] text-[#F2F0EA]"
            style={{ fontSize: 'clamp(2.8rem, 6.2vw, 5.8rem)' }}
          >
            {SITE_MANIFEST.terminal.heading}
          </h2>
          <p className="mt-6 max-w-[50ch] text-[16px] leading-[1.66] text-[#F2F0EA]/58">
            {SITE_MANIFEST.terminal.subtitle}
          </p>
        </div>

        {/* Chaves Horizontais Abertas Deslocadas à Direita (Zero Box) */}
        <div className="mt-16 grid grid-cols-1 gap-14 lg:grid-cols-12 items-end">
          <div className="lg:col-start-4 lg:col-span-9">
            <div className="divide-y divide-[#F2F0EA]/14 border-t border-b border-[#F2F0EA]/14">
              {missions.map((mission) => {
                const active = mission.id === selectedMission.id;
                return (
                  <button
                    key={mission.id}
                    type="button"
                    onClick={() => handleSelectMission(mission.id)}
                    className={`group flex w-full items-baseline justify-between py-5 text-left transition-all cursor-pointer ${
                      active ? 'pl-4 text-[#F2F0EA]' : 'text-[#F2F0EA]/42 hover:text-[#F2F0EA]/85'
                    }`}
                  >
                    <span className="flex items-baseline gap-5">
                      <span
                        className={`font-mono-tech text-xs ${
                          active ? 'text-[#E85028]' : 'text-[#F2F0EA]/28'
                        }`}
                      >
                        {mission.code}
                      </span>
                      <span
                        className="font-display font-bold tracking-tight"
                        style={{ fontSize: 'clamp(1.25rem, 2.4vw, 2rem)' }}
                      >
                        {mission.label}
                      </span>
                    </span>
                    <span
                      className={`font-mono-tech text-xs uppercase tracking-widest transition-opacity ${
                        active ? 'text-[#E85028] opacity-100' : 'opacity-0 group-hover:opacity-40'
                      }`}
                    >
                      Selecionado
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Prompt aberto de 1 linha */}
            <div className="mt-10 flex items-center gap-3 border-b border-[#F2F0EA]/24 pb-3 focus-within:border-[#E85028] transition-colors">
              <span className="font-mono-tech text-sm text-[#E85028] select-none">&gt;</span>
              <input
                id="mission-context-input"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                aria-label="Contexto opcional da missão"
                placeholder={SITE_MANIFEST.terminal.placeholder}
                className="w-full bg-transparent text-[15.5px] text-[#F2F0EA] placeholder:text-[#F2F0EA]/28 focus:outline-none"
              />
            </div>

            {/* Disparo Direto Monumental */}
            <div className="mt-12 flex flex-wrap items-baseline gap-x-10 gap-y-5">
              <a
                href={inquiry.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => onChipClick?.()}
                className="group inline-flex items-baseline gap-3 font-display font-extrabold text-[#E85028] hover:text-[#F2F0EA] transition-colors"
                style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2.5rem)' }}
              >
                <span>Abrir conversa no WhatsApp</span>
                <ArrowUpRight className="h-6 w-6 self-center transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
              </a>

              <button
                type="button"
                onClick={handleCopyAndEmail}
                className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.15em] text-[#F2F0EA]/64 hover:text-[#F2F0EA] border-b border-[#F2F0EA]/25 pb-1 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" />
                    <span className="text-[#34D399]">Brief copiado · Abrindo e-mail</span>
                  </>
                ) : (
                  <span>Ou copiar escopo &amp; enviar por e-mail</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Rodapé Limpo */}
      <footer className="mx-auto mt-28 w-full max-w-[1440px] px-5 sm:px-10 lg:px-16 hairline-t pt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between font-mono-tech text-[11px] text-[#F2F0EA]/42">
        <span>
          {SITE_MANIFEST.brand.domain} — {SITE_MANIFEST.brand.author} · {SITE_MANIFEST.brand.location}
        </span>
        <div className="flex flex-wrap gap-7">
          {SITE_MANIFEST.terminal.socials.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#E85028] transition-colors"
            >
              <span>{s.label}</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          ))}
        </div>
      </footer>
    </section>
  );
}
