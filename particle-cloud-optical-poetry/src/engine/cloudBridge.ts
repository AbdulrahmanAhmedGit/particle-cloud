import cloudCodeRaw from './authentic/cloud-code.js?raw';
import cloudColorRaw from './authentic/cloud-color.js?raw';
import cloudMessageRaw from './authentic/cloud-message.js?raw';
import classicParticlesRaw from './authentic/classic-particles.js?raw';
import particleEngineRaw from './authentic/particle-engine.js?raw';

export interface CloudEvidence {
  cloud: { x: number; y: number; a: number; b: number; d: number; area: number };
  pose: {
    angle: number;
    scale: number;
    offsetX: number;
    offsetY: number;
    skewX: number;
    skewY: number;
    aspect: number;
  };
  score: number;
  samples: Float32Array;
  channel: 'light' | 'chroma' | 'blue';
  width: number;
  height: number;
}

export interface ScanResult {
  code: number | null;
  aligned: boolean;
  evidence: CloudEvidence | null;
}

export interface AuthenticCloudApi {
  cloudCode: {
    formatCode: (code: number) => string;
    textLimit: number;
    codeForText: (text: string) => number | null;
    qrPayload: (code: number, text?: string) => string;
    parseQrPayload: (payload: string) => { code?: number; text?: string } | null;
    createTexture: (code: number, stableGrains?: boolean) => HTMLCanvasElement;
    scanCloud: (image: ImageData, previous?: CloudEvidence | null) => ScanResult;
    scanCrop: (image: ImageData, location: CloudEvidence) => number | null;
    combineEvidence: (
      recent: Array<{ score: number; samples: Float32Array; time: number }>,
    ) => number | null;
  };
  cloudMessage: {
    limit: number;
    frameDuration: number;
    marker: number;
    isMarker: (word: number) => boolean;
    encode: (text: string, repair?: boolean) => number[] | null;
    blendAt: (phase: number, duration: number) => number;
    receive: () => (
      word: number,
      now: number,
    ) => { receiving: boolean; code?: number; text?: string } | null;
    gifComment: (text: string) => Uint8Array;
    fromGif: (file: File) => Promise<{ text: string; code: number } | null>;
  };
  cloudColorMap: (
    tint: string,
    background?: string,
    contrast?: number,
  ) => ((data: Uint8ClampedArray) => void) | null;
  createParticleEngine: (
    initialTexture: HTMLCanvasElement | undefined,
    options?: Record<string, unknown>,
  ) => (
    ctx: CanvasRenderingContext2D,
    seconds: number,
    texture?: HTMLCanvasElement,
    previous?: HTMLCanvasElement,
    blend?: number,
  ) => void;
  createClassicParticleEngine: (
    options?: Record<string, unknown>,
  ) => (ctx: CanvasRenderingContext2D, time: number, texture: HTMLCanvasElement) => void;
}

let cachedApi: AuthenticCloudApi | null = null;

export function getAuthenticCloudApi(): AuthenticCloudApi {
  if (cachedApi) return cachedApi;
  const factory = new Function(
    'document',
    `
    ${cloudColorRaw}
    ${cloudCodeRaw}
    ${cloudMessageRaw}
    ${particleEngineRaw}
    ${classicParticlesRaw}
    return { cloudCode, cloudMessage, cloudColorMap, createParticleEngine, createClassicParticleEngine };
    `,
  );
  cachedApi = factory(document) as AuthenticCloudApi;
  return cachedApi;
}
