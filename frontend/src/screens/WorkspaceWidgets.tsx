import type { SessionRecord } from '../lib/types';

export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function ScoreChart({ session }: { session: SessionRecord }) {
  const max = Math.max(1, ...session.ends.map((end) => end.totalScore));

  return (
    <div className="chart">
      {session.ends.map((end, index) => (
        <div key={end.id} className="bar-group" title={`End ${end.endNumber}: ${end.totalScore}`}>
          <div className="bar" style={{ height: `${(end.totalScore / max) * 100}%` }} />
          <span>{index + 1}</span>
        </div>
      ))}
    </div>
  );
}
