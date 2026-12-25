export default function ProgressBar({ value = 0, label = 'Progress', showPercent = true, large = false }) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="progress-wrap">
      {(label || showPercent) && (
        <div className="progress-label-row">
          <span>{label}</span>
          {showPercent && <span>{safe}%</span>}
        </div>
      )}
      <div className={`progress-track ${large ? 'lg' : ''}`} role="progressbar" aria-valuenow={safe} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`progress-fill ${safe === 100 ? 'done' : ''}`}
          style={{ width: `${safe}%` }}
        />
      </div>
    </div>
  );
}
