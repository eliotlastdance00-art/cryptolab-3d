import { cheaterSurvival } from '@domain/zk';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { nonceReuse, schnorrKeys } from './exploreZk';

const SECRET = 123;

export const ZK_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'cheater-10-rounds',
    kind: 'number',
    prompt:
      'Gizlini bilmeýän aldawçynyň gowakda 10 raundyň hemmesinden şowly geçmek ähtimallygy 1/N. N näçe?',
    truth: () => Math.round(1 / cheaterSurvival(10)),
    explain: (t) =>
      `N = ${t} = 2¹⁰: her raundda 1/2 ähtimallyk bilen tötänleýin dogry çykýar. 30 raundda bu ähtimallyk milliarddan birden hem az.`,
  },
  {
    id: 'nonce-reuse',
    kind: 'bool',
    prompt:
      'Schnorr-da şol bir gizlin k (nonce) bilen iki dürli challenge-e jogap berilse, gizlin açary hasaplap bolarmy?',
    truth: () => {
      const keys = schnorrKeys(SECRET);
      return keys.ok && nonceReuse(keys.value, 7).extracted === keys.value.secret;
    },
    explain: () =>
      'Hawa: s₁ − s₂ = (c₁ − c₂)·x, diýmek x = (s₁ − s₂)/(c₁ − c₂) mod q. 2010-njy ýylda PlayStation 3 ECDSA açary şeýle ýalňyş sebäpli döwüldi.',
  },
];
