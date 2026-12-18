import { useEffect, useMemo, useState } from 'react';
import { buildDemoVisionDetection, buildFallbackAiInsight, validateAiInsight } from './lib/ai';
import { isArrowXRing } from './lib/target';
import { sortSessionsByDate, summarizeSession } from './lib/statistics';
import type { ArrowRecord, SessionRecord } from './lib/types';
import ActiveTrainingSessionScreen from './screens/ActiveTrainingSessionScreen';
import LoginScreen from './screens/LoginScreen';
import NewSessionScreen from './screens/NewSessionScreen';
import PastSessionsScreen from './screens/PastSessionsScreen';
import ShotAnalysisScreen from './screens/ShotAnalysisScreen';
import ScreensDirectory from './screens/ScreensDirectory';
import { StatCard } from './screens/WorkspaceWidgets';
import type { PreviewableScreen, SessionForm, WorkspaceTab } from './screens/types';

const defaultSessionForm: SessionForm = {
  distance: 70,
  targetType: 'WA 122 cm',
  bowDivision: 'Barebow',
  sessionType: 'Practice',
  arrowsPerEnd: 6,
  ends: 12,
  notes: '',
  weatherInfo: '',
  equipmentConfig: '',
};

function App() {
  const [isDemoLoggedIn, setIsDemoLoggedIn] = useState(() => sessionStorage.getItem('form-demo-session') === 'active');
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessionForm, setSessionForm] = useState(defaultSessionForm);
  const [arrows, setArrows] = useState<ArrowRecord[]>([]);

  const [selectedArrowId, setSelectedArrowId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('new');
  const [viewMode, setViewMode] = useState<'setup' | 'session'>('setup');
  const [analysis, setAnalysis] = useState<any>(null);
  const [visionPreview, setVisionPreview] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currentSession = sessions.find((session) => session.id === currentSessionId) ?? null;
  const arrowsPerEnd = currentSession?.arrowsPerEnd ?? sessionForm.arrowsPerEnd;
  const plannedEnds = currentSession?.plannedEnds ?? sessionForm.ends;
  const currentEndNumber = (currentSession?.ends.length ?? 0) + 1;

  const continueToDemo = () => {
    sessionStorage.setItem('form-demo-session', 'active');
    setIsDemoLoggedIn(true);
  };

  const signOut = () => {
    sessionStorage.removeItem('form-demo-session');
    setIsDemoLoggedIn(false);
  };

  const loadSessions = async () => {
    try {
      const response = await fetch('/api/sessions');
      const data = await response.json();
      setSessions(sortSessionsByDate(data));
    } catch (err) {
      setError('Unable to reach the training data API.');
    }
  };

  useEffect(() => {
    if (isDemoLoggedIn) void loadSessions();
  }, [isDemoLoggedIn]);

  const saveEnd = async () => {
    if (!currentSessionId) {
      setError('Create a session before saving an end.');
      return;
    }
    if (currentSession.ends.length >= currentSession.plannedEnds) {
      setError(`This session is limited to ${currentSession.plannedEnds} ends.`);
      return;
    }
    if (arrows.length > arrowsPerEnd) {
      setError(`An end can contain no more than ${arrowsPerEnd} arrows.`);
      return;
    }

    const payload = {
      endNumber: currentSession.ends.length + 1,
      arrows: arrows.map((arrow, index) => ({
        ...arrow,
        arrowNumber: index + 1,
        score: Math.max(0, Math.min(10, arrow.score)),
      })),
    };

    const response = await fetch(`/api/sessions/${currentSessionId}/ends`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const body = await response.json();
      setError(typeof body.message === 'string' ? body.message : 'Unable to save the end.');
      return;
    }

    setArrows([]);
    setSelectedArrowId(null);
    await loadSessions();
  };

  const createSession = async () => {
    if (!Number.isInteger(sessionForm.ends) || sessionForm.ends < 1) {
      setError('Enter a whole number of planned ends greater than zero.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...sessionForm,
          plannedEnds: sessionForm.ends,
          date: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error('Create session failed');
      }

      const created = await response.json();
      setSessions((current) => sortSessionsByDate([...current, created]));
      setCurrentSessionId(created.id);
      setArrows([]);
      setViewMode('session');
      setActiveTab('new');
      await loadSessions();
    } catch (err) {
      setError('Unable to create the training session.');
    } finally {
      setLoading(false);
    }
  };

  const runVisionAnalysis = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const image = new Image();
      image.src = String(reader.result);
      image.onload = async () => {
        const preview = buildDemoVisionDetection(image.width, image.height);
        setVisionPreview(preview);

        try {
          const response = await fetch('/api/vision/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ width: image.width, height: image.height, imageData: String(reader.result) }),
          });

          if (!response.ok) {
            throw new Error('Vision request failed');
          }

          const body = await response.json();
          setVisionPreview(body);
        } catch (error) {
          setVisionPreview(preview);
        }
      };
    };
    reader.readAsDataURL(file);
  };

  const handleAiReview = async () => {
    const targetSession = currentSession ?? sessions[0];
    if (!targetSession) return;

    const summary = summarizeSession(targetSession);

    try {
      const response = await fetch('/api/ai/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentSession: summary,
          previousSessions: sessions.slice(-3).map((item) => summarizeSession(item)),
          notes: targetSession.notes,
        }),
      });

      const body = await response.json();
      const insight = validateAiInsight(body);
      setAnalysis(insight);
    } catch (err) {
      setAnalysis(buildFallbackAiInsight());
    }
  };

  const selectedSession = useMemo(() => sessions[sessions.length - 1] ?? null, [sessions]);

  const totalSavedScore = currentSession?.ends.reduce((sum, end) => sum + end.totalScore, 0) ?? 0;
  const runningScore = arrows.reduce((total, arrow) => total + arrow.score, 0);
  const completedArrowCount = currentSession ? currentSession.ends.reduce((total, end) => total + end.arrows.length, 0) : 0;
  const totalArrowCount = completedArrowCount + arrows.length;
  const runningAverage = totalArrowCount ? (totalSavedScore + runningScore) / totalArrowCount : 0;
  const totalSessionScore = totalSavedScore + runningScore;
  const totalPossibleScore = plannedEnds * arrowsPerEnd * 10;

  if (!isDemoLoggedIn) {
    return <LoginScreen onContinue={continueToDemo} />;
  }

  if (viewMode === 'session' && currentSession) {
    return (
      <div className="app-shell">
        <WorkspaceSidebar
          activeTab="new"
          onSelect={(tab) => {
            setViewMode('setup');
            setActiveTab(tab);
          }}
        />
        <div className="workspace-main">
          <header className="topbar">
            <div className="breadcrumb"><span>My workspace</span><span aria-hidden="true">/</span><strong>Training session</strong></div>
            <div className="workspace-account">
              <span className="workspace-user"><span className="avatar">A</span>Athlete workspace</span>
              <button className="sign-out-button" onClick={signOut}>Exit demo</button>
            </div>
          </header>

          <div className="page-heading">
            <div>
              <p className="eyebrow">Athlete / Training workspace</p>
              <h1>Active training session</h1>
              <p className="page-description">{currentSession.targetType} · {currentSession.distance} m · {new Date(currentSession.date).toLocaleDateString()}</p>
            </div>
            <button onClick={() => {
              setViewMode('setup');
              setActiveTab('new');
            }}>Back to setup</button>
          </div>

          <ActiveTrainingSessionScreen
            session={currentSession}
            arrows={arrows}
            setArrows={setArrows}
            selectedArrowId={selectedArrowId}
            setSelectedArrowId={setSelectedArrowId}
            arrowsPerEnd={arrowsPerEnd}
            currentEndNumber={currentEndNumber}
            totalSessionScore={totalSessionScore}
            runningScore={runningScore}
            totalPossibleScore={totalPossibleScore}
            runningAverage={runningAverage}
            visionPreview={visionPreview}
            onVisionAnalysis={runVisionAnalysis}
            onSaveEnd={saveEnd}
          />
        </div>
      </div>
    );
  }

  const pageTitle = activeTab === 'history'
    ? 'Past sessions'
    : activeTab === 'analysis'
      ? 'Shot analysis'
      : activeTab === 'screens'
        ? 'Screens'
      : 'New session';
  const pageDescription = activeTab === 'history'
    ? 'Browse scored rounds and review your range work.'
    : activeTab === 'analysis'
      ? 'Inspect your scoring patterns and session trends.'
      : activeTab === 'screens'
        ? 'A directory of the ARCEFORM workspace screens.'
      : 'Set up a round and start recording your shots.';
  const recordedArrowCount = sessions.reduce(
    (total, session) => total + session.ends.reduce((endTotal, end) => endTotal + end.arrows.length, 0),
    0,
  );
  const bestSessionScore = Math.max(0, ...sessions.map((session) => summarizeSession(session).totalScore));

  return (
    <div className="app-shell">
      <WorkspaceSidebar activeTab={activeTab} onSelect={setActiveTab} />
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumb"><span>My workspace</span><span aria-hidden="true">/</span><strong>{pageTitle}</strong></div>
          <div className="workspace-account">
            <span className="workspace-user"><span className="avatar">A</span>Athlete workspace</span>
            <button className="sign-out-button" onClick={signOut}>Exit demo</button>
          </div>
        </header>

        <div className="page-heading">
          <div>
            <p className="eyebrow">{activeTab === 'analysis' ? 'Performance / Target review' : activeTab === 'screens' ? 'Workspace / Screen directory' : 'Athlete / Training workspace'}</p>
            <h1>{pageTitle}</h1>
            <p className="page-description">{pageDescription}</p>
          </div>
          {activeTab === 'new' ? (
            <span className="today-label">{new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          ) : null}
        </div>

        {error ? <div className="alert">{error}</div> : null}

      <main className="main-grid">
        <section className="panel primary-panel">
          {activeTab === 'screens' ? (
            <ScreensDirectory onOpenScreen={(screen: PreviewableScreen) => {
              if (screen === 'login') {
                signOut();
                return;
              }
              if (screen === 'session' && currentSession) {
                setActiveTab('new');
                setViewMode('session');
                return;
              }
              if (screen === 'session' && selectedSession) {
                setCurrentSessionId(selectedSession.id);
                setActiveTab('new');
                setViewMode('session');
                return;
              }
              setActiveTab(screen === 'session' ? 'new' : screen);
              setViewMode('setup');
            }} />
          ) : null}

          {activeTab === 'new' ? (
            <NewSessionScreen
              form={sessionForm}
              setForm={setSessionForm}
              currentSession={currentSession}
              arrows={arrows}
              setArrows={setArrows}
              selectedArrowId={selectedArrowId}
              setSelectedArrowId={setSelectedArrowId}
              arrowsPerEnd={arrowsPerEnd}
              loading={loading}
              visionPreview={visionPreview}
              onCreateSession={createSession}
              onVisionAnalysis={runVisionAnalysis}
              onSaveEnd={saveEnd}
            />
          ) : null}

          {activeTab === 'history' ? (
            <PastSessionsScreen
              sessions={sessions}
              recordedArrowCount={recordedArrowCount}
              bestSessionScore={bestSessionScore}
              onSelectSession={setCurrentSessionId}
            />
          ) : null}

          {activeTab === 'analysis' ? (
            <ShotAnalysisScreen
              session={selectedSession}
              analysis={analysis}
              onReview={handleAiReview}
            />
          ) : null}
        </section>

        <aside className="panel side-panel">
          {currentSession ? (
            <>
              <div className="section-header">
                <div>
                  <h3>End overview</h3>
                  <p className="section-description">Current end · {currentSession.targetType}</p>
                </div>
              </div>
              <div className="current-end-summary">
                <strong>End {currentEndNumber}</strong>
                <span>{arrows.reduce((sum, arrow) => sum + arrow.score, 0)} pts</span>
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

              {currentSession.ends.length ? (
                <>
                  <div className="section-header compact-header">
                    <h3>Saved ends</h3>
                  </div>
                  <div className="session-list narrow">
                    {currentSession.ends.map((end) => (
                      <div key={end.id} className="mini-end">
                        <span>End {end.endNumber}</span>
                        <strong>{end.totalScore}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : null}
            </>
          ) : (
            activeTab === 'history' ? (
              <div className="history-summary">
                <div className="section-header">
                  <div>
                    <h3>Training overview</h3>
                    <p className="section-description">Your range activity at a glance.</p>
                  </div>
                </div>
                <StatCard label="Sessions recorded" value={`${sessions.length}`} />
                <StatCard label="Arrows scored" value={`${recordedArrowCount}`} />
                <StatCard label="Best session score" value={`${bestSessionScore}`} />
              </div>
            ) : activeTab === 'screens' ? (
              <div className="history-summary">
                <div className="section-header">
                  <div>
                    <h3>Screen directory</h3>
                    <p className="section-description">Choose a screen to open it in the workspace.</p>
                  </div>
                </div>
                <StatCard label="Available screens" value="5" />
                <p className="muted">The login screen appears before entering the demo workspace.</p>
              </div>
            ) : (
              <div className="section-header">
                <div>
                  <h3>End overview</h3>
                  <p className="section-description">Create a session to track your ends.</p>
                </div>
              </div>
            )
          )}
        </aside>
      </main>
      </div>
    </div>
  );
}

function WorkspaceSidebar({ activeTab, onSelect }: { activeTab: WorkspaceTab; onSelect: (tab: WorkspaceTab) => void }) {
  const navigation: { id: WorkspaceTab; label: string; icon: string }[] = [
    { id: 'new', label: 'New session', icon: '+' },
    { id: 'history', label: 'Past sessions', icon: '▤' },
    { id: 'analysis', label: 'Shot analysis', icon: '◎' },
    { id: 'screens', label: 'Screens directory', icon: '▦' },
  ];

  return (
    <aside className="workspace-sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true"><span /></span>
        <span><strong>ARCEFORM</strong><small>ARCHERY PERFORMANCE</small></span>
      </div>
      <div className="sidebar-section-label">Athlete workspace</div>
      <nav className="sidebar-nav" aria-label="Workspace navigation">
        {navigation.map((item) => (
          <button
            key={item.id}
            className={`sidebar-link ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => onSelect(item.id)}
            aria-current={activeTab === item.id ? 'page' : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <span className="sidebar-footer-label">Workspace</span>
        <strong>Personal training</strong>
        <span>Practice &amp; progress</span>
      </div>
    </aside>
  );
}

export default App;
