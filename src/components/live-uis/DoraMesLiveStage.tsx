import { useEffect, useState, useCallback, useRef } from 'react';
import { Wifi, WifiOff, Check, RefreshCw, Layers } from 'lucide-react';

export interface LiveStageControlProps {
  tourTriggerTick?: number;
  onAudioCue?: (cue: 'wifi-down' | 'wifi-sync' | 'click') => void;
}

interface BaleItem {
  id: string;
  code: string;
  stage: string;
  pieces: number;
  status: 'pending' | 'queued' | 'synced';
}

const INITIAL_BALES: BaleItem[] = [
  { id: 'b1', code: 'Fardo 01/12', stage: 'Corte · Mesa A', pieces: 100, status: 'synced' },
  { id: 'b2', code: 'Fardo 02/12', stage: 'Costura · Reta 03', pieces: 100, status: 'synced' },
  { id: 'b3', code: 'Fardo 03/12', stage: 'Facção Externa · R04', pieces: 100, status: 'pending' },
  { id: 'b4', code: 'Fardo 04/12', stage: 'Costura · Overlock 02', pieces: 100, status: 'pending' },
  { id: 'b5', code: 'Fardo 05/12', stage: 'Revisão · Qualidade', pieces: 100, status: 'pending' },
];

/**
 * Simulador Vivo 01 · Dora MES (Arquitetura Offline-First / Chão de Fábrica).
 * O visitante derruba o Wi-Fi, aponta fardos no cache local (IndexedDB) e religa o sinal
 * para observar o disparo de sincronização <45ms.
 */
export function DoraMesLiveStage({ tourTriggerTick = 0, onAudioCue }: LiveStageControlProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [bales, setBales] = useState<BaleItem[]>(INITIAL_BALES);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncMs, setLastSyncMs] = useState<number | null>(41);
  const lastTourTickRef = useRef(0);

  const queuedCount = bales.filter((b) => b.status === 'queued').length;
  const syncedCount = bales.filter((b) => b.status === 'synced').length;

  const triggerSync = useCallback(() => {
    setIsSyncing(true);
    window.setTimeout(() => {
      const measuredMs = 34 + Math.floor(Math.random() * 9); // 34..42ms realista
      setBales((prev) =>
        prev.map((item) => (item.status === 'queued' ? { ...item, status: 'synced' } : item))
      );
      setLastSyncMs(measuredMs);
      setIsSyncing(false);
      onAudioCue?.('wifi-sync');
    }, 360);
  }, [onAudioCue]);

  const handleToggleWifi = useCallback(() => {
    setIsOnline((prev) => {
      const next = !prev;
      if (!next) {
        onAudioCue?.('wifi-down');
      } else {
        triggerSync();
      }
      return next;
    });
  }, [onAudioCue, triggerSync]);

  const handleRegisterBale = useCallback(
    (id: string) => {
      setBales((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (item.status === 'synced') return item;
          return { ...item, status: isOnline ? 'synced' : 'queued' };
        })
      );
      if (isOnline) {
        setLastSyncMs(36 + Math.floor(Math.random() * 8));
        onAudioCue?.('wifi-sync');
      } else {
        onAudioCue?.('click');
      }
    },
    [isOnline, onAudioCue]
  );

  // Coreografia automática durante o Modo Diretor (Tour 45s)
  useEffect(() => {
    if (tourTriggerTick === 0 || tourTriggerTick === lastTourTickRef.current) return;
    lastTourTickRef.current = tourTriggerTick;

    setBales(INITIAL_BALES);
    setIsOnline(false);
    onAudioCue?.('wifi-down');

    const t1 = window.setTimeout(() => {
      setBales((prev) =>
        prev.map((b) => (b.id === 'b3' || b.id === 'b4' ? { ...b, status: 'queued' } : b))
      );
    }, 900);

    const t2 = window.setTimeout(() => {
      setIsOnline(true);
      triggerSync();
    }, 2500);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [tourTriggerTick, onAudioCue, triggerSync]);

  return (
    <div className="flex flex-col gap-5">
      {/* Cabeçalho Operacional do Lote */}
      <div className="flex flex-wrap items-center justify-between gap-3 hairline-b pb-4">
        <div>
          <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-wider">
            <Layers className="h-3.5 w-3.5 text-[#E85028]" />
            <span className="text-[#F2F0EA]">Lote #408 · Malha Pima</span>
            <span className="text-[#F2F0EA]/35">·</span>
            <span className="text-[#F2F0EA]/55 tabular-nums">{syncedCount}/5 apontados</span>
          </div>
          <div
            data-callout-anchor="dora-sync"
            className="mt-1.5 flex items-center gap-2 font-mono-tech text-[11px]"
          >
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                isOnline ? 'bg-[#34D399]' : 'bg-[#D97736] animate-pulse'
              }`}
            />
            {isSyncing ? (
              <span className="text-[#34D399] inline-flex items-center gap-1.5">
                <RefreshCw className="h-3 w-3 animate-spin" />
                Sincronizando fila IndexedDB → Firestore...
              </span>
            ) : isOnline ? (
              <span className="text-[#34D399]">
                ONLINE · Firestore sincronizado em {lastSyncMs ?? 38}ms
              </span>
            ) : (
              <span className="text-[#D97736]">
                OFFLINE · Cache local blindado (IndexedDB ativo)
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleWifi}
          className={`inline-flex items-center gap-2 px-3.5 py-2 font-mono-tech text-xs transition-colors cursor-pointer ${
            isOnline
              ? 'bg-[#E85028] text-[#0A0B0E] font-medium hover:bg-[#f0623c]'
              : 'bg-[#34D399] text-[#0A0B0E] font-medium hover:bg-[#4ee0aa]'
          }`}
        >
          {isOnline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
          <span>{isOnline ? 'Cortar Wi-Fi do Galpão' : 'Religar Sinal & Sincronizar'}</span>
        </button>
      </div>

      {/* Barra de fila offline */}
      <div
        data-callout-anchor="dora-queue"
        className="flex items-center justify-between bg-[#0A0B0E] px-4 py-2.5 hairline-l font-mono-tech text-[11px]"
      >
        <span className="text-[#F2F0EA]/64">
          {queuedCount > 0
            ? `Offline Cache Queue: ${queuedCount} apontamento${queuedCount > 1 ? 's' : ''} retido${queuedCount > 1 ? 's' : ''} no aparelho`
            : isOnline
            ? 'Fila local zerada · 0 fichas de papel emitidas neste lote'
            : 'Sem sinal — clique nos fardos abaixo para testar o registro offline'}
        </span>
        <span className="tabular-nums text-[#E85028]">
          {queuedCount > 0 ? `${queuedCount} PEND.` : 'SYNC OK'}
        </span>
      </div>

      {/* Lista de Fardos clicáveis */}
      <div className="divide-y divide-[#F2F0EA]/10 hairline-t">
        {bales.map((bale) => {
          const isSynced = bale.status === 'synced';
          const isQueued = bale.status === 'queued';
          return (
            <div
              key={bale.id}
              className="flex items-center justify-between gap-3 py-3 text-sm transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-tech text-xs text-[#F2F0EA]">{bale.code}</span>
                  <span className="text-xs text-[#F2F0EA]/48 truncate">{bale.stage}</span>
                </div>
                <span className="font-mono-tech text-[10px] text-[#F2F0EA]/38 tabular-nums">
                  {bale.pieces} peças · rastreio por QR
                </span>
              </div>

              {isSynced ? (
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#34D399]">
                  <Check className="h-3.5 w-3.5" />
                  SYNC
                </span>
              ) : isQueued ? (
                <span className="font-mono-tech text-[11px] text-[#D97736] bg-[#D97736]/10 px-2.5 py-1">
                  RETIDO OFFLINE
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRegisterBale(bale.id)}
                  className="font-mono-tech text-[11px] text-[#F2F0EA] hover:text-[#E85028] hairline-l pl-3 py-1 transition-colors cursor-pointer"
                >
                  + Apontar Fardo
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
