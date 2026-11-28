import { SITE_MANIFEST, type MissionOption } from '../data/siteManifest';

export interface BuiltInquiry {
  summaryText: string;
  whatsappUrl: string;
  mailtoUrl: string;
}

/**
 * Monta o escopo direto pronto para WhatsApp e E-mail a partir da missão selecionada
 * e da linha de contexto opcional no Ato V.
 */
export function buildDirectInquiry(
  mission: MissionOption,
  customNote: string
): BuiltInquiry {
  const cleanNote = customNote.trim();
  const contextLine = cleanNote || mission.defaultContext;

  const summaryText = [
    `Olá Felipe — vim pelo darkmode.id.`,
    `Missão: [${mission.code}] ${mission.label}`,
    `Contexto: ${contextLine}`,
  ].join('\n');

  const whatsappUrl = `https://wa.me/${SITE_MANIFEST.terminal.whatsappNumber}?text=${encodeURIComponent(
    summaryText
  )}`;

  const subject = `[darkmode.id] ${mission.label}`;
  const mailtoUrl = `mailto:${SITE_MANIFEST.terminal.email}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(summaryText)}`;

  return {
    summaryText,
    whatsappUrl,
    mailtoUrl,
  };
}
