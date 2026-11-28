import { useEffect, useState, useMemo, useRef } from 'react';
import { Ruler, CheckCircle2 } from 'lucide-react';

export interface UseAzevedoStageProps {
  tourTriggerTick?: number;
  onAudioCue?: (cue: 'detent') => void;
}

interface FitResult {
  size: 'G' | 'G1' | 'G2' | 'G3' | 'G4';
  label: string;
  bustEase: string;
  waistEase: string;
  hipEase: string;
  confidence: number;
}

function computeGeometricFit(bust: number, waist: number, hip: number): FitResult {
  // Índice composto ponderado pela modelagem plus size (quadril e busto dominam conforto)
  const score = bust * 0.36 + waist * 0.24 + hip * 0.4;

  let size: FitResult['size'] = 'G2';
  let refBust = 112;
  let refWaist = 96;
  let refHip = 124;

  if (score < 101) {
    size = 'G';
    refBust = 100;
    refWaist = 84;
    refHip = 110;
  } else if (score < 110) {
    size = 'G1';
    refBust = 106;
    refWaist = 90;
    refHip = 117;
  } else if (score < 120) {
    size = 'G2';
    refBust = 114;
    refWaist = 98;
    refHip = 126;
  } else if (score < 130) {
    size = 'G3';
    refBust = 124;
    refWaist = 108;
    refHip = 136;
  } else {
    size = 'G4';
    refBust = 134;
    refWaist = 118;
    refHip = 146;
  }

  const easeLabel = (actual: number, ref: number) => {
    const diff = ref - actual;
    if (diff >= 3) return `+${diff}cm · Solto`;
    if (diff >= -1) return `${diff >= 0 ? '+' : ''}${diff}cm · Confortável`;
    return `${diff}cm · Ajuste Firme`;
  };

  const deltaSum = Math.abs(refBust - bust) + Math.abs(refWaist - waist) + Math.abs(refHip - hip);
  const confidence = Math.max(88, Math.min(99, Math.round(99 - deltaSum * 0.22)));

  return {
    size,
    label: `${size} — Caimento Confortável`,
    bustEase: easeLabel(bust, refBust),
    waistEase: easeLabel(waist, refWaist),
    hipEase: easeLabel(hip, refHip),
    confidence,
  };
}

/**
 * Simulador Vivo 03 · Use Azevedo (Motor Geométrico de Caimento no DOM).
 * 3 sliders reais (Busto, Cintura, Quadril) recalculam a modelagem e deformam a malha vetorial
 * em tempo real, emitindo detent tátil apenas ao cruzar faixas de tamanho.
 */
export function UseAzevedoLiveStage({ tourTriggerTick = 0, onAudioCue }: UseAzevedoStageProps) {
  const [bust, setBust] = useState(112);
  const [waist, setWaist] = useState(96);
  const [hip, setHip] = useState(124);

  const fit = useMemo(() => computeGeometricFit(bust, waist, hip), [bust, waist, hip]);
  const prevSizeRef = useRef<FitResult['size']>(fit.size);
  const lastTourTickRef = useRef(0);

  useEffect(() => {
    if (fit.size !== prevSizeRef.current) {
      prevSizeRef.current = fit.size;
      onAudioCue?.('detent');
    }
  }, [fit.size, onAudioCue]);

  // Movimento suave demonstrativo durante o Tour 45s
  useEffect(() => {
    if (tourTriggerTick === 0 || tourTriggerTick === lastTourTickRef.current) return;
    lastTourTickRef.current = tourTriggerTick;

    const t1 = window.setTimeout(() => {
      setBust(122);
      setWaist(106);
      setHip(134);
    }, 600);
    const t2 = window.setTimeout(() => {
      setBust(112);
      setWaist(96);
      setHip(124);
    }, 2200);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [tourTriggerTick]);

  // Coordenadas normalizadas para a malha vetorial geométrica
  const bustHalfW = 24 + ((bust - 94) / 44) * 20;
  const waistHalfW = 19 + ((waist - 78) / 46) * 20;
  const hipHalfW = 27 + ((hip - 104) / 48) * 22;

  const leftPath = `M ${60 - bustHalfW * 0.72} 14 C ${60 - bustHalfW} 32, ${60 - bustHalfW} 50, ${60 - waistHalfW} 72 C ${60 - hipHalfW} 96, ${60 - hipHalfW} 118, ${60 - hipHalfW * 0.86} 140`;
  const rightPath = `M ${60 + bustHalfW * 0.72} 14 C ${60 + bustHalfW} 32, ${60 + bustHalfW} 50, ${60 + waistHalfW} 72 C ${60 + hipHalfW} 96, ${60 + hipHalfW} 118, ${60 + hipHalfW * 0.86} 140`;

  return (
    <div className="flex flex-col gap-5">
      {/* Cabeçalho do Motor de Caimento */}
      <div className="flex flex-wrap items-center justify-between gap-3 hairline-b pb-4">
        <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-wider">
          <Ruler className="h-3.5 w-3.5 text-[#E85028]" />
          <span className="text-[#F2F0EA]">fit_geometry_engine.ts</span>
          <span className="text-[#F2F0EA]/35">·</span>
          <span className="text-[#34D399] tabular-nums">Acurácia {fit.confidence}%</span>
        </div>

        <div
          data-callout-anchor="azevedo-checkout"
          className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#F2F0EA]/70"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
          <span>InfinitePay Webhook · Checkout &lt; 30s</span>
        </div>
      </div>

      {/* Área Geométrica + Sliders */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 items-center">
        {/* Malha Vetorial Dinâmica */}
        <div
          data-callout-anchor="azevedo-fit"
          className="sm:col-span-5 flex flex-col items-center justify-center bg-[#0A0B0E] py-4 px-3 hairline-l"
        >
          <svg
            viewBox="0 0 120 154"
            className="h-36 w-28 overflow-visible"
            aria-label="Diagrama geométrico de modelagem"
          >
            {/* Linhas de eixo */}
            <line x1="60" y1="8" x2="60" y2="146" stroke="rgba(242,240,234,0.12)" strokeDasharray="2 3" />
            {/* Cota Busto */}
            <line x1={60 - bustHalfW} y1="42" x2={60 + bustHalfW} y2="42" stroke="#E85028" strokeWidth="1" opacity="0.7" />
            {/* Cota Cintura */}
            <line x1={60 - waistHalfW} y1="72" x2={60 + waistHalfW} y2="72" stroke="#D97736" strokeWidth="1" opacity="0.7" />
            {/* Cota Quadril */}
            <line x1={60 - hipHalfW} y1="108" x2={60 + hipHalfW} y2="108" stroke="#E85028" strokeWidth="1" opacity="0.85" />
            {/* Silhueta paramétrica */}
            <path d={leftPath} fill="none" stroke="#F2F0EA" strokeWidth="1.5" />
            <path d={rightPath} fill="none" stroke="#F2F0EA" strokeWidth="1.5" />
            <circle cx={60 - bustHalfW} cy="42" r="2.2" fill="#E85028" />
            <circle cx={60 + bustHalfW} cy="42" r="2.2" fill="#E85028" />
            <circle cx={60 - waistHalfW} cy="72" r="2.2" fill="#D97736" />
            <circle cx={60 + waistHalfW} cy="72" r="2.2" fill="#D97736" />
            <circle cx={60 - hipHalfW} cy="108" r="2.2" fill="#E85028" />
            <circle cx={60 + hipHalfW} cy="108" r="2.2" fill="#E85028" />
          </svg>

          <div className="mt-2 text-center">
            <div className="font-display text-2xl font-extrabold text-[#E85028] tabular-nums">
              {fit.size}
            </div>
            <div className="font-mono-tech text-[10px] text-[#F2F0EA]/55 uppercase tracking-wider">
              Modelagem Recomendada
            </div>
          </div>
        </div>

        {/* 3 Sliders Reais */}
        <div className="sm:col-span-7 flex flex-col gap-4">
          {[
            { id: 'bust', label: 'Busto', value: bust, min: 94, max: 138, set: setBust, ease: fit.bustEase },
            { id: 'waist', label: 'Cintura', value: waist, min: 78, max: 124, set: setWaist, ease: fit.waistEase },
            { id: 'hip', label: 'Quadril', value: hip, min: 104, max: 152, set: setHip, ease: fit.hipEase },
          ].map((ctrl) => (
            <div key={ctrl.id} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between font-mono-tech text-[11px]">
                <label htmlFor={`slider-${ctrl.id}`} className="text-[#F2F0EA]/80 uppercase tracking-wider">
                  {ctrl.label}
                </label>
                <div className="flex items-center gap-2.5 tabular-nums">
                  <span className="text-[#F2F0EA]/48 text-[10px]">{ctrl.ease}</span>
                  <span className="text-[#F2F0EA] font-medium">{ctrl.value} cm</span>
                </div>
              </div>
              <input
                id={`slider-${ctrl.id}`}
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={ctrl.value}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="h-1 w-full appearance-none bg-[#F2F0EA]/16 accent-[#E85028] cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Resumo de recomendação */}
      <div className="flex items-center justify-between hairline-t pt-3 font-mono-tech text-[11px]">
        <span className="text-[#F2F0EA]/64">{fit.label}</span>
        <span className="text-[#34D399]">Prisma ORM · Estoque Verificado</span>
      </div>
    </div>
  );
}
