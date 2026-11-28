import { useEffect, useState, useCallback, useRef } from 'react';
import { FilmGrainOverlay } from './components/FilmGrainOverlay';
import { TopBar } from './components/TopBar';
import { Act1TunnelHero } from './components/acts/Act1TunnelHero';
import { Act2LivingBook } from './components/acts/Act2LivingBook';
import { Act3FloppyStack } from './components/acts/Act3FloppyStack';
import { Act4AtelierGrid } from './components/acts/Act4AtelierGrid';
import { Act5MissionTerminal } from './components/acts/Act5MissionTerminal';
import { scrollDirector } from './core/scrollDirector';
import { StageDirectorCanvas } from './webgl/StageDirectorCanvas';
import { tactileFoley } from './audio/TactileFoleyEngine';

/**
 * Orquestrador da Ilha de Edição Magnética (darkmode.id v3.0).
 * - O canvas do Portal de Ferrofluido fica em z-[25] (pointer-events-none): quando a bolha
 *   se abre em um anel líquido gigante, a borda do ferrofluido passa FISICAMENTE PELA FRENTE
 *   dos planos em profundidade Z e da entrada do Ato II, dando a sensação real de entrar na bolha!
 */
export function App() {
  const [activeAct, setActiveAct] = useState<number>(1);
  const [isTourRunning, setIsTourRunning] = useState<boolean>(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(false);
  const [webglActive, setWebglActive] = useState<boolean>(false);
  const [tourSimulatorTicks, setTourSimulatorTicks] = useState({
    dora: 0,
    santos: 0,
    azevedo: 0,
  });
  const [tourDiskTick, setTourDiskTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageDirectorRef = useRef<StageDirectorCanvas | null>(null);

  useEffect(() => {
    scrollDirector.init();

    const unsubAct = scrollDirector.subscribeActChange((actNum) => {
      setActiveAct(actNum);
    });
    const unsubTour = scrollDirector.subscribeTourState((running) => {
      setIsTourRunning(running);
    });

    const stage = new StageDirectorCanvas();
    stageDirectorRef.current = stage;
    if (canvasRef.current) {
      const ok = stage.mount(canvasRef.current);
      setWebglActive(ok);
    }

    return () => {
      stage.dispose();
      stageDirectorRef.current = null;
      unsubAct();
      unsubTour();
      scrollDirector.destroy();
      tactileFoley.dispose();
    };
  }, []);

  const handleToggleTour = useCallback(() => {
    tactileFoley.playChipClick();
    scrollDirector.startTour([
      {
        atSeconds: 11.0,
        onTrigger: () =>
          setTourSimulatorTicks((prev) => ({ ...prev, dora: prev.dora + 1 })),
      },
      {
        atSeconds: 16.5,
        onTrigger: () =>
          setTourSimulatorTicks((prev) => ({ ...prev, santos: prev.santos + 1 })),
      },
      {
        atSeconds: 21.5,
        onTrigger: () =>
          setTourSimulatorTicks((prev) => ({ ...prev, azevedo: prev.azevedo + 1 })),
      },
      {
        atSeconds: 28.0,
        onTrigger: () => setTourDiskTick((prev) => prev + 1),
      },
    ]);
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = tactileFoley.setEnabled(!tactileFoley.isEnabled());
    setIsSoundEnabled(next);
  }, []);

  const handleJumpContact = useCallback(() => {
    tactileFoley.playChipClick();
    scrollDirector.scrollToElement('ato-5');
  }, []);

  const handleLaminaTurn = useCallback(() => {
    tactileFoley.playLaminaTurn();
  }, []);

  const handleSimulatorAudio = useCallback(
    (cue: 'wifi-down' | 'wifi-sync' | 'click' | 'parser-tick' | 'detent') => {
      if (cue === 'wifi-down') tactileFoley.playWifiToggle(false);
      else if (cue === 'wifi-sync') tactileFoley.playWifiToggle(true);
      else if (cue === 'parser-tick') tactileFoley.playParserTick();
      else if (cue === 'detent') tactileFoley.playDetent();
      else tactileFoley.playChipClick();
    },
    []
  );

  const handleDiskHover = useCallback(() => {
    tactileFoley.playFloppyHover();
  }, []);

  const handleDiskInspect = useCallback(() => {
    tactileFoley.playFloppyInspect();
  }, []);

  const handleChipClick = useCallback(() => {
    tactileFoley.playChipClick();
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0A0B0E] text-[#F2F0EA]">
      {/* Portal WebGL em z-[25]: o anel líquido envolve a lente na frente dos quadros Z que nascem lá dentro! */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[25] h-full w-full transition-opacity duration-300"
        style={{ opacity: webglActive ? 1 : 0 }}
      />

      <FilmGrainOverlay />

      <TopBar
        activeAct={activeAct}
        isTourRunning={isTourRunning}
        isSoundEnabled={isSoundEnabled}
        onToggleTour={handleToggleTour}
        onToggleSound={handleToggleSound}
        onJumpContact={handleJumpContact}
      />

      <main className="relative z-10">
        <Act1TunnelHero webglActive={webglActive} />

        <Act2LivingBook
          tourSimulatorTicks={tourSimulatorTicks}
          onLaminaTurn={handleLaminaTurn}
          onSimulatorAudio={handleSimulatorAudio}
        />

        <Act3FloppyStack
          tourDiskTick={tourDiskTick}
          onDiskHover={handleDiskHover}
          onDiskInspect={handleDiskInspect}
        />

        <Act4AtelierGrid />

        <Act5MissionTerminal onChipClick={handleChipClick} />
      </main>
    </div>
  );
}

export default App;
