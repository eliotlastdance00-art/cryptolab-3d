import { Fragment } from 'react';

/** Six groups of three digits or more: too wide for a phone screen. */
const LONG_NUMBER = /(\d{1,3}(?:[\s,]\d{3}){5,})/;
const AFTER_SEPARATOR = /(?<=[\s,])/;

/** Text whose very long numbers may wrap, but only between groups of digits. */
export function LongNumbers({ text }: { text: string }) {
  return text.split(LONG_NUMBER).map((part, i) =>
    i % 2 === 0
      ? part
      : part.split(AFTER_SEPARATOR).map((group, j) => (
          <Fragment key={`${i}-${j}`}>
            {j > 0 && <wbr />}
            {group}
          </Fragment>
        )),
  );
}
