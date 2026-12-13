import { bytesFromHex, HEADER_BYTES, parseBlockHeader, type DecodedField } from '@domain/bytes';
import { meetsTarget, targetFromCompact, targetHex } from '@domain/pow';
import { fail, ok, type Result } from '../../shared/Result';

export interface HeaderPreset {
  readonly id: string;
  readonly label: string;
  readonly hex: string;
}

export const HEADER_PRESETS: readonly HeaderPreset[] = [
  {
    id: 'genesis',
    label: 'Genesis bloky (#0, 2009)',
    hex: '0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c',
  },
  {
    id: '979845',
    label: 'Blok #979845',
    hex: '00000028dbefe7e0614e0b2775c62c2aa71b8c220997f5defaf501000000000000000000aff63b1169098b2c3c8d8812abc22593466eb37ae291afacb37fc18e9ced04452c771d6b09170217dd3a012d',
  },
];

export interface InspectedField {
  readonly key: string;
  readonly label: string;
  readonly start: number;
  readonly end: number;
  /** Bytes as stored on the wire / in memory. */
  readonly hex: string;
  /** As explorers print it (reversed for hashes). */
  readonly displayHex: string;
  readonly reversed: boolean;
  /** What the bytes mean, in words. */
  readonly meaning: string;
}

export interface HeaderInspection {
  readonly hex: string;
  readonly fields: readonly InspectedField[];
  readonly hash: string;
  readonly target: string;
  /** hash ≤ target: the proof of work holds. */
  readonly valid: boolean;
}

const LABELS: Record<string, string> = {
  version: 'Wersiýa',
  prevBlock: 'Öňki blogyň hash-y',
  merkleRoot: 'Merkle kök',
  time: 'Wagt',
  bits: 'Kynlyk (nBits)',
  nonce: 'Nonce',
};

const utc = (seconds: bigint) =>
  `${new Date(Number(seconds) * 1000).toISOString().replace('T', ' ').slice(0, 19)} UTC`;

function meaning(f: DecodedField): string {
  const v = f.value ?? 0n;
  switch (f.key) {
    case 'version':
      return `${v} (0x${v.toString(16)}): haýsy düzgünleri goldaýandygyny bildirýär`;
    case 'prevBlock':
      return /^0+$/.test(f.hex)
        ? 'ähli nol: genesis-den öň blok ýok'
        : 'zynjyry öňki bloga baglaýar';
    case 'merkleRoot':
      return 'blogyň ähli geleşikleriniň bir hash-y';
    case 'time':
      return `${v} sekunt = ${utc(v)}`;
    case 'bits':
      return `0x${v.toString(16)} → target ${targetHex(targetFromCompact(Number(v))).replace(/0+$/, '')}…`;
    case 'nonce':
      return `${v.toLocaleString('en-US')}: miner hash ≤ target bolýança üýtgedýär`;
    default:
      return '';
  }
}

/** Use case: lay out an 80-byte header field by field, with what each part means. */
export function inspectHeader(hex: string): Result<HeaderInspection> {
  const clean = hex.replace(/\s+/g, '').toLowerCase();
  if (!/^[0-9a-f]*$/.test(clean)) return fail('Diňe hex belgiler (0–9, a–f) bolmaly.');
  if (clean.length !== HEADER_BYTES * 2)
    return fail(`Blok sözbaşysy ${HEADER_BYTES} baýt (${HEADER_BYTES * 2} hex belgi) bolmaly.`);

  const header = parseBlockHeader(bytesFromHex(clean));
  const bits = header.fields.find((f) => f.key === 'bits')?.value ?? 0n;
  const target = targetFromCompact(Number(bits));
  return ok({
    hex: clean,
    hash: header.hash,
    target: targetHex(target),
    valid: meetsTarget(header.hash, target),
    fields: header.fields.map((f) => ({
      key: f.key,
      label: LABELS[f.key] ?? f.key,
      start: f.start,
      end: f.end,
      hex: f.hex,
      displayHex: f.displayHex,
      reversed: f.encoding === 'hash',
      meaning: meaning(f),
    })),
  });
}
