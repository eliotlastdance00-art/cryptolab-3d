/**
 * Keeps a scene's subject inside the part of the stage the page leaves open.
 * On wide screens the caption panel covers the left and the timeline the
 * bottom; on narrow ones the stage stands alone (styles.css, `.story`).
 */
export interface Box {
  readonly width: number;
  readonly height: number;
}

/** `.story` switches to one column at this width. */
const ONE_COLUMN = 820;
/** The panel's grid column (30rem) and the timeline's height, in CSS pixels. */
const PANEL = 480;
const TIMELINE = 84;

/** What the page covers, in pixels. */
export function covered(stage: Box): { readonly left: number; readonly bottom: number } {
  return stage.width > ONE_COLUMN ? { left: PANEL, bottom: TIMELINE } : { left: 0, bottom: 0 };
}

/** The visible part of the stage, in pixels. */
export function openFrame(stage: Box): Box {
  const { left, bottom } = covered(stage);
  return { width: Math.max(1, stage.width - left), height: Math.max(1, stage.height - bottom) };
}

/** Taller than wide (roughly): side-by-side subjects should stack. */
export const isTall = (stage: Box): boolean => {
  const open = openFrame(stage);
  return open.width < open.height * 1.1;
};

/** How far a camera must stand for `subject` (world units) to fit the open frame. */
export function fitDistance(subject: Box, stage: Box, fovDegrees: number): number {
  const open = openFrame(stage);
  const unitsPerPixel = (2 * Math.tan((fovDegrees * Math.PI) / 360)) / Math.max(1, stage.height);
  return Math.max(
    subject.width / (open.width * unitsPerPixel),
    subject.height / (open.height * unitsPerPixel),
  );
}
