/** The lab's path, in order. Any part can be opened at any time. */
export const PI_PARTS = ['predict', 'scale', 'break', 'theorem', 'proof', 'surface'] as const;
export type PiPart = (typeof PI_PARTS)[number];

/** What happens to circumference ÷ diameter when the circle grows? */
export const RATIO_GUESSES = ['grows', 'same', 'shrinks'] as const;
export type RatioGuess = (typeof RATIO_GUESSES)[number];
export const isRightGuess = (guess: RatioGuess): boolean => guess === 'same';
