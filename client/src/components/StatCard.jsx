export default function StatCard({ label, value, sub, icon, tone = 'purple' }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
      {icon && <div className={`stat-icon ${tone}`}>{icon}</div>}
    </div>
  );
}
