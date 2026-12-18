import type { SessionRecord } from '../lib/types';
import { summarizeSession } from '../lib/statistics';
import { ScoreChart, StatCard } from './WorkspaceWidgets';
import type { AIInsight } from '../lib/ai';

type ShotAnalysisScreenProps = {
  session: SessionRecord | null;
  analysis: AIInsight | null;
  onReview: () => void;
};

export default function ShotAnalysisScreen({ session, analysis, onReview }: ShotAnalysisScreenProps) {
  if (!session) return <p className="muted">Create a session to view analytics.</p>;

  const summary = summarizeSession(session);
  const insightGroups = analysis ? Object.entries(analysis) : [];

  return (
    <>
      <div className="section-header"><h2>Shot analysis</h2></div>
      <div className="stats-grid">
        <StatCard label="Total score" value={`${summary.totalScore}`} />
        <StatCard label="Average arrow" value={summary.averageArrowScore.toFixed(1)} />
        <StatCard label="Group size" value={summary.groupSize.toFixed(2)} />
        <StatCard label="Bias" value={`${summary.leftRightBias.toFixed(2)}, ${summary.highLowBias.toFixed(2)}`} />
      </div>
      <div className="chart-card">
        <h3>Score Distribution</h3>
        <ScoreChart session={session} />
      </div>
      
      <div className = "arrow-distribution">
        <h4>Arrow Distribution</h4>

      </div>  
        
      <div className="ai-panel">
        <button className="primary" onClick={onReview}>Ask AI for pattern review</button>
        {analysis ? (
          <div className="insight-box">
            {insightGroups.map(([key, value]) => (
              <div key={key}>
                <h5>{key}</h5>
                <ul>{value.map((entry) => <li key={entry}>{entry}</li>)}</ul>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
