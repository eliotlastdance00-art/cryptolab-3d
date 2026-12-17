import { cheaterSurvival } from '@domain/zk';
import type { Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';
import { nonceReuse, schnorrKeys } from './exploreZk';

const SECRET = 123;

export const ZK_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'cheater-10-rounds',
    kind: 'number',
    prompt: message('checkpoint.zero-knowledge.cheater-10-rounds.prompt'),
    truth: () => Math.round(1 / cheaterSurvival(10)),
    explain: (truth) => message('checkpoint.zero-knowledge.cheater-10-rounds.explain', { truth }),
  },
  {
    id: 'nonce-reuse',
    kind: 'bool',
    prompt: message('checkpoint.zero-knowledge.nonce-reuse.prompt'),
    truth: () => {
      const keys = schnorrKeys(SECRET);
      return keys.ok && nonceReuse(keys.value, 7).extracted === keys.value.secret;
    },
    explain: () => message('checkpoint.zero-knowledge.nonce-reuse.explain'),
  },
];
