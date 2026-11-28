import { useEffect, useState, useCallback, useRef } from 'react';
import { FileSearch, ShieldCheck, Play, RotateCcw } from 'lucide-react';

export interface SantosStageProps {
  tourTriggerTick?: number;
  onAudioCue?: (cue: 'parser-tick' | 'wifi-sync') => void;
}

interface ApprovedCandidate {
  rank: string;
  name: string;
  maskedCpf: string;
  edition: string;
  role: string;
}

const RAW_GAZETTE_LINES = [
  'DO-SP · PÁG 114 · ED. 2025.04 — CONVOCAÇÃO ENG. CIVIL / ARQ.',
  '001  MARINA C. OLIVEIRA   CPF 382.482.918-44  NOTA 94.80  TOP 01',
  '002  LUCAS H. FERREIRA    CPF 419.104.227-19  NOTA 93.40  TOP 02',
  '003  [HOMÔNIMO DESCARTADO — VALIDAÇÃO CRUZADA MATRÍCULA #882]',
  '004  RAFAEL T. MENDES     CPF 291.773.650-08  NOTA 92.15  TOP 04',
  '005  CAMILA S. DUARTE     CPF 504.319.882-61  NOTA 91.70  TOP 06',
  '006  PEDRO A. VASCONCELOS CPF 118.940.531-25  NOTA 90.95  TOP 09',
];

const EXTRACTED_RESULTS: ApprovedCandidate[] = [
  { rank: '01º', name: 'Marina C. Oliveira', maskedCpf: '***.482.918-**', edition: 'DO p.114', role: 'Arq. Urbanismo' },
  { rank: '02º', name: 'Lucas H. Ferreira', maskedCpf: '***.104.227-**', edition: 'DO p.114', role: 'Eng. Civil' },
  { rank: '04º', name: 'Rafael T. Mendes', maskedCpf: '***.773.650-**', edition: 'DO p.287', role: 'Eng. Civil' },
  { rank: '06º', name: 'Camila S. Duarte', maskedCpf: '***.319.882-**', edition: 'DO p.287', role: 'Arq. Urbanismo' },
  { rank: '09º', name: 'Pedro A. Vasconcelos', maskedCpf: '***.940.531-**', edition: 'DO p.412', role: 'Eng. Estrutural' },
];

/**
 * Simulador Vivo 02 · Santos PREP (Auditoria em Python PyPDF + Next.js 100/100 Web Vitals).
 * Executa varredura ao vivo de páginas simuladas do Diário Oficial, mascara CPFs (LGPD)
 * e extrai os 5 aprovados no Top 10.
 */
export function SantosPrepLiveStage({ tourTriggerTick = 0, onAudioCue }: SantosStageProps) {
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'done'>('done');
  const [scannedPages, setScannedPages] = useState(412);
  const [visibleCount, setVisibleCount] = useState(5);
  const timersRef = useRef<number[]>([]);
  const lastTourTickRef = useRef(0);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  const runAudit = useCallback(() => {
    clearTimers();
    setPhase('scanning');
    setScannedPages(0);
    setVisibleCount(0);

    const steps = [
      { ms: 180, pages: 114, count: 2 },
      { ms: 420, pages: 287, count: 4 },
      { ms: 690, pages: 412, count: 5 },
    ];

    steps.forEach((step, idx) => {
      const id = window.setTimeout(() => {
        setScannedPages(step.pages);
        setVisibleCount(step.count);
        onAudioCue?.(idx === steps.length - 1 ? 'wifi-sync' : 'parser-tick');
        if (idx === steps.length - 1) {
          setPhase('done');
        }
      }, step.ms);
      timersRef.current.push(id);
    });
  }, [onAudioCue]);

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (tourTriggerTick === 0 || tourTriggerTick === lastTourTickRef.current) return;
    lastTourTickRef.current = tourTriggerTick;
    runAudit();
  }, [tourTriggerTick, runAudit]);

  return (
    <div className="flex flex-col gap-5">
      {/* Cabeçalho do Pipeline PyPDF */}
      <div className="flex flex-wrap items-center justify-between gap-3 hairline-b pb-4">
        <div>
          <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-wider">
            <FileSearch className="h-3.5 w-3.5 text-[#E85028]" />
            <span className="text-[#F2F0EA]">pipeline_diario_oficial.py</span>
            <span className="text-[#F2F0EA]/35">·</span>
            <span className="text-[#F2F0EA]/55 tabular-nums">{scannedPages}/412 págs</span>
          </div>
          <div
            data-callout-anchor="santos-vitals"
            className="mt-1.5 flex flex-wrap items-center gap-3 font-mono-tech text-[11px]"
          >
            <span className="text-[#34D399]">LGPD CPF Masking: ATIVO</span>
            <span className="text-[#F2F0EA]/30">·</span>
            <span className="text-[#F2F0EA]/64 tabular-nums">Next.js SSG · 100/100 · CLS 0.00</span>
          </div>
        </div>

        <button
          type="button"
          onClick={runAudit}
          disabled={phase === 'scanning'}
          className="inline-flex items-center gap-2 bg-[#E85028] px-3.5 py-2 font-mono-tech text-xs font-medium text-[#0A0B0E] transition-colors hover:bg-[#f0623c] disabled:opacity-50 cursor-pointer"
        >
          {phase === 'done' ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          <span>{phase === 'scanning' ? 'Varrendo PDF...' : 'Executar Parser PyPDF'}</span>
        </button>
      </div>

      {/* Entrada bruta PDF (Terminal compacta) */}
      <div
        data-callout-anchor="santos-parser"
        className="bg-[#0A0B0E] p-3.5 hairline-l font-mono-tech text-[10.5px] leading-[1.6] text-[#F2F0EA]/50 overflow-x-auto"
      >
        {RAW_GAZETTE_LINES.slice(0, 4).map((line, i) => (
          <div
            key={i}
            className={`whitespace-nowrap ${
              phase === 'scanning' && i === 1 ? 'text-[#E85028]' : ''
            }`}
          >
            {line}
          </div>
        ))}
      </div>

      {/* Tabela Limpa de Aprovados Auditados */}
      <div className="hairline-t">
        <div className="flex items-center justify-between py-2 font-mono-tech text-[10px] uppercase tracking-wider text-[#F2F0EA]/44">
          <span>Top 10 Auditado (CPFs Mascarados)</span>
          <span className="inline-flex items-center gap-1 text-[#34D399]">
            <ShieldCheck className="h-3 w-3" />
            {visibleCount} confirmados
          </span>
        </div>

        <div className="divide-y divide-[#F2F0EA]/10">
          {EXTRACTED_RESULTS.map((row, idx) => {
            const revealed = idx < visibleCount;
            return (
              <div
                key={row.name}
                className={`flex items-center justify-between gap-2 py-2.5 text-xs transition-all duration-300 ${
                  revealed ? 'opacity-100 translate-y-0' : 'opacity-20 translate-y-1'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tech text-[#E85028] tabular-nums">{row.rank}</span>
                  <span className="font-medium text-[#F2F0EA] truncate">{row.name}</span>
                </div>
                <div className="flex items-center gap-3 font-mono-tech text-[11px] shrink-0">
                  <span className="text-[#F2F0EA]/55 tabular-nums">{row.maskedCpf}</span>
                  <span className="hidden sm:inline text-[#F2F0EA]/38">{row.edition}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
