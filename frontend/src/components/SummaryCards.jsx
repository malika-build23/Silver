import { CalendarCheck2, CheckSquare, UserCheck, UserX } from 'lucide-react';

export function SummaryCards({ tasks }) {
  const totalTasks = tasks.length;
  const assignedTasks = tasks.filter(
    (item) => item.owner && item.owner.toLowerCase() !== 'unassigned',
  ).length;
  const unassignedTasks = totalTasks - assignedTasks;
  const tasksWithDeadlines = tasks.filter(
    (item) =>
      item.deadline &&
      item.deadline !== 'Not specified' &&
      item.deadline_status !== 'not_specified',
  ).length;

  const cards = [
    {
      key: 'total',
      label: 'Total Tasks',
      count: totalTasks,
      caption: 'Extracted action items',
      accent: 'burgundy',
      Icon: CheckSquare,
    },
    {
      key: 'assigned',
      label: 'Assigned Tasks',
      count: assignedTasks,
      caption: 'Tasks with an identified owner',
      accent: 'navy',
      Icon: UserCheck,
    },
    {
      key: 'unassigned',
      label: 'Unassigned Tasks',
      count: unassignedTasks,
      caption: 'Awaiting owner assignment',
      accent: 'sand',
      Icon: UserX,
    },
    {
      key: 'deadlines',
      label: 'Tasks with Deadlines',
      count: tasksWithDeadlines,
      caption: 'Resolved or dated deliverables',
      accent: 'sage',
      Icon: CalendarCheck2,
    },
  ];

  return (
    <div className="summary-grid">
      {cards.map(({ key, label, count, caption, accent, Icon }) => (
        <article key={key} className={`summary-card summary-card--${accent}`}>
          <div className="summary-card-top">
            <span className="summary-label">{label}</span>
            <span className={`summary-icon summary-icon--${accent}`} aria-hidden="true">
              <Icon size={18} />
            </span>
          </div>
          <div className="summary-count">{count}</div>
          <div className="summary-caption">{caption}</div>
        </article>
      ))}
    </div>
  );
}
