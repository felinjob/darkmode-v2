export interface WebGLCapabilities {
  supported: boolean;
  isSoftware: boolean;
  reducedMotion: boolean;
  shouldUseWebGL: boolean;
}

const SOFTWARE_RENDERER_PATTERN =
  /swiftshader|llvmpipe|software|mesa offscreen|microsoft basic render|angle \(.*software/i;

let cachedCapabilities: WebGLCapabilities | null = null;

/**
 * Detecta suporte WebGL real, GPUs emuladas por software (SwiftShader/llvmpipe)
 * e preferência de movimento reduzido do sistema operacional.
 */
export function detectWebGLCapabilities(): WebGLCapabilities {
  if (cachedCapabilities) return cachedCapabilities;

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof document === 'undefined') {
    cachedCapabilities = {
      supported: false,
      isSoftware: false,
      reducedMotion,
      shouldUseWebGL: false,
    };
    return cachedCapabilities;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2', { powerPreference: 'high-performance' }) as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl', { powerPreference: 'high-performance' }) as WebGLRenderingContext | null);

    if (!gl) {
      cachedCapabilities = {
        supported: false,
        isSoftware: false,
        reducedMotion,
        shouldUseWebGL: false,
      };
      return cachedCapabilities;
    }

    let isSoftware = false;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
      isSoftware = SOFTWARE_RENDERER_PATTERN.test(renderer);
    }

    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();

    cachedCapabilities = {
      supported: true,
      isSoftware,
      reducedMotion,
      shouldUseWebGL: !isSoftware && !reducedMotion,
    };
    return cachedCapabilities;
  } catch {
    cachedCapabilities = {
      supported: false,
      isSoftware: false,
      reducedMotion,
      shouldUseWebGL: false,
    };
    return cachedCapabilities;
  }
}
