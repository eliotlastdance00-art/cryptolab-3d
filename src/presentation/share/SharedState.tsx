import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  encodeShareState,
  SHARE_PARAM,
  type LabId,
  type SharedState,
  type ShareValue,
} from '@application/index';
import { useI18n } from '../i18n';

type Snapshot = Pick<SharedState, 'params' | 'step'>;

interface SharedContext {
  readonly lab: LabId | null;
  /** State decoded from the link the page was opened with (already validated). */
  readonly initial: Snapshot;
  /** The lab's current shareable state, written by the lab, read by the share button. */
  readonly snapshotRef: { current: Snapshot | null };
}

const Context = createContext<SharedContext>({
  lab: null,
  initial: { params: {} },
  snapshotRef: { current: null },
});

export function SharedStateProvider({
  lab,
  initial,
  children,
}: {
  lab: LabId;
  initial: Snapshot;
  children: ReactNode;
}) {
  const snapshotRef = useRef<Snapshot | null>(null);
  const [value] = useState<SharedContext>(() => ({ lab, initial, snapshotRef }));
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

interface SharedGetter {
  (name: string, fallback: string): string;
  (name: string, fallback: number): number;
  (name: string, fallback: boolean): boolean;
  (name: string, fallback: readonly string[]): readonly string[];
}

/** Initial values for a lab: from the shared link when present and of the right kind. */
export function useSharedParams(): { step: number | undefined; get: SharedGetter } {
  const { initial } = useContext(Context);
  const get = ((name: string, fallback: ShareValue): ShareValue => {
    const v = initial.params[name];
    if (v === undefined) return fallback;
    const sameKind = Array.isArray(fallback) ? Array.isArray(v) : typeof v === typeof fallback;
    return sameKind ? v : fallback;
  }) as SharedGetter;
  return { step: initial.step, get };
}

/** The lab reports what a shared link should reproduce. Cheap: a ref, no re-render. */
export function useShareSnapshot(params: Record<string, ShareValue>, step?: number) {
  const { snapshotRef } = useContext(Context);
  useEffect(() => {
    snapshotRef.current = step === undefined ? { params } : { params, step };
  });
}

export function shareUrl(state: SharedState, location: Pick<Location, 'origin' | 'pathname'>) {
  return `${location.origin}${location.pathname}#/lab/${state.lab}?${SHARE_PARAM}=${encodeShareState(state)}`;
}

/** Copies a link that reopens this lab in its current state. */
export function ShareButton() {
  const { lab, snapshotRef } = useContext(Context);
  const { language, t } = useI18n();
  const [link, setLink] = useState<string>();
  const [copied, setCopied] = useState(false);
  if (!lab) return null;

  async function share() {
    if (!lab) return;
    // The language travels with the link: the recipient sees what the sender saw.
    const state = { lab, params: {}, ...snapshotRef.current, lang: language };
    const url = shareUrl(state, window.location);
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false); // the link stays visible below to copy by hand
    }
  }

  return (
    <div className="share">
      <button className="complete" onClick={() => void share()}>
        {t(copied ? 'share.copied' : 'share.copy')}
      </button>
      {link && !copied && (
        <input className="share-link" readOnly value={link} aria-label={t('share.linkLabel')} />
      )}
    </div>
  );
}
