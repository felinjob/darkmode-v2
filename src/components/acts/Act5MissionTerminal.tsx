import { useState, useMemo } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { ACTS, SITE_MANIFEST } from '../../data/siteManifest';
import { buildDirectInquiry } from '../../core/inquiryBuilder';

interface Act5MissionTerminalProps {
  onChipClick?: () => void;
}

/**
 * Ato V · O Corte Final — Mesa de Corte Escura com Tipografia Editorial & Espaço para o Dock Flutuante.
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
      className="relative min-h-screen bg-[#08090C] pt-28 pb-28 flex flex-col justify-between"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-10 lg:px-14">
        <div className="max-w-[900px]">
          <span className="font-mono-tech text-[11px] text-[#E85028] block mb-3">
            // 05 · fim da fita — linha direta sem intermediários
          </span>
          <h2
            className="font-display font-semibold tracking-[-0.04em] leading-[0.94] text-[#F2F0EA]"
            style={{ fontSize: 'clamp(2.6rem, 5.8vw, 5.2rem)' }}
          >
            Qual gargalo nós vamos{' '}
            <span className="font-editorial-italic font-normal text-[#E85028]">
              cortar agora?
            </span>
          </h2>
          <p className="mt-5 max-w-[50ch] text-[16px] leading-[1.66] text-[#F2F0EA]/58">
            {SITE_MANIFEST.terminal.subtitle}
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12 items-end">
          <div className="lg:col-start-4 lg:col-span-9">
            <div className="divide-y divide-[#F2F0EA]/12 border-t border-b border-[#F2F0EA]/12">
              {missions.map((mission) => {
                const active = mission.id === selectedMission.id;
                return (
                  <button
                    key={mission.id}
                    type="button"
                    onClick={() => handleSelectMission(mission.id)}
                    className={`group flex w-full items-baseline justify-between py-4.5 text-left transition-all cursor-pointer ${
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
                        className="font-display font-semibold tracking-[-0.02em]"
                        style={{ fontSize: 'clamp(1.2rem, 2.2vw, 1.85rem)' }}
                      >
                        {mission.label}
                      </span>
                    </span>
                    <span
                      className={`rounded-full px-3 py-0.5 font-mono-tech text-[10px] uppercase tracking-widest transition-opacity ${
                        active
                          ? 'bg-[#E85028]/15 text-[#E85028] opacity-100'
                          : 'opacity-0 group-hover:opacity-45'
                      }`}
                    >
                      Ativo
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-9 flex items-center gap-3 border-b border-[#F2F0EA]/22 pb-3 focus-within:border-[#E85028] transition-colors">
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

            <div className="mt-10 flex flex-wrap items-center gap-6">
              <a
                href={inquiry.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => onChipClick?.()}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#E85028] px-7 py-4 font-display text-base font-semibold text-[#0A0B0E] hover:bg-[#ff663d] transition-colors"
              >
                <span>Iniciar conversa no WhatsApp</span>
                <ArrowUpRight className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              <button
                type="button"
                onClick={handleCopyAndEmail}
                className="inline-flex items-center gap-2 rounded-full border border-[#F2F0EA]/18 px-6 py-4 font-mono-tech text-xs text-[#F2F0EA]/80 hover:border-[#F2F0EA]/50 hover:text-[#F2F0EA] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" />
                    <span className="text-[#34D399]">Brief copiado · Abrindo e-mail</span>
                  </>
                ) : (
                  <span>Copiar escopo &amp; enviar e-mail</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <footer className="mx-auto mt-24 w-full max-w-[1440px] px-5 sm:px-10 lg:px-14 hairline-t pt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between font-mono-tech text-[11px] text-[#F2F0EA]/42">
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
