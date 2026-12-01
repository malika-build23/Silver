import { Search } from 'lucide-react';

export function FilterBar({
  searchQuery,
  ownerFilter,
  assignmentFilter,
  deadlineFilter,
  sortBy,
  owners,
  onSearchChange,
  onOwnerFilterChange,
  onAssignmentFilterChange,
  onDeadlineFilterChange,
  onSortChange,
}) {
  return (
    <div className="filter-bar" role="region" aria-label="Filter and sort action items">
      <div className="search-wrapper">
        <Search size={16} className="search-icon" aria-hidden="true" />
        <input
          type="search"
          className="text-input search-input"
          placeholder="Search task descriptions..."
          aria-label="Search by task description"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <select
        className="select-input"
        aria-label="Filter by owner"
        value={ownerFilter}
        onChange={(e) => onOwnerFilterChange(e.target.value)}
      >
        <option value="all">All Owners</option>
        {owners.map((owner) => (
          <option key={owner} value={owner}>
            {owner}
          </option>
        ))}
      </select>

      <select
        className="select-input"
        aria-label="Filter by assignment status"
        value={assignmentFilter}
        onChange={(e) => onAssignmentFilterChange(e.target.value)}
      >
        <option value="all">All Assignments</option>
        <option value="assigned">Assigned Only</option>
        <option value="unassigned">Unassigned Only</option>
      </select>

      <select
        className="select-input"
        aria-label="Filter by deadline availability"
        value={deadlineFilter}
        onChange={(e) => onDeadlineFilterChange(e.target.value)}
      >
        <option value="all">All Deadlines</option>
        <option value="has_deadline">Has Deadline</option>
        <option value="not_specified">Not Specified</option>
        <option value="needs_review">Needs Review</option>
      </select>

      <select
        className="select-input"
        aria-label="Sort by deadline"
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value)}
      >
        <option value="default">Original Order</option>
        <option value="deadline_asc">Deadline: Earliest</option>
        <option value="deadline_desc">Deadline: Latest</option>
      </select>
    </div>
  );
}
