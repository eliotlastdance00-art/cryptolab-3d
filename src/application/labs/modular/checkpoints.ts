import { mod, modInverse, modPow } from '@domain/modular';
import type { Checkpoint } from '../../checkpoints/Checkpoint';

export const MODULAR_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'reduce-47-12',
    kind: 'number',
    prompt: '47 mod 12 näçä deň? (sagat 12 sagatlyk bolsa, 47 sagatdan soň dil nirede durar?)',
    truth: () => Number(mod(47n, 12n)),
    explain: (t) =>
      `47 = 3 · 12 + ${t}, şonuň üçin 47 mod 12 = ${t}. Galyndy hemişe 0…11 aralygynda.`,
  },
  {
    id: 'inverse-3-11',
    kind: 'number',
    prompt: '3⁻¹ (mod 11) näçä deň? Ýagny 3 · x ≡ 1 (mod 11) bolar ýaly x-i tapyň.',
    truth: () => Number(modInverse(3n, 11n) ?? -1n),
    explain: (t) =>
      `3 · ${t} = ${3 * t} = 11 + 1 ≡ 1 (mod 11). ECDSA gol çekende s = k⁻¹(z + r·d) şeýle ters ulanýar.`,
  },
  {
    id: 'power-2-10-7',
    kind: 'number',
    prompt: '2¹⁰ mod 7 näçä deň?',
    truth: () => Number(modPow(2n, 10n, 7n)),
    explain: (t) =>
      `2¹⁰ = 1024 = 146 · 7 + ${t}. Uly derejeleri "kwadrata göter we köpelt" usuly bilen her ädimde mod alyp hasaplaýarys.`,
  },
];
