import { scoreConfig } from '../config/scoreConfig.js';

const SESSIONS_KEY = 'focusfence.sessions.v1';
const ACTIVE_KEY = 'focusfence.active.v1';
const THEME_KEY = 'focusfence.theme.v1';
const IDLE_THRESHOLD_KEY = 'focusfence.idleThreshold.v1';

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error(`Unable to read ${key} from localStorage.`, error);
    return fallback;
  }
}

export function loadSessions() {
  const value = readJson(SESSIONS_KEY, []);
  return Array.isArray(value) ? value : [];
}

export function saveSessions(sessions) {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function loadActiveSession() {
  return readJson(ACTIVE_KEY, null);
}

export function saveActiveSession(session) {
  if (session) localStorage.setItem(ACTIVE_KEY, JSON.stringify(session));
  else localStorage.removeItem(ACTIVE_KEY);
}

export function loadTheme() {
  return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}

export function loadIdleThreshold() {
  const value = Number(localStorage.getItem(IDLE_THRESHOLD_KEY));
  return Number.isFinite(value) && value >= 15 && value <= 600 ? value : scoreConfig.idleThresholdSeconds;
}

export function saveIdleThreshold(value) {
  localStorage.setItem(IDLE_THRESHOLD_KEY, String(value));
}

export function clearStoredData() {
  localStorage.removeItem(SESSIONS_KEY);
  localStorage.removeItem(ACTIVE_KEY);
}

export function sessionsStorageKey() {
  return SESSIONS_KEY;
}

export function activeStorageKey() {
  return ACTIVE_KEY;
}
