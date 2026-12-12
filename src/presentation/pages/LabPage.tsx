import { Link, useParams } from 'react-router-dom';
import { findLab } from '@application/index';
import { NotFoundPage } from './NotFoundPage';

export function LabPage() {
  const { id = '' } = useParams();
  const lab = findLab(id);
  if (!lab) return <NotFoundPage />;

  return (
    <article className="lab-page">
      <Link to="/">← Ähli laboratoriýalar</Link>
      <h1>
        {String(lab.order).padStart(2, '0')}. {lab.title}
      </h1>
      <p className="lab-topic">{lab.mathTopic}</p>
      <p>{lab.summary}</p>
      {lab.status === 'planned' && (
        <p className="notice">
          Bu laboratoriýa taýýarlanýar. Ösüşi GitHub-daky issue-lerde yzarlaň.
        </p>
      )}
    </article>
  );
}
