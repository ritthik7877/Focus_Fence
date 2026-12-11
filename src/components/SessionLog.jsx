import { formatMinutes } from '../utils/dateHelpers.js';
import { getSessionSummary } from '../utils/scoring.js';

export default function SessionLog({ sessions }) {
  if (!sessions.length) {
    return <div className="empty-state">Your finished sessions will show up here.</div>;
  }
  return (
    <div className="session-list">
      {sessions.slice(0, 8).map((session) => {
        const summary = getSessionSummary(session);
        return (
          <article className="session-row" key={session.id}>
            <div className="session-row__marker" aria-hidden="true" />
            <div className="session-row__main">
              <strong>{new Date(session.startedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</strong>
              <span>{new Date(session.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · {formatMinutes(summary.focusMs)}</span>
            </div>
            <div className="session-row__stats">
              <strong>{summary.score}</strong>
              <span>score</span>
            </div>
            <div className="session-row__stats">
              <strong>{summary.deepWorkBlocks.length}</strong>
              <span>deep blocks</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
