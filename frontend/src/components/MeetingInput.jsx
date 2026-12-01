import { Sparkles, Trash2 } from 'lucide-react';

const PLACEHOLDER_NOTES = `Example:
Rahul will complete the landing page by Friday.
Priya should submit the report tomorrow.
The team must finalize the database schema by December 10.
Amit will submit the UI design by December 5 and complete testing by December 12.
Someone should update the documentation by Monday.`;

export function MeetingInput({
  notes,
  meetingDate,
  isLoading,
  onNotesChange,
  onMeetingDateChange,
  onClear,
  onSubmit,
}) {
  const handleFormSubmit = (event) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section id="input-section" className="card input-card" aria-labelledby="meeting-notes-heading">
      <form onSubmit={handleFormSubmit}>
        <div className="section-header-row">
          <div>
            <h2 id="meeting-notes-heading" className="section-title">
              Meeting Notes
            </h2>
            <p className="section-desc">
              Paste your meeting transcript or unstructured meeting notes below.
            </p>
          </div>

          <div className="date-picker-group">
            <label htmlFor="meeting-date-input" className="field-label">
              Meeting Date
            </label>
            <input
              id="meeting-date-input"
              type="date"
              className="date-input"
              value={meetingDate}
              onChange={(e) => onMeetingDateChange(e.target.value)}
              disabled={isLoading}
            />
          </div>
        </div>

        <textarea
          id="meeting-notes-textarea"
          className="notes-textarea"
          aria-label="Meeting notes"
          placeholder={PLACEHOLDER_NOTES}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          disabled={isLoading}
          rows={7}
        />

        <div className="input-actions">
          <div className="input-actions-left">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClear}
              disabled={isLoading || !notes}
            >
              <Trash2 size={16} />
              Clear Input
            </button>
          </div>

          <div className="input-actions-right">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading || !notes.trim()}
            >
              <Sparkles size={16} />
              {isLoading ? 'Extracting...' : 'Extract Action Items'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
