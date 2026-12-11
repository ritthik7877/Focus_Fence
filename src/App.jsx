import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Charts from './components/Charts.jsx';
import Heatmap from './components/Heatmap.jsx';
import ScoreRing from './components/ScoreRing.jsx';
import SessionLog from './components/SessionLog.jsx';
import Settings from './components/Settings.jsx';
import Timer from './components/Timer.jsx';
import useIdle from './hooks/useIdle.js';
import useSession from './hooks/useSession.js';
import useVisibility from './hooks/useVisibility.js';
import { scoreConfig } from './config/scoreConfig.js';
import { formatMinutes } from './utils/dateHelpers.js';
import { getFocusDuration, getSessionMetrics, getSessionSummary } from './utils/scoring.js';
import {
  loadIdleThreshold,
  loadTheme,
  saveIdleThreshold,
  saveTheme,
} from './utils/storage.js';

const navigation = [
  { id: 'session', label: 'Session', icon: '◷' },
  { id: 'dashboard', label: 'Dashboard', icon: '▦' },
  { id: 'heatmap', label: 'Heatmap', icon: '▧' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

function makeDemoSessions() {
  const now = new Date();
  const demos = [];
  for (let dayOffset = 83; dayOffset >= 0; dayOffset -= 1) {
    const seed = dayOffset + 3;
    if (seed % 4 === 0) continue;
    const count = seed % 9 === 0 ? 2 : 1;
    for (let index = 0; index < count; index += 1) {
      const day = new Date(now);
      day.setDate(day.getDate() - dayOffset);
      day.setHours(8 + ((seed * 7 + index * 3) % 9), (seed * 13 + index * 17) % 60, 0, 0);
      const start = day.getTime();
      const duration = (28 + ((seed * 11 + index * 19) % 65)) * 60000;
      const events = [];
      if (seed % 3 === 0) {
        events.push({ type: 'tab_hidden', at: start + 7 * 60000 });
        events.push({ type: 'tab_visible', at: start + 7 * 60000 + 25000 });
      }
      if (seed % 5 === 0) {
        events.push({ type: 'idle_start', at: start + 12 * 60000 });
        events.push({ type: 'idle_end', at: start + 13 * 60000 + 10000 });
      }
      events.sort((a, b) => a.at - b.at);
      demos.push({
        id: `demo-${dateKeySafe(start)}-${index}`,
        startedAt: start,
        endedAt: start + duration,
        status: 'complete',
        events,
        runs: [{ start, end: start + duration }],
      });
    }
  }
  return demos;
}

function dateKeySafe(timestamp) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function totalForDay(sessions, date) {
  return sessions
    .filter((session) => dateKeySafe(session.startedAt) === dateKeySafe(date))
    .map(getSessionSummary);
}

function StatCard({ label, value, note, accent }) {
  return (
    <article className={`stat-card${accent ? ' stat-card--accent' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export default function App() {
  const {
    sessions, active, trackingHere, start, pause, resume, takeOver, stop, logEvent, clearAll, importSessions,
  } = useSession();
  const [page, setPage] = useState('session');
  const [theme, setTheme] = useState(loadTheme);
  const [idleThreshold, setIdleThreshold] = useState(loadIdleThreshold);
  const [toast, setToast] = useState('');
  const [demoMessage, setDemoMessage] = useState('');
  const remindedSession = useRef('');
  const activeIsRunning = active?.status === 'running';
  const currentFocusMs = active ? getFocusDuration(active) : 0;
  const liveMetrics = active ? getSessionMetrics(active) : { score: 100, tabSwitches: 0, awayMs: 0, idleMs: 0 };
  const allSessions = useMemo(() => active ? [active, ...sessions] : sessions, [active, sessions]);
  const todayMetrics = totalForDay(allSessions, new Date());
  const todayFocus = todayMetrics.reduce((sum, item) => sum + item.focusMs, 0);
  const todayScore = todayMetrics.length
    ? Math.round(todayMetrics.reduce((sum, item) => sum + item.score, 0) / todayMetrics.length)
    : 0;
  const todaySwitches = todayMetrics.reduce((sum, item) => sum + item.tabSwitches, 0);
  const todayBlocks = todayMetrics.reduce((sum, item) => sum + item.deepWorkBlocks.length, 0);

  const handleEvent = useCallback((type) => logEvent(type), [logEvent]);
  useVisibility(handleEvent, activeIsRunning && trackingHere);
  useIdle(handleEvent, activeIsRunning && trackingHere, idleThreshold);

  useEffect(() => {
    if (active && activeIsRunning && currentFocusMs >= scoreConfig.breakReminderMinutes * 60000 && remindedSession.current !== active.id) {
      remindedSession.current = active.id;
      setToast('You’ve focused for 50 minutes. A short break could help you recharge.');
    }
  }, [active, activeIsRunning, currentFocusMs]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 9000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const changeTheme = (nextTheme) => {
    setTheme(nextTheme);
    saveTheme(nextTheme);
  };
  const changeIdleThreshold = (value) => {
    const next = Number.isFinite(value) ? Math.min(600, Math.max(15, value)) : 60;
    setIdleThreshold(next);
    saveIdleThreshold(next);
  };
  const loadDemoData = () => {
    try {
      const demoSessions = makeDemoSessions();
      importSessions(demoSessions);
      setDemoMessage(`Demo data ready — ${demoSessions.length} sessions added.`);
    } catch (error) {
      setDemoMessage(error.message);
    }
  };
  const onClear = () => {
    clearAll();
    setDemoMessage('');
    setToast('');
  };

  let title = 'Session';
  let subtitle = 'A little more focus, one session at a time.';
  if (page === 'dashboard') {
    title = 'Your dashboard';
    subtitle = 'See your progress and find your natural rhythm.';
  } else if (page === 'heatmap') {
    title = 'Your consistency';
    subtitle = 'Small, focused days add up to meaningful progress.';
  } else if (page === 'settings') {
    title = 'Settings';
    subtitle = 'Your focus data belongs to you.';
  }

  return (
    <div className={`app-shell theme-${theme}`}>
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('session'); }} aria-label="FocusFence home">
          <span className="brand-mark" aria-hidden="true">f</span>
          <span>focus<span className="brand-light">fence</span></span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`nav-item${page === item.id ? ' is-active' : ''}`}
              onClick={() => setPage(item.id)}
              aria-current={page === item.id ? 'page' : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="privacy-card">
          <span className="privacy-icon" aria-hidden="true">◉</span>
          <strong>Your focus is private</strong>
          <p>All activity stays on this device. No account, no tracking.</p>
        </div>
        <div className="sidebar-footer">MADE FOR DEEP WORK <span>·</span> v1.0</div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">FOCUSFENCE <span>/</span> {page.toUpperCase()}</div>
          <button
            type="button" className="theme-toggle"
            onClick={() => changeTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            <span aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span> {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </header>
        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="date-label">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
            {activeIsRunning && <div className="live-indicator"><i /> SESSION LIVE</div>}
          </div>

          {page === 'session' && (
            <div className="session-layout">
              <div className="session-primary">
                <Timer active={active} trackingHere={trackingHere} onStart={start} onPause={pause} onResume={resume} onTakeOver={takeOver} onStop={stop} />
                <section className="panel session-events">
                  <div className="section-eyebrow">SESSION SIGNALS</div>
                  <h2>Stay in your flow</h2>
                  <div className="signal-grid">
                    <div><span className="signal-icon">↗</span><strong>{liveMetrics.tabSwitches}</strong><small>tab switches</small></div>
                    <div><span className="signal-icon">⌁</span><strong>{formatMinutes(liveMetrics.awayMs)}</strong><small>time away</small></div>
                    <div><span className="signal-icon">◷</span><strong>{formatMinutes(liveMetrics.idleMs)}</strong><small>idle time</small></div>
                  </div>
                  <p className="session-hint">FocusFence watches for tab changes and inactivity. Your browsing content is never recorded.</p>
                </section>
              </div>
              <div className="session-side">
                <section className="panel score-panel">
                  <div className="section-eyebrow">LIVE FOCUS SCORE</div>
                  <ScoreRing score={liveMetrics.score} />
                  <p className="score-caption">{liveMetrics.score >= 75 ? 'You’re finding your flow.' : liveMetrics.score >= 45 ? 'A few distractions, and you’re back.' : 'Take a breath and reset.'}</p>
                </section>
                <section className="panel deep-work-card">
                  <span className="deep-work-icon" aria-hidden="true">✳</span>
                  <div><strong>{active ? getSessionSummary(active).deepWorkBlocks.length : todayBlocks}</strong><span>{active ? 'deep work blocks this session' : 'deep work blocks today'}</span></div>
                </section>
              </div>
              <section className="panel recent-sessions">
                <div className="panel-heading">
                  <div><div className="section-eyebrow">YOUR RECENT WORK</div><h2>Session history</h2></div>
                  {sessions.length > 8 && <button className="text-button" onClick={() => setPage('dashboard')}>See dashboard →</button>}
                </div>
                <SessionLog sessions={sessions} />
              </section>
            </div>
          )}

          {page === 'dashboard' && (
            <div className="dashboard-stack">
              <div className="stats-grid">
                <StatCard label="FOCUS TIME" value={formatMinutes(todayFocus)} note="today" accent />
                <StatCard label="AVERAGE SCORE" value={todayMetrics.length ? `${todayScore}` : '—'} note={todayMetrics.length ? 'across your sessions' : 'no sessions yet'} />
                <StatCard label="TAB SWITCHES" value={todaySwitches} note="today" />
                <StatCard label="DEEP WORK" value={todayBlocks} note="blocks today" />
              </div>
              <Charts sessions={allSessions} theme={theme} />
              <section className="panel recent-sessions dashboard-sessions">
                <div className="panel-heading"><div><div className="section-eyebrow">KEEP THE MOMENTUM</div><h2>Recent sessions</h2></div><button className="text-button" onClick={() => setPage('session')}>Go to session →</button></div>
                <SessionLog sessions={sessions} />
              </section>
              <div className="demo-row">
                <span>Want to see your dashboard in action?</span>
                <button className="text-button" onClick={loadDemoData}>Load demo data</button>
                <span className="inline-message" aria-live="polite">{demoMessage}</span>
              </div>
            </div>
          )}

          {page === 'heatmap' && <Heatmap sessions={allSessions} />}
          {page === 'settings' && (
            <Settings
              sessions={sessions}
              idleThreshold={idleThreshold}
              onThresholdChange={changeIdleThreshold}
              onImport={importSessions}
              onClear={onClear}
              theme={theme}
              onThemeChange={changeTheme}
            />
          )}
        </div>
      </main>
      {toast && (
        <div className="toast" role="status">
          <span className="toast-icon" aria-hidden="true">☕</span>
          <span>{toast}</span>
          <button onClick={() => setToast('')} aria-label="Dismiss break reminder">×</button>
        </div>
      )}
    </div>
  );
}
