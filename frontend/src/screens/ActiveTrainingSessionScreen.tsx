import type { ChangeEvent, Dispatch, SetStateAction } from 'react';
import type { ArrowRecord, SessionRecord } from '../lib/types';
import { isArrowXRing } from '../lib/target';
import TargetEditor from './TargetEditor';
import { StatCard } from './WorkspaceWidgets';

type ActiveTrainingSessionScreenProps = {
  session: SessionRecord;
  arrows: ArrowRecord[];
  setArrows: Dispatch<SetStateAction<ArrowRecord[]>>;
  selectedArrowId: string | null;
  setSelectedArrowId: Dispatch<SetStateAction<string | null>>;
  arrowsPerEnd: number;
  currentEndNumber: number;
  totalSessionScore: number;
  runningScore: number;
  totalPossibleScore: number;
  runningAverage: number;
  visionPreview: unknown;
  onVisionAnalysis: (event: ChangeEvent<HTMLInputElement>) => void;
  onSaveEnd: () => void;
};

export default function ActiveTrainingSessionScreen({
  session,
  arrows,
  setArrows,
  selectedArrowId,
  setSelectedArrowId,
  arrowsPerEnd,
  currentEndNumber,
  totalSessionScore,
  runningScore,
  totalPossibleScore,
  runningAverage,
  visionPreview,
  onVisionAnalysis,
  onSaveEnd,
}: ActiveTrainingSessionScreenProps) {
  const sessionComplete = session.ends.length >= session.plannedEnds;

  return (
    <main className="main-grid">
      <section className="panel primary-panel">
        <div className="section-header">
          <h2>{session.targetType} • {session.distance}m</h2>
          <span>{session.sessionType}</span>
        </div>
        <div className="stats-grid compact-grid">
          <StatCard label="Total score" value={`${totalSessionScore}`} />
          <StatCard label="Running score" value={`${runningScore}`} />
          <StatCard label="Max score" value={`${totalPossibleScore}`} />
          <StatCard label="Running average" value={runningAverage.toFixed(1)} />
        </div>
        <div className="entry-methods session-layout">
          <div className="entry-card">
            <h4>Manual entry</h4>
            <TargetEditor
              arrows={arrows}
              setArrows={setArrows}
              selectedArrowId={selectedArrowId}
              setSelectedArrowId={setSelectedArrowId}
              arrowsPerEnd={arrowsPerEnd}
            />
          </div>
          <div className="entry-card">
            <h4>Photo analysis</h4>
            <input type="file" accept="image/*" capture="environment" onChange={onVisionAnalysis} />
            {visionPreview ? (
              <div className="vision-preview">
                <h5>Detected target</h5>
                <pre>{JSON.stringify(visionPreview, null, 2)}</pre>
              </div>
            ) : <p className="muted">Upload a target photo to review AI-detected impacts.</p>}
          </div>
        </div>
        <div className="meta-block">
          <div><strong>Distance:</strong> {session.distance}m</div>
          <div><strong>Bow division:</strong> {session.bowDivision}</div>
          <div><strong>Arrows per end:</strong> {arrowsPerEnd}</div>
          <div><strong>Weather:</strong> {session.weatherInfo || '—'}</div>
          <div><strong>Equipment:</strong> {session.equipmentConfig || '—'}</div>
          <div><strong>Notes:</strong> {session.notes || '—'}</div>
        </div>
        <div className="end-actions">
          <button className="primary" onClick={onSaveEnd} disabled={sessionComplete}>
            {sessionComplete ? 'Session complete' : 'Save end'}
          </button>
          <button onClick={() => setArrows([])}>Clear arrows</button>
        </div>
      </section>

      <aside className="panel side-panel">
        <div className="section-header"><h3>End overview</h3></div>
        <div className="current-end-summary">
          <strong>{sessionComplete ? 'All planned ends saved' : `End ${currentEndNumber} of ${session.plannedEnds}`}</strong>
          <span>{runningScore} pts</span>
        </div>
        <div className="arrow-list">
          {arrows.length ? arrows.map((arrow, index) => (
            <div key={arrow.id} className={`arrow-row ${selectedArrowId === arrow.id ? 'selected' : ''}`} onClick={() => setSelectedArrowId(arrow.id)}>
              <span>Arrow {index + 1}</span>
              <span>{arrow.score}{isArrowXRing(arrow.x, arrow.y) ? 'X' : ''}</span>
              <span>{arrow.x.toFixed(2)}, {arrow.y.toFixed(2)}</span>
            </div>
          )) : <p className="muted">No arrows yet for this end.</p>}
        </div>
        {session.ends.length ? (
          <>
            <div className="section-header compact-header"><h3>Saved ends</h3></div>
            <div className="session-list narrow">
              {session.ends.map((end) => (
                <div key={end.id} className="mini-end">
                  <span>End {end.endNumber}</span>
                  <strong>{end.totalScore}</strong>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </aside>
    </main>
  );
}
