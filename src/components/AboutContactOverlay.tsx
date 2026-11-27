import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, Send, X } from 'lucide-react';
import { ARTIST_PROFILE, STACK_PILLARS } from '../data/galleryData';
import {
  validateInquiryForm,
  type InquiryFormValues,
} from '../core/monolithPhysics';

interface AboutContactOverlayProps {
  initialFocus: 'sobre' | 'contato';
  onClose: () => void;
}

const EMPTY_FORM: InquiryFormValues = {
  name: '',
  email: '',
  projectType: ARTIST_PROFILE.projectTypes[0],
  message: '',
};

export function AboutContactOverlay({
  initialFocus,
  onClose,
}: AboutContactOverlayProps) {
  const [values, setValues] = useState<InquiryFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof InquiryFormValues, string>>>({});
  const [submittedRecord, setSubmittedRecord] = useState<InquiryFormValues | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateInquiryForm(values);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSubmittedRecord({ ...values });
  };

  const handleReset = () => {
    setValues(EMPTY_FORM);
    setErrors({});
    setSubmittedRecord(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialFocus === 'contato' ? 'Contato Direto — darkmode.id' : 'Sobre & Stack — Felipe Teles'}
      className="fixed inset-0 top-16 z-20 bg-[#050506] concrete-grid-overlay overflow-y-auto"
    >
      <div className="max-w-[1240px] mx-auto px-5 md:px-10 py-10 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#F2F0EA]/14">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-[#E85028] mb-2">
              {initialFocus === 'contato'
                ? '04 · Contato Direto · darkmode.id'
                : '03 · Sobre Mim & Ferramentas · darkmode.id'}
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F2F0EA]">
              {ARTIST_PROFILE.name}
            </h2>
            <p className="mt-2 text-sm text-[#F2F0EA]/65">
              {ARTIST_PROFILE.role} · {ARTIST_PROFILE.location}
            </p>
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

        <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Authentic Trajectory + 4 Stack Pillars */}
          <div className="lg:col-span-7 space-y-10">
            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F0EA] mb-4">
                {ARTIST_PROFILE.headline}
              </h3>
              <div className="space-y-4 text-[15px] leading-relaxed text-[#F2F0EA]/82">
                {ARTIST_PROFILE.bioParagraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </div>
            </div>

            {/* 3 Core Principles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {ARTIST_PROFILE.pillars.map((pillar) => (
                <div
                  key={pillar.index}
                  className="p-4 bg-[#0E0E11] border border-[#F2F0EA]/14"
                >
                  <p className="font-mono text-xs text-[#E85028] mb-2">{pillar.index}</p>
                  <h4 className="font-display text-base font-bold text-[#F2F0EA]">
                    {pillar.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#F2F0EA]/70">
                    {pillar.text}
                  </p>
                </div>
              ))}
            </div>

            {/* 4 Stack & Practice Pillars */}
            <div>
              <h3 className="font-display text-xl font-bold text-[#F2F0EA] mb-4">
                Ferramentas &amp; Prática
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {STACK_PILLARS.map((pillar) => (
                  <div
                    key={pillar.number}
                    className="p-5 bg-[#0E0E11] border border-[#F2F0EA]/14 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="font-mono text-[11px] text-[#E85028] mb-1.5">
                        {pillar.number} // {pillar.tag}
                      </p>
                      <h4 className="font-display text-lg font-bold text-[#F2F0EA]">
                        {pillar.title}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#F2F0EA]/70">
                        {pillar.summary}
                      </p>
                    </div>
                    <p className="pt-3 border-t border-[#F2F0EA]/10 font-mono text-[11px] text-[#F2F0EA]/78">
                      {pillar.tools.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Direct Contact Channels + Validated Form */}
          <div className="lg:col-span-5 space-y-6">
            {/* Direct Links from darkmode.id */}
            <div className="bg-[#0E0E11] border border-[#F2F0EA]/16 p-6">
              <p className="font-mono text-xs text-[#E85028] mb-2">// CANAIS DIRETOS</p>
              <h3 className="font-display text-xl font-bold text-[#F2F0EA]">
                Fale direto com Felipe Teles
              </h3>
              <div className="mt-4 divide-y divide-[#F2F0EA]/12 border-t border-[#F2F0EA]/12">
                {ARTIST_PROFILE.socialLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 flex items-center justify-between gap-4 text-sm text-[#F2F0EA] hover:text-[#E85028] transition-colors"
                  >
                    <span className="font-display font-semibold">{link.label}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F2F0EA]/60">
                      <span>{link.handle}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* Interactive Validated Project Inquiry Form */}
            <div className="bg-[#0E0E11] border border-[#F2F0EA]/16 p-6 md:p-7">
              <h3 className="font-display text-2xl font-bold text-[#F2F0EA]">
                Tem um projeto em mente?
              </h3>
              <p className="mt-2 text-sm text-[#F2F0EA]/68">
                Disponível para sistemas web, páginas de vendas de alta performance, automações em
                Python e oportunidades em software e dados.
              </p>

              {submittedRecord ? (
                <div
                  role="status"
                  className="mt-6 p-6 bg-[#F2F0EA] text-[#050506] space-y-4"
                >
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-[#C93312]">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Mensagem registrada</span>
                  </div>
                  <p className="font-display text-xl font-bold">
                    Obrigado, {submittedRecord.name}.
                  </p>
                  <p className="text-sm text-[#050506]/80 leading-relaxed">
                    Recebi seu contato sobre <strong>{submittedRecord.projectType}</strong> e
                    retornarei no e-mail{' '}
                    <span className="font-mono">{submittedRecord.email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#050506]/30 text-[#050506] hover:bg-[#050506] hover:text-[#F2F0EA] transition-colors cursor-pointer"
                  >
                    Enviar nova mensagem
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="inquiry-name"
                      className="block text-xs font-medium text-[#F2F0EA] mb-1.5"
                    >
                      Nome ou Empresa
                    </label>
                    <input
                      id="inquiry-name"
                      name="name"
                      type="text"
                      required
                      value={values.name}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, name: e.target.value }));
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Ex.: Confecção Dora"
                      className="w-full px-3.5 py-2.5 bg-[#050506] border border-[#F2F0EA]/22 text-sm text-[#F2F0EA] placeholder:text-[#F2F0EA]/38"
                    />
                    {errors.name && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#FF785A]">
                        Erro: {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-email"
                      className="block text-xs font-medium text-[#F2F0EA] mb-1.5"
                    >
                      E-mail
                    </label>
                    <input
                      id="inquiry-email"
                      name="email"
                      type="email"
                      required
                      value={values.email}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, email: e.target.value }));
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="contato@empresa.com.br"
                      className="w-full px-3.5 py-2.5 bg-[#050506] border border-[#F2F0EA]/22 text-sm text-[#F2F0EA] placeholder:text-[#F2F0EA]/38"
                    />
                    {errors.email && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#FF785A]">
                        Erro: {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-type"
                      className="block text-xs font-medium text-[#F2F0EA] mb-1.5"
                    >
                      Tipo de Demanda
                    </label>
                    <select
                      id="inquiry-type"
                      name="projectType"
                      value={values.projectType}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, projectType: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 bg-[#050506] border border-[#F2F0EA]/22 text-sm text-[#F2F0EA]"
                    >
                      {ARTIST_PROFILE.projectTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {errors.projectType && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#FF785A]">
                        Erro: {errors.projectType}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-message"
                      className="block text-xs font-medium text-[#F2F0EA] mb-1.5"
                    >
                      Contexto &amp; Desafio
                    </label>
                    <textarea
                      id="inquiry-message"
                      name="message"
                      rows={4}
                      required
                      value={values.message}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, message: e.target.value }));
                        if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                      }}
                      placeholder="Conte sobre a operação, sistema, dados ou automação que você precisa..."
                      className="w-full px-3.5 py-2.5 bg-[#050506] border border-[#F2F0EA]/22 text-sm text-[#F2F0EA] placeholder:text-[#F2F0EA]/38 resize-y"
                    />
                    {errors.message && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#FF785A]">
                        Erro: {errors.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#F2F0EA] text-[#050506] text-sm font-medium hover:bg-[#E85028] hover:text-[#F2F0EA] transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Enviar Mensagem</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
