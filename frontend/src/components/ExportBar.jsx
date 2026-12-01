import { Download, FileJson } from 'lucide-react';

export function ExportBar({ totalCount, filteredCount, onDownloadCsv, onDownloadJson }) {
  return (
    <section id="export-section" className="card export-card" aria-label="Export action items">
      <div>
        <h2 className="section-title">Export Action Items</h2>
        <p className="section-desc">
          Showing <strong>{filteredCount}</strong> of <strong>{totalCount}</strong> extracted{' '}
          {totalCount === 1 ? 'task' : 'tasks'}. Download the extracted results below.
        </p>
      </div>

      <div className="export-actions">
        <button
          type="button"
          className="btn btn-sage"
          onClick={onDownloadCsv}
          disabled={totalCount === 0}
        >
          <Download size={16} />
          Download CSV
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onDownloadJson}
          disabled={totalCount === 0}
        >
          <FileJson size={16} />
          Download JSON
        </button>
      </div>
    </section>
  );
}
