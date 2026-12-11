import { getDeepWorkBlocks } from '../utils/scoring.js';

export default function SessionTimeline({ session }) {
  if (!session) return null;
  const start = session.startedAt;
  const end = session.runs?.reduce((latest, run) => Math.max(latest, run.end ?? Date.now()), start) || start;
  const span = Math.max(1, end - start);
  const blocks = getDeepWorkBlocks(session);
  const runs = session.runs || [];
  return (
    <div className="timeline" role="img" aria-label={`${blocks.length} deep work blocks across this session`}>
      <div className="timeline__track">
        {runs.map((run, index) => (
          <span
            key={`run-${index}`}
            className="timeline__run"
            style={{ left: `${((run.start - start) / span) * 100}%`, width: `${(((run.end ?? Date.now()) - run.start) / span) * 100}%` }}
          />
        ))}
        {blocks.map((block, index) => (
          <span
            key={`block-${index}`}
            className="timeline__deep"
            style={{ left: `${((block.start - start) / span) * 100}%`, width: `${((block.end - block.start) / span) * 100}%` }}
          />
        ))}
      </div>
      <div className="timeline__legend"><span><i className="timeline__dot" /> Focus time</span><span><i className="timeline__dot timeline__dot--deep" /> Deep work · {blocks.length}</span></div>
    </div>
  );
}
