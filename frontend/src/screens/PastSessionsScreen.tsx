import type { SessionRecord } from '../lib/types';
import { summarizeSession } from '../lib/statistics';
import { StatCard } from './WorkspaceWidgets';

type PastSessionsScreenProps = {
  sessions: SessionRecord[];
  recordedArrowCount: number;
  bestSessionScore: number;
  onSelectSession: (sessionId: string) => void;
};

export default function PastSessionsScreen({ sessions, recordedArrowCount, bestSessionScore, onSelectSession }: PastSessionsScreenProps) {
  return (
    <>
      <div className="stats-grid history-kpis">
        <StatCard label="Sessions recorded" value={`${sessions.length}`} />
        <StatCard label="Arrows scored" value={`${recordedArrowCount}`} />
        <StatCard label="Best session score" value={`${bestSessionScore}`} />
      </div>
      <div className="section-header">
        <div>
          <h2>Past sessions</h2>
          <p className="section-description">{sessions.length} recorded session{sessions.length === 1 ? '' : 's'}</p>
        </div>
      </div>
      <div className="history-table" role="table" aria-label="Past training sessions">
        <div className="history-row history-header" role="row">
          <span role="columnheader">Date</span>
          <span role="columnheader">Round</span>
          <span role="columnheader">Distance</span>
          <span role="columnheader">Arrows</span>
          <span role="columnheader">Score</span>
          <span role="columnheader">Review</span>
        </div>
        {sessions.length ? [...sessions].reverse().map((session) => {
          const summary = summarizeSession(session);
          const arrowCount = session.ends.reduce((total, end) => total + end.arrows.length, 0);
          return (
            <button key={session.id} className="history-row" role="row" onClick={() => onSelectSession(session.id)}>
              <strong role="cell">{new Date(session.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}</strong>
              <span role="cell">{session.targetType}</span>
              <span role="cell">{session.distance} m</span>
              <span role="cell">{arrowCount}</span>
              <strong role="cell">{summary.totalScore}</strong>
              <span className="history-action" role="cell">View session <span aria-hidden="true">→</span></span>
            </button>
          );
        }) : <p className="empty-state">Your saved sessions will appear here.</p>}
      </div>
    </>
  );
}
