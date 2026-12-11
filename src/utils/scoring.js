import { scoreConfig } from '../config/scoreConfig.js';

export function durationFromEvents(events, startType, endType, now = Date.now()) {
  let openedAt = null;
  let total = 0;
  for (const event of [...events].sort((a, b) => a.at - b.at)) {
    if (event.type === startType && openedAt === null) openedAt = event.at;
    if (event.type === endType && openedAt !== null) {
      total += Math.max(0, event.at - openedAt);
      openedAt = null;
    }
  }
  if (openedAt !== null) total += Math.max(0, now - openedAt);
  return total;
}

export function getSessionMetrics(session, now = Date.now()) {
  const events = session.events || [];
  const tabSwitches = events.filter((event) => event.type === 'tab_hidden').length;
  const awayMs = durationFromEvents(events, 'tab_hidden', 'tab_visible', now);
  const idleMs = durationFromEvents(events, 'idle_start', 'idle_end', now);
  const score = Math.max(0, Math.min(100, Math.round(
    100
      - tabSwitches * scoreConfig.pointsPerTabSwitch
      - (awayMs / 60000) * scoreConfig.pointsPerAwayMinute
      - (idleMs / 60000) * scoreConfig.pointsPerIdleMinute,
  )));
  return { score, tabSwitches, awayMs, idleMs };
}

export function getDeepWorkBlocks(session, now = Date.now()) {
  const minimumMs = scoreConfig.deepWorkMinutes * 60000;
  const events = (session.events || []).slice().sort((a, b) => a.at - b.at);
  const runs = session.runs || [];
  const blocks = [];

  for (const run of runs) {
    const end = run.end ?? now;
    let blockStart = run.start;
    const interruptions = events.filter((event) =>
      ['tab_hidden', 'tab_visible', 'idle_start', 'idle_end'].includes(event.type)
      && event.at >= run.start && event.at <= end,
    );
    for (const interruption of interruptions) {
      if (interruption.at - blockStart >= minimumMs) {
        blocks.push({ start: blockStart, end: interruption.at });
      }
      blockStart = interruption.at;
    }
    if (end - blockStart >= minimumMs) blocks.push({ start: blockStart, end });
  }
  return blocks;
}

export function getFocusDuration(session, now = Date.now()) {
  const wallMs = (session.runs || []).reduce((total, run) => {
    return total + Math.max(0, (run.end ?? now) - run.start);
  }, 0);
  const { awayMs, idleMs } = getSessionMetrics(session, now);
  return Math.max(0, wallMs - awayMs - idleMs);
}

export function getSessionSummary(session, now = Date.now()) {
  return {
    ...getSessionMetrics(session, now),
    focusMs: getFocusDuration(session, now),
    deepWorkBlocks: getDeepWorkBlocks(session, now),
  };
}
