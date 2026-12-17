import { useEffect, useState } from 'react';
import { isChallengeMet, markChallengeMet, type Challenge, type LabId } from '@application/index';
import { useDependencies } from '../app/dependencies';
import { useI18n } from '../i18n';

/** A live goal checked against the lab's own state; met once, remembered. */
export function ChallengeCard<S>({
  lab,
  challenge,
  state,
}: {
  lab: LabId;
  challenge: Challenge<S>;
  state: S;
}) {
  const { progress } = useDependencies();
  const { t, translate } = useI18n();
  const [met, setMet] = useState(() => isChallengeMet(progress, lab, challenge.id));
  const passing = challenge.check(state);
  // Once met, stays met (adjusting state during render, no extra effect pass).
  if (passing && !met) setMet(true);

  useEffect(() => {
    if (met) markChallengeMet(progress, lab, challenge.id);
  }, [met, progress, lab, challenge.id]);

  return (
    <div className={met ? 'challenge is-met' : 'challenge'} data-testid="challenge">
      <p>
        <strong>{t('challenge.label')}</strong> {translate(challenge.goal)}
      </p>
      <p className="muted" aria-live="polite">
        {t(met ? 'challenge.met' : 'challenge.hint')}
      </p>
    </div>
  );
}
