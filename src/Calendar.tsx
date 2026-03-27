import { useState, useMemo } from "react";
import type { DailyLog, DeadlineItem } from "./useLogStorage";

type CalendarProps = {
  logs: Record<string, DailyLog>;
  deadlines: DeadlineItem[];
  onSaveManualLog: (input: { date: string; hours: number; tasksCompleted: number; notes?: string }) => void;
  onAddDeadline: (input: { title: string; dueDate: string }) => void;
  onToggleDeadline: (id: number) => void;
  onRemoveDeadline: (id: number) => void;
};

export default function Calendar({
  logs,
  deadlines,
  onSaveManualLog,
  onAddDeadline,
  onToggleDeadline,
  onRemoveDeadline,
}: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  });
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [manualHours, setManualHours] = useState<string>("1");
  const [manualTasks, setManualTasks] = useState<string>("1");
  const [manualNotes, setManualNotes] = useState<string>("");
  const [deadlineTitle, setDeadlineTitle] = useState<string>("");
  const [deadlineDate, setDeadlineDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const { year, month, daysInMonth, monthName } = useMemo(() => {
    const [y, m] = currentMonth.split("-");
    const yearNum = Number.parseInt(y, 10);
    const monthNum = Number.parseInt(m, 10);
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const daysIn = new Date(yearNum, monthNum, 0).getDate();

    return {
      year: yearNum,
      month: monthNum,
      daysInMonth: daysIn,
      monthName: monthNames[monthNum - 1],
    };
  }, [currentMonth]);

  const monthStats = useMemo(() => {
    const daysWorked = Object.keys(logs)
      .filter((date) => date.startsWith(currentMonth))
      .map((date) => Number.parseInt(date.split("-")[2], 10));
    const totalHours = Object.values(logs)
      .filter((log) => log.date.startsWith(currentMonth))
      .reduce((sum, log) => sum + log.hours, 0);
    const totalTasks = Object.values(logs)
      .filter((log) => log.date.startsWith(currentMonth))
      .reduce((sum, log) => sum + log.tasksCompleted, 0);

    return { daysWorked, totalHours, totalTasks };
  }, [logs, currentMonth]);

  const monthLogs = useMemo(
    () => Object.values(logs).filter((log) => log.date.startsWith(currentMonth)),
    [logs, currentMonth]
  );

  const peakDay = useMemo(() => {
    if (monthLogs.length === 0) {
      return null;
    }
    const top = monthLogs.reduce((best, current) => (current.hours > best.hours ? current : best));
    return Number.parseInt(top.date.split("-")[2], 10);
  }, [monthLogs]);

  const streakDays = useMemo(() => {
    const allDays = new Set(Object.keys(logs));
    let streak = 0;
    const cursor = new Date();
    while (true) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, "0");
      const d = String(cursor.getDate()).padStart(2, "0");
      const key = `${y}-${m}-${d}`;
      if (!allDays.has(key)) {
        break;
      }
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [logs]);

  const syncIntegrity = useMemo(() => {
    const base = 88;
    const uplift = Math.min(11.8, monthStats.daysWorked.length * 0.7 + monthStats.totalTasks * 0.09);
    return Math.min(99.8, base + uplift);
  }, [monthStats.daysWorked.length, monthStats.totalTasks]);

  const bufferLoad = useMemo(() => {
    const raw = 34 - monthStats.daysWorked.length * 0.9 - monthStats.totalHours * 0.15;
    return Math.max(12.2, Math.min(48.8, raw));
  }, [monthStats.daysWorked.length, monthStats.totalHours]);

  const totalTimeLabel = useMemo(() => {
    const hours = Math.floor(monthStats.totalHours);
    const minutes = Math.round((monthStats.totalHours - hours) * 60);
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }, [monthStats.totalHours]);

  const upcomingDeadlines = useMemo(() => {
    return [...deadlines].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [deadlines]);

  const handleManualLogSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hours = Number.parseFloat(manualHours);
    const tasksCompleted = Number.parseInt(manualTasks, 10);
    if (!manualDate || Number.isNaN(hours) || Number.isNaN(tasksCompleted)) {
      return;
    }
    onSaveManualLog({
      date: manualDate,
      hours,
      tasksCompleted,
      notes: manualNotes.trim(),
    });
    setManualHours("1");
    setManualTasks("1");
    setManualNotes("");
  };

  const handleDeadlineSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!deadlineTitle.trim() || !deadlineDate) {
      return;
    }
    onAddDeadline({ title: deadlineTitle.trim(), dueDate: deadlineDate });
    setDeadlineTitle("");
  };

  const handlePrevMonth = () => {
    const [y, m] = currentMonth.split("-");
    let newMonth = Number.parseInt(m, 10) - 1;
    let newYear = Number.parseInt(y, 10);
    if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    setCurrentMonth(`${newYear}-${String(newMonth).padStart(2, "0")}`);
  };

  const handleNextMonth = () => {
    const [y, m] = currentMonth.split("-");
    let newMonth = Number.parseInt(m, 10) + 1;
    let newYear = Number.parseInt(y, 10);
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    }
    setCurrentMonth(`${newYear}-${String(newMonth).padStart(2, "0")}`);
  };

  const getDayLog = (day: number) => {
    const dateStr = `${currentMonth}-${String(day).padStart(2, "0")}`;
    return logs[dateStr];
  };

  const firstDayOfMonth = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(i);
  }

  return (
    <section className="screen calendar-screen">
      <main className="screen-body calendar-view">
        <section className="calendar-shell">
          <div className="calendar-hero">
            <h2 className="calendar-hero-title">
              LOGS //
              <br />
              CALENDAR
            </h2>
            <div className="calendar-month-row">
              <p className="calendar-month-kicker">{monthName.toUpperCase()}_SYSTEM_ACTIVE</p>
              <div className="calendar-nav-group">
                <button className="calendar-nav-btn" onClick={handlePrevMonth} aria-label="Previous month">
                  ‹
                </button>
                <button className="calendar-nav-btn" onClick={handleNextMonth} aria-label="Next month">
                  ›
                </button>
              </div>
            </div>
          </div>

          <div className="calendar-grid">
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day) => (
              <div key={day} className="calendar-day-header">
                {day}
              </div>
            ))}

            {calendarDays.map((day, idx) => {
              const dayLog = day ? getDayLog(day) : null;
              const isPeak = day !== null && day === peakDay;
              const dateStr = day ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
              const dayDeadlines = dateStr ? deadlines.filter((d) => d.dueDate === dateStr) : [];
              return (
                <article
                  key={idx}
                  className={
                    "calendar-day " +
                    (day ? "active" : "empty") +
                    (dayLog ? " has-log" : "") +
                    (isPeak ? " day-peak" : "") +
                    (selectedDate === dateStr ? " day-selected" : "")
                  }
                  onClick={() => (day && selectedDate !== dateStr) ? setSelectedDate(dateStr) : setSelectedDate(null)}
                  style={{ cursor: day ? "pointer" : "default" }}
                >
                  {day ? (
                    <>
                      <div className="day-number">{String(day).padStart(2, "0")}</div>
                      {dayLog ? (
                        <div className="day-log">
                          {isPeak ? <div className="log-tag">ARCHIVE PEAK</div> : null}
                          <div className="log-hours">{dayLog.hours.toFixed(1)} HRS</div>
                          <div className="log-tasks">{dayLog.tasksCompleted} TASKS</div>
                        </div>
                      ) : (
                        <div className="day-log day-log-empty">NO LOG</div>
                      )}
                      {dayDeadlines.length > 0 && <div className="day-deadline-badge">{dayDeadlines.length}</div>}
                    </>
                  ) : null}
                </article>
              );
            })}
          </div>

          <div className="calendar-stats-panels">
            <article className="stats-panel stats-panel-total">
              <p className="stats-title">TOTAL_TIME</p>
              <p className="stats-big">{totalTimeLabel}</p>
              <div className="stats-meta-row">
                <span>GLOBAL_RANK</span>
                <span>#{String(Math.max(1, 100 - monthStats.daysWorked.length * 3)).padStart(3, "0")}</span>
              </div>
            </article>

            <article className="stats-panel stats-panel-status">
              <p className="stats-title stats-title-ital">// ARCHIVE_LOG_STATUS</p>
              <div className="status-row">
                <span>SYNC_INTEGRITY</span>
                <span>{syncIntegrity.toFixed(1)}%</span>
              </div>
              <div className="status-bar">
                <div className="status-bar-fill status-fill-sync" style={{ width: `${syncIntegrity}%` }} />
              </div>
              <div className="status-row">
                <span>BUFFER_LOAD</span>
                <span>{bufferLoad.toFixed(1)}%</span>
              </div>
              <div className="status-bar">
                <div className="status-bar-fill status-fill-buffer" style={{ width: `${bufferLoad}%` }} />
              </div>
            </article>

            <article className="stats-panel stats-panel-streak">
              <p className="stats-title stats-title-ital">STREAK</p>
              <div className="streak-row">
                <span className="streak-number">{streakDays}</span>
                <span className="streak-label">DAYS</span>
              </div>
            </article>
          </div>

          <section className="calendar-tools" aria-label="Manual logging and deadlines">
            <article className="tool-panel">
              <h3 className="tool-title">MANUAL LOG ENTRY</h3>
              <form className="tool-form" onSubmit={handleManualLogSubmit}>
                <label className="tool-label">
                  Date
                  <input
                    className="tool-input"
                    type="date"
                    value={manualDate}
                    onChange={(event) => setManualDate(event.target.value)}
                    required
                  />
                </label>
                <label className="tool-label">
                  Hours
                  <input
                    className="tool-input"
                    type="number"
                    min="0"
                    step="0.25"
                    value={manualHours}
                    onChange={(event) => setManualHours(event.target.value)}
                    required
                  />
                </label>
                <label className="tool-label">
                  Tasks Completed
                  <input
                    className="tool-input"
                    type="number"
                    min="0"
                    step="1"
                    value={manualTasks}
                    onChange={(event) => setManualTasks(event.target.value)}
                    required
                  />
                </label>
                <label className="tool-label tool-label-wide">
                  Notes
                  <input
                    className="tool-input"
                    type="text"
                    value={manualNotes}
                    onChange={(event) => setManualNotes(event.target.value)}
                    placeholder="Optional context"
                  />
                </label>
                <button type="submit" className="tool-button">
                  ADD LOG
                </button>
              </form>
            </article>

            <article className="tool-panel">
              <h3 className="tool-title">DEADLINES</h3>
              <form className="tool-form deadlines-form" onSubmit={handleDeadlineSubmit}>
                <label className="tool-label tool-label-wide">
                  Task
                  <input
                    className="tool-input"
                    type="text"
                    value={deadlineTitle}
                    onChange={(event) => setDeadlineTitle(event.target.value)}
                    placeholder="Submit report / ship feature"
                    required
                  />
                </label>
                <label className="tool-label">
                  Due Date
                  <input
                    className="tool-input"
                    type="date"
                    value={deadlineDate}
                    onChange={(event) => setDeadlineDate(event.target.value)}
                    required
                  />
                </label>
                <button type="submit" className="tool-button">
                  ADD DEADLINE
                </button>
              </form>

              <ul className="deadline-list">
                {upcomingDeadlines.map((item) => (
                  <li key={item.id} className={"deadline-row" + (item.done ? " deadline-row-done" : "")}> 
                    <button
                      type="button"
                      className="deadline-toggle"
                      onClick={() => onToggleDeadline(item.id)}
                      aria-label={"Toggle deadline " + item.title}
                    >
                      {item.done ? "✓" : "○"}
                    </button>
                    <div className="deadline-meta">
                      <p className="deadline-title">{item.title}</p>
                      <p className="deadline-date">{item.dueDate}</p>
                    </div>
                    <button
                      type="button"
                      className="deadline-remove"
                      onClick={() => onRemoveDeadline(item.id)}
                      aria-label={"Remove deadline " + item.title}
                    >
                      X
                    </button>
                  </li>
                ))}
                {upcomingDeadlines.length === 0 ? (
                  <li className="deadline-empty">NO DEADLINES YET</li>
                ) : null}
              </ul>
            </article>
          </section>

          {selectedDate && (
            <div className="day-detail-modal">
              <div className="day-detail-content">
                <div className="day-detail-header">
                  <h3>{selectedDate}</h3>
                  <button className="day-detail-close" onClick={() => setSelectedDate(null)}>✕</button>
                </div>
                
                <div className="day-detail-body">
                  <div className="day-detail-section">
                    <h4>TODAY'S LOG</h4>
                    {logs[selectedDate] ? (
                      <div className="day-detail-log">
                        <div className="log-row">
                          <span>Hours:</span>
                          <span className="log-value">{logs[selectedDate].hours.toFixed(1)} HRS</span>
                        </div>
                        <div className="log-row">
                          <span>Tasks:</span>
                          <span className="log-value">{logs[selectedDate].tasksCompleted}</span>
                        </div>
                        {logs[selectedDate].notes && (
                          <div className="log-row">
                            <span>Notes:</span>
                            <span className="log-value">{logs[selectedDate].notes}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="day-detail-empty">No log for this day</p>
                    )}
                  </div>

                  <div className="day-detail-section">
                    <h4>DEADLINES FOR {selectedDate.toUpperCase()}</h4>
                    <ul className="day-detail-deadlines">
                      {deadlines.filter((d) => d.dueDate === selectedDate).map((item) => (
                        <li key={item.id} className={"day-deadline-item" + (item.done ? " done" : "")}>
                          <button
                            type="button"
                            className="day-deadline-toggle"
                            onClick={() => onToggleDeadline(item.id)}
                          >
                            {item.done ? "✓" : "○"}
                          </button>
                          <span className="day-deadline-title">{item.title}</span>
                          <button
                            type="button"
                            className="day-deadline-remove"
                            onClick={() => onRemoveDeadline(item.id)}
                          >
                            X
                          </button>
                        </li>
                      ))}
                    </ul>
                    {deadlines.filter((d) => d.dueDate === selectedDate).length === 0 && (
                      <p className="day-detail-empty">No deadlines for this day</p>
                    )}
                  </div>

                  <div className="day-detail-section">
                    <h4>ADD DEADLINE FOR THIS DAY</h4>
                    <form className="day-detail-form" onSubmit={(e) => {
                      e.preventDefault();
                      if (deadlineTitle.trim()) {
                        onAddDeadline({ title: deadlineTitle.trim(), dueDate: selectedDate });
                        setDeadlineTitle("");
                      }
                    }}>
                      <input
                        type="text"
                        className="tool-input"
                        placeholder="Task description"
                        value={deadlineTitle}
                        onChange={(e) => setDeadlineTitle(e.target.value)}
                        required
                      />
                      <button type="submit" className="tool-button">ADD DEADLINE</button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}

        </section>
      </main>
    </section>
  );
}
