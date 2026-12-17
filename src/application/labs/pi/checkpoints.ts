import { within, type Checkpoint } from '../../checkpoints/Checkpoint';
import { message } from '../../shared/Message';
import { circleOn } from './surface';

/** C = πd, so one more metre of rope adds 1/π metres of diameter to any circle. */
const ropeGapCm = () => 100 / (2 * Math.PI);

export const PI_CHECKPOINTS: readonly Checkpoint[] = [
  {
    id: 'rope-around-earth',
    kind: 'number',
    prompt: message('checkpoint.why-pi-is-constant.rope-around-earth.prompt'),
    truth: ropeGapCm,
    accepts: (answer, truth) => within(truth, 1)(answer),
    explain: (truth) =>
      message('checkpoint.why-pi-is-constant.rope-around-earth.explain', {
        gap: Math.round(truth),
      }),
  },
  {
    id: 'equator',
    kind: 'number',
    prompt: message('checkpoint.why-pi-is-constant.equator.prompt'),
    truth: () => circleOn('sphere', 90).ratio,
    explain: (truth) => message('checkpoint.why-pi-is-constant.equator.explain', { truth }),
  },
];
