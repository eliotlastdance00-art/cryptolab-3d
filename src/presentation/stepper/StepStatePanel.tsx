import type { Step, StepValue } from '@application/index';

interface Props {
  readonly step: Step | undefined;
  readonly previous?: Step | undefined;
  /** State keys not worth a cell (e.g. the block index). */
  readonly hide?: readonly string[];
  readonly label: string;
  /** How to show a value (e.g. 32-bit words as hex); defaults to plain text. */
  readonly format?: (name: string, value: StepValue) => string;
}

const plain = (_name: string, value: StepValue) => String(value);

/** Register/variable panel: the step's state, with values changed by this step highlighted. */
export function StepStatePanel({ step, previous, hide = [], label, format = plain }: Props) {
  if (!step) return null;
  const entries = Object.entries(step.state).filter(([k]) => !hide.includes(k));
  return (
    <dl className="registers" aria-label={label}>
      {entries.map(([name, value]) => {
        const changed = previous !== undefined && previous.state[name] !== value;
        return (
          <div key={name} className={changed ? 'register is-changed' : 'register'}>
            <dt>{name}</dt>
            <dd>{format(name, value)}</dd>
          </div>
        );
      })}
    </dl>
  );
}
