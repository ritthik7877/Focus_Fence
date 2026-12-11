# FocusFence

FocusFence is a frontend-only focus tracker. It estimates focus from tab visibility and idle patterns without webcam access, accounts, or a backend. Session data remains in your browser's local storage.

## Setup

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build, run `npm run build`.

## Features

- Start, pause, resume, and finish timed focus sessions.
- Track tab-hidden/tab-visible transitions and configurable idle periods.
- Live focus score (0–100), session timeline, and 20-minute uninterrupted deep-work blocks.
- Twelve-week daily activity heatmap with per-day session details.
- Daily summary, seven-day score trend, and focus-by-hour chart.
- In-app break reminder after 50 minutes of focused time.
- Light and dark themes, responsive navigation, and keyboard-accessible controls.
- Import/export session JSON, clear local data, and load demo sessions.

## Screenshots

Screenshots can be added here after running the app:

- Session timer and live score
- Dashboard charts and summary
- Twelve-week heatmap

## Privacy and data

FocusFence only reads page visibility and local input activity to calculate session signals. It does not record page contents, URLs, keystrokes, or mouse positions. Session records and preferences are stored in this browser using `localStorage`; exporting is an explicit user action.

## Scoring

Score weights and the default idle/deep-work/break thresholds are in `src/config/scoreConfig.js`. The idle threshold can also be adjusted in Settings.
