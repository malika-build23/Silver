import { AlertCircle, X } from 'lucide-react';

export function ProcessingState({ isLoading, error, onDismissError }) {
  if (!isLoading && !error) {
    return null;
  }

  return (
    <section aria-live="polite">
      {isLoading && (
        <div className="card processing-card">
          <div className="spinner" aria-hidden="true" />
          <div>
            <p className="processing-title">Analyzing meeting notes...</p>
            <p className="processing-subtitle">
              Identifying actionable tasks, mapping owners, and resolving deadlines.
            </p>
          </div>
        </div>
      )}

      {error && !isLoading && (
        <div className="error-banner" role="alert">
          <div className="error-content">
            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <p className="error-title">Could not process meeting notes</p>
              <p className="error-message">{error}</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onDismissError}
            aria-label="Dismiss error"
            style={{ padding: '6px 10px' }}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
