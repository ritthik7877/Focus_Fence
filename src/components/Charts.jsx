import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { dateKey, lastDays } from '../utils/dateHelpers.js';
import { getSessionSummary } from '../utils/scoring.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Filler);

function chartOptions({ min, max, yLabel, theme }) {
  const muted = theme === 'light' ? '#748078' : '#8e9a91';
  const grid = theme === 'light' ? 'rgba(40, 60, 45, .1)' : 'rgba(218, 234, 221, .08)';
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { intersect: false, displayColors: false } },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: muted, maxRotation: 0 } },
      y: { min, max, grid: { color: grid }, border: { display: false }, ticks: { color: muted, precision: 0 }, title: { display: Boolean(yLabel), text: yLabel, color: muted } },
    },
  };
}

export default function Charts({ sessions, theme }) {
  const days = lastDays(7);
  const byDay = days.map((day) => {
    const values = sessions.filter((session) => dateKey(session.startedAt) === dateKey(day));
    if (!values.length) return 0;
    return Math.round(values.reduce((sum, session) => sum + getSessionSummary(session).score, 0) / values.length);
  });
  const hours = Array.from({ length: 12 }, (_, index) => index + 8);
  const focusByHour = hours.map((hour) => sessions
    .filter((session) => new Date(session.startedAt).getHours() === hour)
    .reduce((sum, session) => sum + getSessionSummary(session).focusMs, 0) / 3600000);
  const labels = days.map((day) => day.toLocaleDateString(undefined, { weekday: 'short' }));
  const lineData = {
    labels,
    datasets: [{
      data: byDay,
      borderColor: '#62d19b',
      backgroundColor: 'rgba(98, 209, 155, .12)',
      fill: true,
      tension: 0.35,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointBackgroundColor: '#62d19b',
    }],
  };
  const barData = {
    labels: hours.map((hour) => `${hour % 12 || 12}${hour < 12 ? 'a' : 'p'}`),
    datasets: [{
      data: focusByHour,
      backgroundColor: 'rgba(98, 209, 155, .72)',
      hoverBackgroundColor: '#62d19b',
      borderRadius: 5,
      maxBarThickness: 26,
    }],
  };

  return (
    <div className="chart-grid">
      <section className="panel chart-panel">
        <div className="section-eyebrow">LAST 7 DAYS</div>
        <h2>Focus score trend</h2>
        {sessions.length
          ? <div className="chart-wrap"><Line data={lineData} options={chartOptions({ min: 0, max: 100, theme })} /></div>
          : <div className="chart-empty">Start a session to see your score trend.</div>}
      </section>
      <section className="panel chart-panel">
        <div className="section-eyebrow">YOUR RHYTHM</div>
        <h2>Focus by hour</h2>
        {sessions.length
          ? <div className="chart-wrap"><Bar data={barData} options={chartOptions({ min: 0, yLabel: 'hours', theme })} /></div>
          : <div className="chart-empty">Your focus hours will appear here.</div>}
      </section>
    </div>
  );
}
