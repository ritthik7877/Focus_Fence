import { useMemo, useState } from 'react';
import { dateKey, lastDays } from '../utils/dateHelpers.js';
import { getSessionSummary } from '../utils/scoring.js';

export default function Heatmap({ sessions }) {
  const [selectedKey, setSelectedKey] = useState(dateKey(new Date()));
  const { days, grouped } = useMemo(() => {
    const groups = new Map();
    sessions.forEach((session) => {
      const key = dateKey(session.startedAt);
      groups.set(key, [...(groups.get(key) || []), session]);
    });
    const values = [...groups.entries()].map(([key, daySessions]) => {
      const summaries = daySessions.map((session) => getSessionSummary(session));
      const focus = summaries.reduce((sum, item) => sum + item.focusMs, 0);
      const score = summaries.length
        ? Math.round(summaries.reduce((sum, item) => sum + item.score, 0) / summaries.length)
        : 0;
      return [key, { sessions: daySessions, focus, score }];
    });
    return { days: lastDays(84), grouped: new Map(values) };
  }, [sessions]);
  const selected = grouped.get(selectedKey);
  const selectedSessions = selected?.sessions || [];

  return (
    <div className="panel heatmap-panel">
      <div className="panel-heading">
        <div>
          <div className="section-eyebrow">CONSISTENCY, AT A GLANCE</div>
          <h2>12-week activity</h2>
        </div>
        <div className="heatmap-legend" aria-label="Less to more focus">
          <span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i className={`heat-cell level-${level}`} key={level} />)}<span>More</span>
        </div>
      </div>
      <div className="heatmap-months" aria-hidden="true">
        {days.filter((day) => day.getDate() === 1).map((day) => (
          <span key={dateKey(day)} style={{ gridColumn: `${Math.ceil((days.indexOf(day) + 1) / 7) + 1}` }}>
            {day.toLocaleDateString(undefined, { month: 'short' })}
          </span>
        ))}
      </div>
      <div className="heatmap-grid" role="group" aria-label="Daily focus activity for the last 12 weeks">
        {days.map((day) => {
          const key = dateKey(day);
          const data = grouped.get(key);
          const level = !data?.focus ? 0 : data.focus < 30 * 60000 ? 1 : data.focus < 60 * 60000 ? 2 : data.focus < 120 * 60000 ? 3 : 4;
          const dayLabel = day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
          return (
            <button
              key={key}
              type="button"
              className={`heat-cell level-${level}${selectedKey === key ? ' is-selected' : ''}`}
              onClick={() => setSelectedKey(key)}
              aria-label={`${dayLabel}: ${data ? `${Math.round(data.focus / 60000)} minutes focus, score ${data.score}` : 'no focus sessions'}`}
              aria-pressed={selectedKey === key}
              title={`${dayLabel}${data ? ` · ${Math.round(data.focus / 60000)} min · score ${data.score}` : ''}`}
            />
          );
        })}
      </div>
      <div className="heatmap-details" aria-live="polite">
        <div className="panel-heading">
          <div>
            <div className="section-eyebrow">{new Date(`${selectedKey}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
            <h3>{selected ? `${Math.round(selected.focus / 60000)} min focus` : 'No sessions yet'}</h3>
          </div>
          {selected && <span className="day-score">{selected.score}<small> avg score</small></span>}
        </div>
        {selectedSessions.length ? (
          <div className="day-session-list">
            {selectedSessions.map((session) => {
              const summary = getSessionSummary(session);
              return (
                <div className="day-session" key={session.id}>
                  <span>{new Date(session.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                  <span>Score {summary.score}</span>
                  <span>{summary.tabSwitches} tab switches</span>
                  <span>{summary.deepWorkBlocks.length} deep work blocks</span>
                </div>
              );
            })}
          </div>
        ) : <p className="muted small">Choose another day to explore your activity.</p>}
      </div>
    </div>
  );
}
