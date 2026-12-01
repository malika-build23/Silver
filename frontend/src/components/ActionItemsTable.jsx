import { AlertTriangle, Calendar, Clock, User } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormat.js';

function DeadlineBadge({ item }) {
  if (item.deadline_status === 'not_specified' || item.deadline === 'Not specified') {
    return (
      <span className="badge badge--sand">
        <Clock size={13} />
        Not specified
      </span>
    );
  }

  if (item.needs_review || item.deadline_status === 'ambiguous' || item.deadline_status === 'past') {
    const label = item.deadline
      ? `${formatDisplayDate(item.deadline)} (${item.deadline_status === 'past' ? 'Past' : 'Review'})`
      : `Unresolved: "${item.deadline_text}"`;

    return (
      <div className="deadline-cell-stack">
        <span className="badge badge--burgundy" title={item.review_reason || 'Needs review'}>
          <AlertTriangle size={13} />
          {label}
        </span>
        {item.review_reason && <span className="deadline-raw-note">{item.review_reason}</span>}
      </div>
    );
  }

  return (
    <div className="deadline-cell-stack">
      <span className="badge badge--sage">
        <Calendar size={13} />
        {formatDisplayDate(item.deadline)}
      </span>
      {item.deadline_text && item.deadline_text !== item.deadline && (
        <span className="deadline-raw-note">From &ldquo;{item.deadline_text}&rdquo;</span>
      )}
    </div>
  );
}

export function ActionItemsTable({ tasks, totalCount }) {
  if (tasks.length === 0) {
    return (
      <div className="empty-filter-state">
        {totalCount === 0
          ? 'No actionable tasks were found in these meeting notes.'
          : 'No tasks match your current search or filter criteria.'}
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="tasks-table">
        <thead>
          <tr>
            <th>Task</th>
            <th>Owner</th>
            <th>Deadline</th>
            <th>Original Sentence</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((item, idx) => {
            const isUnassigned = !item.owner || item.owner.toLowerCase() === 'unassigned';

            return (
              <tr key={`${item.task}-${item.owner}-${idx}`}>
                <td className="task-title-cell">{item.task}</td>
                <td>
                  <span className={`badge ${isUnassigned ? 'badge--sand' : 'badge--navy'}`}>
                    <User size={13} />
                    {isUnassigned ? 'Unassigned' : item.owner}
                  </span>
                </td>
                <td>
                  <DeadlineBadge item={item} />
                </td>
                <td className="original-sentence-cell">{item.original_sentence}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
