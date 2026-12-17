import { useI18n } from '../i18n';
import type { ComputeState } from './useCompute';

/** What a running or broken-off job shows: nothing for quick ones, then a bar with a stop button. */
export function ComputeStatus({
  status,
  share,
  onStop,
}: Pick<ComputeState<unknown>, 'status' | 'share'> & { onStop: () => void }) {
  const { t } = useI18n();
  if (status === 'failed')
    return (
      <p className="error" role="alert">
        {t('compute.failed')}
      </p>
    );
  if (status !== 'running' || share === undefined) return null;
  return (
    <div className="compute-status">
      <progress value={share} aria-label={t('compute.progress')} />
      <button type="button" className="tab" onClick={onStop}>
        {t('compute.stop')}
      </button>
    </div>
  );
}
