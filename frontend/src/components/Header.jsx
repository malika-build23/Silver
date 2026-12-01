import { Calendar } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateFormat.js';

export function Header({ meetingDate, hasResults }) {
  const formattedDate = meetingDate ? formatDisplayDate(meetingDate) : 'No date selected';

  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 7h14M5 12h9M5 17h6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M15.5 16.5l2 2 3.5-4"
                stroke="#D9C3A5"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-name">MeetingFlow</h1>
              <span className="brand-tag">Meeting Notes to Action Items</span>
            </div>
            <p className="brand-subtitle">
              Transform conversations into clear, actionable tasks.
            </p>
          </div>
        </div>

        <div className="header-nav">
          <nav className="nav-links" aria-label="Primary">
            <a className="nav-link" href="#input-section">
              Notes Input
            </a>
            {hasResults && (
              <>
                <a className="nav-link" href="#results-section">
                  Action Items
                </a>
                <a className="nav-link" href="#export-section">
                  Export
                </a>
              </>
            )}
          </nav>

          <div className="meeting-date-pill" title="Reference date for relative deadlines">
            <Calendar size={15} />
            <span>Meeting Date: {formattedDate}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
