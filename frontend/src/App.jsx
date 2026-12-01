import { useMemo, useState } from 'react';
import { Header } from './components/Header.jsx';
import { MeetingInput } from './components/MeetingInput.jsx';
import { ProcessingState } from './components/ProcessingState.jsx';
import { SummaryCards } from './components/SummaryCards.jsx';
import { FilterBar } from './components/FilterBar.jsx';
import { ActionItemsTable } from './components/ActionItemsTable.jsx';
import { ExportBar } from './components/ExportBar.jsx';
import { extractActionItems } from './services/api.js';
import { downloadFile, tasksToCsv } from './utils/exportUtils.js';

function getTodayIsoLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export default function App() {
  const [notes, setNotes] = useState('');
  const [meetingDate, setMeetingDate] = useState(getTodayIsoLocal);
  const [tasks, setTasks] = useState([]);
  const [hasExtracted, setHasExtracted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [deadlineFilter, setDeadlineFilter] = useState('all');
  const [sortBy, setSortBy] = useState('default');

  const handleExtract = async () => {
    if (!notes.trim()) {
      setError('Please enter meeting notes before extracting action items.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await extractActionItems({ notes, meetingDate });
      const extracted = Array.isArray(data?.tasks) ? data.tasks : [];
      setTasks(extracted);
      setHasExtracted(true);
      setSearchQuery('');
      setOwnerFilter('all');
      setAssignmentFilter('all');
      setDeadlineFilter('all');
      setSortBy('default');
    } catch (err) {
      setError(err?.message || 'An unexpected error occurred while extracting action items.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setNotes('');
    setTasks([]);
    setHasExtracted(false);
    setError(null);
  };

  const uniqueOwners = useMemo(() => {
    const set = new Set(tasks.map((t) => t.owner || 'Unassigned'));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter((item) => {
      const owner = item.owner || 'Unassigned';
      const isUnassigned = owner.toLowerCase() === 'unassigned';
      const hasDeadline =
        Boolean(item.deadline) &&
        item.deadline !== 'Not specified' &&
        item.deadline_status !== 'not_specified';

      if (query) {
        const inTask = item.task?.toLowerCase().includes(query);
        const inSentence = item.original_sentence?.toLowerCase().includes(query);
        if (!inTask && !inSentence) {
          return false;
        }
      }

      if (ownerFilter !== 'all' && owner !== ownerFilter) {
        return false;
      }

      if (assignmentFilter === 'assigned' && isUnassigned) {
        return false;
      }
      if (assignmentFilter === 'unassigned' && !isUnassigned) {
        return false;
      }

      if (deadlineFilter === 'has_deadline' && !hasDeadline) {
        return false;
      }
      if (
        deadlineFilter === 'not_specified' &&
        item.deadline !== 'Not specified' &&
        item.deadline_status !== 'not_specified'
      ) {
        return false;
      }
      if (deadlineFilter === 'needs_review' && !item.needs_review) {
        return false;
      }

      return true;
    });

    if (sortBy === 'default') {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      const aValid = isIsoDate(a.deadline);
      const bValid = isIsoDate(b.deadline);
      if (!aValid && !bValid) return 0;
      if (!aValid) return 1;
      if (!bValid) return -1;
      return sortBy === 'deadline_asc'
        ? a.deadline.localeCompare(b.deadline)
        : b.deadline.localeCompare(a.deadline);
    });
  }, [tasks, searchQuery, ownerFilter, assignmentFilter, deadlineFilter, sortBy]);

  const handleDownloadCsv = () => {
    const csv = tasksToCsv(filteredTasks);
    const suffix = meetingDate || 'notes';
    downloadFile(csv, `meeting-action-items-${suffix}.csv`, 'text/csv;charset=utf-8;');
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify({ meetingDate: meetingDate || null, tasks: filteredTasks }, null, 2);
    const suffix = meetingDate || 'notes';
    downloadFile(json, `meeting-action-items-${suffix}.json`, 'application/json;charset=utf-8;');
  };

  return (
    <div className="app-shell">
      <Header meetingDate={meetingDate} hasResults={hasExtracted} />

      <main className="container main-content">
        <MeetingInput
          notes={notes}
          meetingDate={meetingDate}
          isLoading={isLoading}
          onNotesChange={setNotes}
          onMeetingDateChange={setMeetingDate}
          onClear={handleClear}
          onSubmit={handleExtract}
        />

        <ProcessingState
          isLoading={isLoading}
          error={error}
          onDismissError={() => setError(null)}
        />

        {hasExtracted && !isLoading && (
          <>
            <section id="results-section" aria-label="Extraction results">
              <SummaryCards tasks={tasks} />
            </section>

            <section className="card results-card" aria-labelledby="action-items-heading">
              <div className="section-header-row" style={{ marginBottom: '16px' }}>
                <div>
                  <h2 id="action-items-heading" className="section-title">
                    Extracted Action Items
                  </h2>
                  <p className="section-desc">
                    Color-coded tasks, owners, and resolved deadlines from your meeting notes.
                  </p>
                </div>
              </div>

              <FilterBar
                searchQuery={searchQuery}
                ownerFilter={ownerFilter}
                assignmentFilter={assignmentFilter}
                deadlineFilter={deadlineFilter}
                sortBy={sortBy}
                owners={uniqueOwners}
                onSearchChange={setSearchQuery}
                onOwnerFilterChange={setOwnerFilter}
                onAssignmentFilterChange={setAssignmentFilter}
                onDeadlineFilterChange={setDeadlineFilter}
                onSortChange={setSortBy}
              />

              <ActionItemsTable tasks={filteredTasks} totalCount={tasks.length} />
            </section>

            <ExportBar
              totalCount={tasks.length}
              filteredCount={filteredTasks.length}
              onDownloadCsv={handleDownloadCsv}
              onDownloadJson={handleDownloadJson}
            />
          </>
        )}
      </main>
    </div>
  );
}
