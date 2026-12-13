import { AdditiveBlending, CanvasTexture, Color, ShaderMaterial, type IUniform } from 'three';

/** Story palette: one place for the 3D colours (CSS mirrors them in .story-*). */
export const STORY_COLORS = {
  void: '#060914',
  data: '#5eead4',
  structure: '#818cf8',
  genesis: '#fbbf24',
  miss: '#f472b6',
  ink: '#e6e9f2',
} as const;

const GLYPHS = '0123456789abcdef';
const CELLS = 4;

/** A 4×4 atlas of the hex digits, drawn once on a canvas. */
export function createGlyphAtlas(): CanvasTexture {
  const size = 256;
  const cell = size / CELLS;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${cell * 0.72}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    [...GLYPHS].forEach((g, i) => {
      ctx.fillText(g, (i % CELLS) * cell + cell / 2, Math.floor(i / CELLS) * cell + cell / 2 + 2);
    });
  }
  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Points drawn as hex digits. Each point carries a glyph index and a seed;
 * digits flicker and cycle slowly. `uDissolve` (0→1) lifts and fades the points
 * from the bottom up, for the moment the silhouette leaves.
 */
export function createGlyphMaterial(atlas: CanvasTexture, color: string, size: number) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uAtlas: { value: atlas },
      uColor: { value: new Color(color) },
      uTime: { value: 0 },
      uSize: { value: size },
      uOpacity: { value: 1 },
      uDissolve: { value: 0 },
      uMotion: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float glyph;
      attribute float seed;
      uniform float uTime;
      uniform float uSize;
      uniform float uDissolve;
      uniform float uMotion;
      varying float vGlyph;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float d = clamp(uDissolve * 1.8 - seed * 0.8, 0.0, 1.0);
        p.y += d * d * 2.6;
        p.x += sin(seed * 41.0 + uTime) * d * 0.5;
        p.z += cos(seed * 29.0 + uTime) * d * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize / max(-mv.z, 0.1);
        vGlyph = mod(glyph + floor(uTime * 1.5 * uMotion + seed * 16.0), 16.0);
        float flicker = 0.72 + 0.28 * sin(uTime * 3.1 * uMotion + seed * 57.0);
        vAlpha = flicker * (1.0 - d);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vGlyph;
      varying float vAlpha;
      void main() {
        vec2 cell = vec2(mod(vGlyph, 4.0), floor(vGlyph / 4.0));
        vec2 uv = vec2((cell.x + gl_PointCoord.x) / 4.0, 1.0 - (cell.y + gl_PointCoord.y) / 4.0);
        float a = texture2D(uAtlas, uv).a * vAlpha * uOpacity;
        if (a < 0.04) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
}

/** Deterministic pseudo-random numbers, so the scene looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GlyphUniforms {
  readonly uTime: IUniform<number>;
  readonly uOpacity: IUniform<number>;
  readonly uDissolve: IUniform<number>;
  readonly uMotion: IUniform<number>;
}

/** Typed view of the glyph material's uniforms (they are created in createGlyphMaterial). */
export const glyphUniforms = (material: unknown): GlyphUniforms =>
  (material as ShaderMaterial).uniforms as unknown as GlyphUniforms;
