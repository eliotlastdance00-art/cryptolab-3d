import { useI18n } from '../../i18n';

/** Digits split into groups of ten, so they can be read and may wrap on a phone. */
const groupsOfTen = (digits: string): string => digits.replace(/(\d{10})(?=\d)/g, '$1 ');

/** A number cut to `places` decimals; the first `certain` ones stand out from the rest. */
export function DigitText({
  value,
  certain,
  places,
}: {
  value: string;
  certain: number;
  places: number;
}) {
  const { formatDecimal } = useI18n();
  const [whole = '', decimals = ''] = value.split('.');
  const point = formatDecimal(0.5, 1).charAt(1);
  const good = certain > 0 ? `${whole}${point}${decimals.slice(0, Math.min(certain, places))}` : '';
  const rest =
    certain > 0 ? decimals.slice(certain, places) : `${whole}${point}${decimals.slice(0, places)}`;
  return (
    <span className="digit-text">
      <strong>{good}</strong>
      {rest}
    </span>
  );
}

const SHOWN_WHOLE = 1_000;
const SHOWN_START = 300;
const SHOWN_END = 50;

/** π written out; past 1,000 decimals only the start and the end are shown. */
export function DigitBlock({ value }: { value: string }) {
  const { t, formatDecimal } = useI18n();
  const decimals = value.slice(2);
  const whole = decimals.length <= SHOWN_WHOLE;
  return (
    <p className="digit-block" data-testid="digits">
      3{formatDecimal(0.5, 1).charAt(1)}
      {groupsOfTen(whole ? decimals : decimals.slice(0, SHOWN_START))}
      {!whole && (
        <>
          <span className="digit-gap">
            {t('digits.gap', { count: decimals.length - SHOWN_START - SHOWN_END })}
          </span>
          {groupsOfTen(decimals.slice(-SHOWN_END))}
        </>
      )}
    </p>
  );
}

const BEFORE = 20;
const AFTER = 20;

/** The decimals around one place (from 1). `length` of them, starting there, are marked. */
export function DigitWindow({
  value,
  at,
  length,
  wrong = false,
}: {
  value: string;
  at: number;
  length: number;
  wrong?: boolean;
}) {
  const decimals = value.slice(value.indexOf('.') + 1);
  const start = at - 1;
  return (
    <span className="digit-text">
      {start > BEFORE && '…'}
      {decimals.slice(Math.max(start - BEFORE, 0), start)}
      <strong className={wrong ? 'is-wrong' : undefined}>
        {decimals.slice(start, start + length)}
      </strong>
      {decimals.slice(start + length, start + AFTER)}…
    </span>
  );
}
