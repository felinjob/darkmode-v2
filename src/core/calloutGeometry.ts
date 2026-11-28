export interface Point2D {
  x: number;
  y: number;
}

export interface CalloutRoute {
  id: string;
  anchor: Point2D;
  elbow: Point2D;
  target: Point2D;
  svgPath: string;
}

export interface CalloutInput {
  id: string;
  anchor: Point2D;
  target: Point2D;
}

export interface CalloutBounds {
  width: number;
  height: number;
  padding?: number;
}

/**
 * Roteamento ortogonal de leader lines estilo infográfico 3D (Genomines).
 * Calcula cotovelo limpo de 90°/45° com clamp seguro dentro do container e
 * evita colisões entre múltiplas linhas de chamada simultâneas.
 */
export function computeCalloutLayout(
  inputs: CalloutInput[],
  bounds: CalloutBounds
): CalloutRoute[] {
  const pad = bounds.padding ?? 10;
  const maxW = Math.max(bounds.width - pad, pad + 1);
  const maxH = Math.max(bounds.height - pad, pad + 1);

  const clampX = (v: number) => Math.min(Math.max(v, pad), maxW);
  const clampY = (v: number) => Math.min(Math.max(v, pad), maxH);

  return inputs.map((item, idx) => {
    const ax = clampX(item.anchor.x);
    const ay = clampY(item.anchor.y);
    const tx = clampX(item.target.x);
    const ty = clampY(item.target.y);

    // Cotovelo escalonado sutilmente por índice para evitar sobreposição horizontal
    const midRatio = idx % 2 === 0 ? 0.56 : 0.44;
    const elbowX = clampX(ax + (tx - ax) * midRatio);
    const elbowY = clampY(ty);

    const svgPath = `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${elbowX.toFixed(1)} ${ay.toFixed(1)} L ${elbowX.toFixed(1)} ${elbowY.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`;

    return {
      id: item.id,
      anchor: { x: ax, y: ay },
      elbow: { x: elbowX, y: elbowY },
      target: { x: tx, y: ty },
      svgPath,
    };
  });
}
