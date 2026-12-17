import { Link } from 'react-router-dom';
import type { Lab } from '@application/index';
import { useI18n } from '../i18n';
import { labPath } from '../labs/labPath';

export function LabCard({ lab, done }: { lab: Lab; done: boolean }) {
  const { t } = useI18n();
  return (
    <Link to={labPath(lab.id)} className="lab-card" data-testid="lab-card">
      <span className="lab-card-top">
        <span className="lab-order">{String(lab.order).padStart(2, '0')}</span>
        <span className="lab-difficulty">{t(`difficulty.${lab.difficulty}`)}</span>
      </span>
      <h3>{t(`lab.${lab.id}.title`)}</h3>
      <p className="lab-topic">{t(`lab.${lab.id}.topic`)}</p>
      <p>{t(`lab.${lab.id}.summary`)}</p>
      <span className={`badge ${done ? 'badge-done' : `badge-${lab.status}`}`}>
        {t(done ? 'lab.status.done' : `lab.status.${lab.status}`)}
      </span>
    </Link>
  );
}
