export default function ScoreRing({ score }) {
  const color = score >= 75 ? 'var(--green)' : score >= 45 ? 'var(--amber)' : 'var(--red)';
  return (
    <div
      className="score-ring"
      style={{ '--score-angle': `${score * 3.6}deg`, '--score-color': color }}
      role="img"
      aria-label={`Focus score ${score} out of 100`}
    >
      <div className="score-ring__center">
        <strong>{score}</strong>
        <span>focus score</span>
      </div>
    </div>
  );
}
