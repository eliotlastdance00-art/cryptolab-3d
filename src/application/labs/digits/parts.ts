/** The lab's path, in order. Any part can be opened at any time. */
export const DIGIT_PARTS = ['predict', 'squeeze', 'break', 'faster', 'check', 'open'] as const;
export type DigitPart = (typeof DIGIT_PARTS)[number];

/** How many decimals of π does Archimedes' 96-sided polygon fix? */
export const DECIMAL_GUESSES = [2, 10, 95] as const;
export type DecimalGuess = (typeof DECIMAL_GUESSES)[number];
