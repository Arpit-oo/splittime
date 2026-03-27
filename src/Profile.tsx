import { useMemo } from "react";
import type { DailyLog, DeadlineItem } from "./useLogStorage";

type ProfileProps = {
  logs: Record<string, DailyLog>;
  deadlines: DeadlineItem[];
};

function sumHours(logs: Record<string, DailyLog>): number {
  return Object.values(logs).reduce((sum, entry) => sum + entry.hours, 0);
}

function sumTasks(logs: Record<string, DailyLog>): number {
  return Object.values(logs).reduce((sum, entry) => sum + entry.tasksCompleted, 0);
}

export default function Profile({ logs, deadlines }: ProfileProps) {
  const totalHours = useMemo(() => sumHours(logs), [logs]);
  const totalTasks = useMemo(() => sumTasks(logs), [logs]);
  const activeDays = useMemo(() => Object.keys(logs).length, [logs]);

  const nextDeadline = useMemo(() => {
    return deadlines
      .filter((item) => !item.done)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  }, [deadlines]);

  return (
    <section className="screen profile-screen">
      <header className="topbar">
        <p className="brand">ARCHIVE.POMO</p>
        <p className="mode-label">PROFILE // ANALYTICS</p>
      </header>

      <main className="screen-body profile-body">
        <section className="profile-hero">
          <p className="profile-kicker">OPERATOR PROFILE</p>
          <h2 className="profile-title">EVA_OPERATOR</h2>
          <p className="profile-subtitle">High-intensity focus workflow with archive-grade tracking.</p>
        </section>

        <section className="profile-grid">
          <article className="profile-card">
            <p className="profile-card-label">TOTAL HOURS</p>
            <p className="profile-card-value">{totalHours.toFixed(1)}</p>
          </article>
          <article className="profile-card">
            <p className="profile-card-label">TASKS CLOSED</p>
            <p className="profile-card-value">{totalTasks}</p>
          </article>
          <article className="profile-card">
            <p className="profile-card-label">ACTIVE DAYS</p>
            <p className="profile-card-value">{activeDays}</p>
          </article>
        </section>

        <section className="profile-deadline-card">
          <p className="profile-card-label">NEXT DEADLINE</p>
          {nextDeadline ? (
            <>
              <p className="profile-deadline-title">{nextDeadline.title}</p>
              <p className="profile-deadline-date">{nextDeadline.dueDate}</p>
            </>
          ) : (
            <p className="profile-deadline-empty">No active deadlines</p>
          )}
        </section>
      </main>
    </section>
  );
}
