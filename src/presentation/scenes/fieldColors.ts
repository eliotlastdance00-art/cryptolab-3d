/** Field colours shared by the byte inspector (CSS .field-N) and 3D scenes; fixed order. */
export const FIELD_COLORS = [
  '#20b2a0',
  '#d9822b',
  '#818cf8',
  '#f472b6',
  '#facc15',
  '#38bdf8',
] as const;

export const fieldColor = (index: number): string =>
  FIELD_COLORS[index % FIELD_COLORS.length] ?? '#e6e9f2';
