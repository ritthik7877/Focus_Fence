import { useRef, useState } from 'react';
import { scoreConfig } from '../config/scoreConfig.js';

export default function Settings({ sessions, idleThreshold, onThresholdChange, onImport, onClear, theme, onThemeChange }) {
  const fileInput = useRef(null);
  const [message, setMessage] = useState('');

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), sessions }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `focusfence-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const imported = Array.isArray(parsed) ? parsed : parsed.sessions;
      onImport(imported);
      setMessage(`Imported ${imported.length} session${imported.length === 1 ? '' : 's'}.`);
    } catch (error) {
      setMessage(error instanceof SyntaxError ? 'That file is not valid JSON.' : error.message);
    }
    event.target.value = '';
  };

  const clearData = () => {
    if (window.confirm('Clear all FocusFence sessions and the current session? This cannot be undone.')) {
      onClear();
      setMessage('All session data has been cleared.');
    }
  };

  return (
    <div className="settings-stack">
      <section className="panel settings-panel">
        <div className="section-eyebrow">PREFERENCES</div>
        <h2>Make it yours</h2>
        <label className="setting-row">
          <span><strong>Appearance</strong><small>Choose a comfortable theme</small></span>
          <select value={theme} onChange={(event) => onThemeChange(event.target.value)} aria-label="Color theme">
            <option value="dark">Dark</option><option value="light">Light</option>
          </select>
        </label>
        <label className="setting-row">
          <span><strong>Idle detection</strong><small>Mark idle after no activity</small></span>
          <span className="threshold-control">
            <input
              type="number" min="15" max="600" step="15" value={idleThreshold}
              onChange={(event) => onThresholdChange(Number(event.target.value))}
              aria-label="Idle threshold in seconds"
            /> sec
          </span>
        </label>
        <div className="setting-row">
          <span><strong>Deep work block</strong><small>Minimum uninterrupted focus</small></span>
          <span className="setting-value">{scoreConfig.deepWorkMinutes} minutes</span>
        </div>
        <div className="setting-row">
          <span><strong>Break reminder</strong><small>Gentle nudge after focused time</small></span>
          <span className="setting-value">{scoreConfig.breakReminderMinutes} minutes</span>
        </div>
      </section>
      <section className="panel settings-panel">
        <div className="section-eyebrow">YOUR DATA STAYS YOURS</div>
        <h2>Data & privacy</h2>
        <p className="muted">FocusFence stores your sessions in this browser only. Nothing is sent to a server.</p>
        <div className="button-row settings-actions">
          <button className="button button--secondary" onClick={exportData}>Export JSON</button>
          <button className="button button--secondary" onClick={() => fileInput.current?.click()}>Import JSON</button>
          <button className="button button--danger" onClick={clearData}>Clear data</button>
          <input ref={fileInput} className="sr-only" type="file" accept="application/json,.json" onChange={importFile} aria-label="Import FocusFence JSON file" />
        </div>
        <p className="inline-message" aria-live="polite">{message}</p>
      </section>
    </div>
  );
}
