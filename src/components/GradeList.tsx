import type { Grade } from '../services/records.types';
import { date } from '../pages/format';

export const GradeList = ({ grades }: { grades: Grade[] }) => grades.length === 0
  ? <p className="text-sm text-ink-muted">Aucun grade enregistré.</p>
  : (
    <ol className="divide-y divide-line">
      {grades.map((g, i) => (
        <li key={g.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
          <span className="font-semibold">{g.grade}{i === 0 && <span className="ml-2 rounded-full bg-success-subtle px-2 py-0.5 text-xs text-success">actuel</span>}</span>
          <span className="text-ink-soft">{date(g.date)}{g.note && ` · ${g.note}`}</span>
        </li>
      ))}
    </ol>
  );
