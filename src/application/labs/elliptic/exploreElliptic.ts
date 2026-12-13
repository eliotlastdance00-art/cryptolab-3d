import {
  addTrace,
  enumeratePoints,
  isInfinity,
  makeCurve,
  negate,
  pointOrder,
  publicKey,
  scalarMultiply,
  scalarMultiplySteps,
  sign,
  verify,
  type Curve,
  type Domain,
  type Point,
} from '@domain/elliptic';
import { sha256, toHex } from '@domain/hashing';
import { mod } from '@domain/modular';
import type { Step } from '@domain/shared/trace';
import { fail, ok, type Result } from '../../shared/Result';

export interface CurvePreset {
  readonly id: string;
  readonly label: string;
  readonly note: string;
  readonly a: number;
  readonly b: number;
  readonly p: number;
  /** Group order (prime): every point except 𝒪 generates the whole group. */
  readonly n: number;
}

export const CURVE_PRESETS: readonly CurvePreset[] = [
  {
    id: 'paar-17',
    label: 'y² = x³ + 2x + 2 (mod 17)',
    note: 'okuw kitabyndaky mysal',
    a: 2,
    b: 2,
    p: 17,
    n: 19,
  },
  {
    id: 'mini-secp-97',
    label: 'y² = x³ + 7 (mod 97)',
    note: 'Bitcoin-iň deňlemesi, kiçi meýdanda',
    a: 0,
    b: 7,
    p: 97,
    n: 79,
  },
  {
    id: 'p-127',
    label: 'y² = x³ + x + 7 (mod 127)',
    note: 'has köp nokat',
    a: 1,
    b: 7,
    p: 127,
    n: 109,
  },
];

/** A point as plain numbers for the UI; `null` is the point at infinity 𝒪. */
export type PlainPoint = { readonly x: number; readonly y: number } | null;

const plain = (P: Point): PlainPoint => (isInfinity(P) ? null : { x: Number(P.x), y: Number(P.y) });
export const formatPoint = (P: PlainPoint) => (P ? `(${P.x}, ${P.y})` : '𝒪');

interface Ctx {
  readonly preset: CurvePreset;
  readonly curve: Curve;
  readonly points: readonly { x: bigint; y: bigint }[];
}

const cache = new Map<string, Ctx>();
function context(presetId: string): Ctx | undefined {
  const cached = cache.get(presetId);
  if (cached) return cached;
  const preset = CURVE_PRESETS.find((c) => c.id === presetId);
  if (!preset) return undefined;
  const curve = makeCurve(BigInt(preset.a), BigInt(preset.b), BigInt(preset.p));
  const ctx = { preset, curve, points: enumeratePoints(curve) };
  cache.set(presetId, ctx);
  return ctx;
}

function pointAt(ctx: Ctx, index: number) {
  return Number.isInteger(index) ? ctx.points[index] : undefined;
}

// ── The curve ───────────────────────────────────────────────────────────────

export interface CurveView {
  readonly preset: CurvePreset;
  readonly points: readonly { readonly x: number; readonly y: number }[];
  /** Number of points including 𝒪 (equals preset.n). */
  readonly order: number;
}

export function exploreCurve(presetId: string): Result<CurveView> {
  const ctx = context(presetId);
  if (!ctx) return fail('Egri tapylmady.');
  return ok({
    preset: ctx.preset,
    points: ctx.points.map((q) => ({ x: Number(q.x), y: Number(q.y) })),
    order: ctx.points.length + 1,
  });
}

// ── P + Q ───────────────────────────────────────────────────────────────────

export interface AdditionView {
  readonly P: PlainPoint;
  readonly Q: PlainPoint;
  readonly R: PlainPoint;
  /** Third intersection of the line with the curve (R reflected). */
  readonly minusR: PlainPoint;
  readonly kind: 'chord' | 'tangent' | 'inverse' | 'identity';
  /** Line y = λx + c in 𝔽ₚ (undefined for a vertical line). */
  readonly lambda?: number;
  readonly intercept?: number;
  readonly lines: readonly string[];
}

export function exploreAddition(
  presetId: string,
  pIndex: number,
  qIndex: number,
): Result<AdditionView> {
  const ctx = context(presetId);
  if (!ctx) return fail('Egri tapylmady.');
  const P = pointAt(ctx, pIndex);
  const Q = pointAt(ctx, qIndex);
  if (!P || !Q) return fail('Nokatlary saýlaň.');
  const { p } = ctx.curve;
  const t = addTrace(ctx.curve, P, Q);
  const R = plain(t.result);
  const lines: string[] = [];
  let intercept: number | undefined;
  if (t.lambda !== undefined) {
    const lam = t.lambda;
    intercept = Number(mod(P.y - lam * P.x, p));
    lines.push(
      t.kind === 'tangent'
        ? `λ = (3x² + a) / 2y = (3·${P.x}² + ${ctx.preset.a}) / (2·${P.y}) ≡ ${lam} (mod ${p})`
        : `λ = (y₂ − y₁) / (x₂ − x₁) = (${Q.y} − ${P.y}) / (${Q.x} − ${P.x}) ≡ ${lam} (mod ${p})`,
      `x₃ = λ² − x₁ − x₂ ≡ ${R?.x} (mod ${p})`,
      `y₃ = λ(x₁ − x₃) − y₁ ≡ ${R?.y} (mod ${p})`,
    );
  } else {
    lines.push(`x₁ = x₂ we y₁ = −y₂: dik çyzyk, netije 𝒪 (nol nokat)`);
  }
  return ok({
    P: plain(P),
    Q: plain(Q),
    R,
    minusR: plain(negate(ctx.curve, t.result)),
    kind: t.kind,
    ...(t.lambda !== undefined ? { lambda: Number(t.lambda) } : {}),
    ...(intercept !== undefined ? { intercept } : {}),
    lines,
  });
}

// ── k·P ─────────────────────────────────────────────────────────────────────

export interface ScalarView {
  readonly G: PlainPoint;
  readonly k: number;
  readonly result: PlainPoint;
  /** G, 2G, …, kG (null entries are 𝒪). */
  readonly orbit: readonly PlainPoint[];
  readonly order: number;
  readonly binary: string;
  /** Double-and-add trace (see scalarMultiplySteps). */
  readonly trace: readonly Step[];
  /** The accumulator after each trace step, as plain numbers for the scene. */
  readonly tracePoints: readonly PlainPoint[];
}

const stepPoint = (step: Step): PlainPoint =>
  typeof step.state.x === 'bigint' && typeof step.state.y === 'bigint'
    ? { x: Number(step.state.x), y: Number(step.state.y) }
    : null;

export const MAX_SCALAR = 1000;

export function exploreScalar(presetId: string, gIndex: number, k: number): Result<ScalarView> {
  const ctx = context(presetId);
  if (!ctx) return fail('Egri tapylmady.');
  const G = pointAt(ctx, gIndex);
  if (!G) return fail('Nokat saýlaň.');
  if (!Number.isInteger(k) || k < 1 || k > MAX_SCALAR)
    return fail(`k 1 bilen ${MAX_SCALAR} aralygynda bolmaly.`);

  const orbit: PlainPoint[] = [];
  let acc: Point = G;
  for (let i = 1; i <= k; i++) {
    orbit.push(plain(acc));
    acc = addTrace(ctx.curve, acc, G).result;
  }
  const { result, trace } = scalarMultiplySteps(ctx.curve, BigInt(k), G);
  return ok({
    G: plain(G),
    k,
    result: plain(result),
    orbit,
    order: Number(pointOrder(ctx.curve, G)),
    binary: k.toString(2),
    trace,
    tracePoints: trace.map(stepPoint),
  });
}

// ── Toy ECDSA ───────────────────────────────────────────────────────────────

export interface EcdsaView {
  readonly G: PlainPoint;
  readonly n: number;
  readonly publicKey: PlainPoint;
  readonly z: number;
  readonly zHex: string;
  readonly R: PlainPoint;
  readonly r: number;
  readonly s: number;
  /** Verification of the (possibly different) checked message. */
  readonly checkedZ: number;
  readonly w: number;
  readonly u1: number;
  readonly u2: number;
  readonly verifyPoint: PlainPoint;
  readonly valid: boolean;
}

const encoder = new TextEncoder();
const hashToInt = (msg: string) => {
  const hex = toHex(sha256(encoder.encode(msg)));
  return { int: BigInt(`0x${hex}`), hex };
};

export function toyEcdsa(
  presetId: string,
  privateKey: number,
  message: string,
  nonce: number,
  checkedMessage: string = message,
): Result<EcdsaView> {
  const ctx = context(presetId);
  if (!ctx) return fail('Egri tapylmady.');
  const n = ctx.preset.n;
  const inRange = (v: number) => Number.isInteger(v) && v >= 1 && v < n;
  if (!inRange(privateKey)) return fail(`Gizlin açar d 1 bilen ${n - 1} aralygynda bolmaly.`);
  if (!inRange(nonce)) return fail(`Tötänleýin k 1 bilen ${n - 1} aralygynda bolmaly.`);
  const G = ctx.points[0];
  if (!G) return fail('Egride nokat ýok.');

  const dom: Domain = { curve: ctx.curve, G, n: BigInt(n) };
  const z = hashToInt(message);
  const sig = sign(dom, BigInt(privateKey), z.int, BigInt(nonce));
  if (!sig) return fail('Bu k bilen r ýa-da s nola deň boldy. Başga k saýlaň.');
  const Q = publicKey(dom, BigInt(privateKey));
  const checked = hashToInt(checkedMessage);
  const t = verify(dom, Q, checked.int, sig);
  return ok({
    G: plain(G),
    n,
    publicKey: plain(Q),
    z: Number(mod(z.int, BigInt(n))),
    zHex: z.hex.slice(0, 16),
    R: plain(scalarMultiply(ctx.curve, BigInt(nonce), G)),
    r: Number(sig.r),
    s: Number(sig.s),
    checkedZ: Number(mod(checked.int, BigInt(n))),
    w: Number(t.w ?? 0n),
    u1: Number(t.u1 ?? 0n),
    u2: Number(t.u2 ?? 0n),
    verifyPoint: t.point ? plain(t.point) : null,
    valid: t.valid,
  });
}
