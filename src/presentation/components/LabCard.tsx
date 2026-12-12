import { Link } from 'react-router-dom';
import type { Lab } from '@application/index';

export function LabCard({ lab, done }: { lab: Lab; done: boolean }) {
  return (
    <Link to={`/lab/${lab.id}`} className="lab-card" data-testid="lab-card">
      <span className="lab-order">{String(lab.order).padStart(2, '0')}</span>
      <h3>{lab.title}</h3>
      <p className="lab-topic">{lab.mathTopic}</p>
      <p>{lab.summary}</p>
      <span className={`badge ${done ? 'badge-done' : `badge-${lab.status}`}`}>
        {done ? 'Tamamlandy' : lab.status === 'available' ? 'Açyk' : 'Taýýarlanýar'}
      </span>
    </Link>
  );
}
