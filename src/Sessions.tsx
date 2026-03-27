import { useMemo } from "react";
import type { DailyLog } from "./useLogStorage";

type SessionsProps = {
  logs: Record<string, DailyLog>;
};

export default function Sessions({ logs }: SessionsProps) {
  const ordered = useMemo(() => {
    return Object.values(logs).sort((a, b) => b.date.localeCompare(a.date));
  }, [logs]);

  return (
    <section className="screen sessions-screen">
      <header className="topbar">
        <p className="brand">ARCHIVE.POMO</p>
        <p className="mode-label">SESSIONS // HISTORY</p>
      </header>

      <main className="screen-body sessions-body">
        <section className="sessions-panel">
          <h2 className="sessions-title">Session Archive</h2>
          <ul className="sessions-list">
            {ordered.map((entry) => (
              <li key={entry.date} className="sessions-row">
                <p className="sessions-date">{entry.date}</p>
                <p className="sessions-meta">{entry.hours.toFixed(1)}h</p>
                <p className="sessions-meta">{entry.tasksCompleted} tasks</p>
              </li>
            ))}
            {ordered.length === 0 ? <li className="sessions-empty">No sessions logged yet</li> : null}
          </ul>
        </section>
      </main>
    </section>
  );
}
