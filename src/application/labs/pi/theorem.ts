import type { ClaimStatus } from '../../claims/Claim';
import type { Proof } from '../../proofs/Proof';
import { message } from '../../shared/Message';
import type { Source } from '../../shared/Source';

/** C = πd: the ratio is the same for every circle in the plane. */
export const PI_STATUS: ClaimStatus = {
  kind: 'proved',
  proof: message('pi.theorem.statement'),
  source: {
    label: 'D. Richeson · Circular reasoning: who first proved that C/d is a constant?',
    url: 'https://arxiv.org/abs/1303.0904',
  },
};

export const PI_SOURCES: Readonly<Record<'length' | 'reuleaux' | 'sphere', Source>> = {
  length: { label: 'Wikipedia · Arc length', url: 'https://en.wikipedia.org/wiki/Arc_length' },
  reuleaux: {
    label: 'Wikipedia · Barbier’s theorem',
    url: 'https://en.wikipedia.org/wiki/Barbier%27s_theorem',
  },
  sphere: {
    label: 'J. D. Cook · Circles in non-Euclidean geometry',
    url: 'https://www.johndcook.com/blog/2022/08/28/non-euclidean-circles/',
  },
};

/**
 * Length is defined as the least upper bound of inscribed polygons' perimeters.
 * "All circles are similar" alone is not a proof: it says nothing about the
 * length of a curve until this definition does (see Richeson).
 */
export const PI_PROOF: Proof = [
  {
    id: 'bound',
    needs: ['perimeters'],
    text: message('pi.proof.bound'),
    reason: message('pi.proof.bound.why'),
  },
  {
    id: 'scaling',
    needs: [],
    text: message('pi.proof.scaling'),
    reason: message('pi.proof.scaling.why'),
  },
  {
    id: 'ratio',
    needs: ['bound', 'diameter'],
    text: message('pi.proof.ratio'),
    reason: message('pi.proof.ratio.why'),
  },
  {
    id: 'many-sides',
    needs: [],
    isFalse: true,
    text: message('pi.proof.many-sides'),
    reason: message('pi.proof.many-sides.why'),
  },
  {
    id: 'perimeters',
    needs: ['scaling', 'polygons'],
    text: message('pi.proof.perimeters'),
    reason: message('pi.proof.perimeters.why'),
  },
  {
    id: 'enlarged',
    needs: [],
    text: message('pi.proof.enlarged'),
    reason: message('pi.proof.enlarged.why'),
  },
  {
    id: 'diameter',
    needs: ['scaling', 'enlarged'],
    text: message('pi.proof.diameter'),
    reason: message('pi.proof.diameter.why'),
  },
  {
    id: 'polygons',
    needs: ['enlarged'],
    text: message('pi.proof.polygons'),
    reason: message('pi.proof.polygons.why'),
  },
];
