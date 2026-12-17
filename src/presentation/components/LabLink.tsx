import { Link } from 'react-router-dom';
import type { LabId } from '@application/index';
import { useI18n } from '../i18n';
import { labPath } from '../labs/labPath';

/** A link to a lab by its name. Never name a lab by its number: the order can change. */
export function LabLink({ id }: { id: LabId }) {
  const { t } = useI18n();
  return <Link to={labPath(id)}>{t(`lab.${id}.title`)}</Link>;
}
