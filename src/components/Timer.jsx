import { formatDuration } from '../utils/dateHelpers.js';
import { getFocusDuration } from '../utils/scoring.js';
import SessionTimeline from './SessionTimeline.jsx';

export default function Timer({ active, trackingHere, onStart, onPause, onResume, onTakeOver, onStop }) {
  const milliseconds = active ? getFocusDuration(active) : 0;
  return (
    <section className="panel timer-panel" aria-labelledby="timer-heading">
      <div className="section-eyebrow">YOUR FOCUS SESSION</div>
      <h2 id="timer-heading" className="sr-only">Focus session timer</h2>
      <div className="timer-value" role="timer" aria-live="off">{formatDuration(milliseconds)}</div>
      <p className="muted">{active ? (active.status === 'paused' ? 'Session paused' : 'You’re in a focus session') : 'Ready when you are'}</p>
      <div className="button-row">
        {!active && <button className="button button--primary" onClick={onStart}>Start focus</button>}
        {active?.status === 'running' && trackingHere && <button className="button button--primary" onClick={onPause}>Pause</button>}
        {active?.status === 'running' && !trackingHere && <button className="button button--primary" onClick={onTakeOver}>Track in this tab</button>}
        {active?.status === 'paused' && <button className="button button--primary" onClick={onResume}>Resume</button>}
        {active && <button className="button button--quiet" onClick={onStop}>Stop session</button>}
      </div>
      {active && <SessionTimeline session={active} />}
    </section>
  );
}
