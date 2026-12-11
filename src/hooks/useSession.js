import { useCallback, useEffect, useState } from 'react';
import {
  activeStorageKey,
  loadActiveSession,
  loadSessions,
  saveActiveSession,
  saveSessions,
  sessionsStorageKey,
} from '../utils/storage.js';

function closeOpenRun(session, at) {
  const runs = [...(session.runs || [])];
  const last = runs[runs.length - 1];
  if (last && last.end === null) runs[runs.length - 1] = { ...last, end: at };
  return { ...session, runs };
}

function closeOpenEvents(session, at) {
  const events = [...(session.events || [])];
  for (const [startType, endType] of [['tab_hidden', 'tab_visible'], ['idle_start', 'idle_end']]) {
    let open = false;
    for (const event of events) {
      if (event.type === startType) open = true;
      if (event.type === endType) open = false;
    }
    if (open) events.push({ type: endType, at });
  }
  return { ...session, events };
}

function restoreActiveSession(tabId) {
  const session = loadActiveSession();
  if (!session || (session.trackerTabId && session.trackerTabId !== tabId)) return session;
  const visibleNow = !document.hidden;
  const events = [...(session.events || [])];
  if (visibleNow) {
    for (const [startType, endType] of [['tab_hidden', 'tab_visible'], ['idle_start', 'idle_end']]) {
      let open = false;
      for (const event of events) {
        if (event.type === startType) open = true;
        if (event.type === endType) open = false;
      }
      if (open) events.push({ type: endType, at: Date.now() });
    }
    const restored = { ...session, events };
    saveActiveSession(restored);
    return restored;
  }
  return session;
}

export default function useSession() {
  const [tabId] = useState(() => {
    let id = sessionStorage.getItem('focusfence.tabId');
    if (!id) {
      id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem('focusfence.tabId', id);
    }
    return id;
  });
  const [sessions, setSessions] = useState(loadSessions);
  const [active, setActive] = useState(() => restoreActiveSession(tabId));
  const [, setTick] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const sync = (event) => {
      if (event.key === sessionsStorageKey()) setSessions(loadSessions());
      if (event.key === activeStorageKey()) setActive(loadActiveSession());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const updateActive = useCallback((updater) => {
    setActive((current) => {
      if (!current) return current;
      const next = updater(current);
      saveActiveSession(next);
      return next;
    });
  }, []);

  const start = useCallback(() => {
    const now = Date.now();
    const savedActive = loadActiveSession();
    if (savedActive) return false;
    const session = {
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      startedAt: now,
      endedAt: null,
      status: 'running',
      trackerTabId: tabId,
      events: [],
      runs: [{ start: now, end: null }],
    };
    saveActiveSession(session);
    setActive(session);
    return true;
  }, [tabId]);

  const pause = useCallback(() => {
    const now = Date.now();
    updateActive((session) => ({
      ...closeOpenEvents(closeOpenRun(session, now), now),
      status: 'paused',
      pausedAt: now,
    }));
  }, [updateActive]);

  const resume = useCallback(() => {
    const now = Date.now();
    updateActive((session) => ({
      ...session,
      status: 'running',
      trackerTabId: tabId,
      pausedAt: null,
      runs: [...(session.runs || []), { start: now, end: null }],
    }));
  }, [tabId, updateActive]);

  const takeOver = useCallback(() => {
    updateActive((session) => ({ ...session, trackerTabId: tabId }));
  }, [tabId, updateActive]);

  const stop = useCallback(() => {
    const now = Date.now();
    setActive((current) => {
      if (!current) return null;
      const completed = {
        ...closeOpenEvents(closeOpenRun(current, now), now),
        status: 'complete',
        endedAt: now,
      };
      setSessions((previous) => {
        const next = [completed, ...previous].slice(0, 1000);
        saveSessions(next);
        return next;
      });
      saveActiveSession(null);
      return null;
    });
  }, []);

  const logEvent = useCallback((type) => {
    const event = { type, at: Date.now() };
    updateActive((session) => ({ ...session, events: [...session.events, event] }));
  }, [updateActive]);

  const clearAll = useCallback(() => {
    setSessions([]);
    setActive(null);
    saveSessions([]);
    saveActiveSession(null);
  }, []);

  const importSessions = useCallback((incoming) => {
    const eventTypes = new Set(['tab_hidden', 'tab_visible', 'idle_start', 'idle_end']);
    if (!Array.isArray(incoming) || incoming.some((item) =>
      !item
      || typeof item.id !== 'string'
      || !Number.isFinite(item.startedAt)
      || !Array.isArray(item.events)
      || item.events.some((event) => !eventTypes.has(event?.type) || !Number.isFinite(event.at))
      || !Array.isArray(item.runs)
      || item.runs.some((run) => !Number.isFinite(run?.start) || (run.end !== null && !Number.isFinite(run.end))),
    )) {
      throw new Error('The selected JSON does not contain valid FocusFence sessions.');
    }
    const unique = new Map([...sessions, ...incoming].map((session) => [session.id, session]));
    const next = [...unique.values()].sort((a, b) => b.startedAt - a.startedAt).slice(0, 1000);
    setSessions(next);
    saveSessions(next);
  }, [sessions]);

  return {
    sessions,
    active,
    trackingHere: !active?.trackerTabId || active.trackerTabId === tabId,
    start,
    pause,
    resume,
    takeOver,
    stop,
    logEvent,
    clearAll,
    importSessions,
  };
}
