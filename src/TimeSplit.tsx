import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useTimer } from "./useTimer";
import { useLogStorage } from "./useLogStorage";
import Calendar from "./Calendar";
import Profile from "./Profile";
import Sessions from "./Sessions";
import Dither from "./Dither";

type ScreenProps = {
  time: string;
  isRunning: boolean;
  onStart: () => void;
  onPause: () => void;
  onResetOrBack: () => void;
};

type Task = {
  id: number;
  text: string;
  done: boolean;
};

type BreakScreenProps = ScreenProps & {
  tasks: Task[];
  draftTask: string;
  onDraftChange: (value: string) => void;
  onAddTask: (event: FormEvent<HTMLFormElement>) => void;
  onToggleTask: (id: number) => void;
  onRemoveTask: (id: number) => void;
};

type AppView = "dash" | "logs" | "sessions" | "profile";

const navItems: Array<{ key: AppView; label: string }> = [
  { key: "dash", label: "DASH" },
  { key: "logs", label: "LOGS" },
  { key: "sessions", label: "SESSIONS" },
  { key: "profile", label: "PROFILE" },
];

function FocusScreen({ time, isRunning, onStart, onPause, onResetOrBack }: ScreenProps) {
  return (
    <section className="screen">
      <header className="topbar">
        <p className="brand">ARCHIVE.POMO</p>
        <p className="mode-label">FOCUS PROTOCOL</p>
      </header>

      <main className="screen-body timer-body">
        <p className="subtitle">DEEP WORK MODE</p>
        <h1 className="focus-time distressed-focus" aria-live="polite" aria-label={"Focus timer " + time}>
          {time}
        </h1>
        <div className="controls">
          <button type="button" className="ts-btn" onClick={onStart} disabled={isRunning}>
            Start
          </button>
          <button type="button" className="ts-btn" onClick={onPause} disabled={!isRunning}>
            Pause
          </button>
          <button type="button" className="ts-btn ts-btn-muted" onClick={onResetOrBack}>
            Reset
          </button>
        </div>
      </main>
    </section>
  );
}

function BreakScreen({
  time,
  isRunning,
  onStart,
  onPause,
  onResetOrBack,
  tasks,
  draftTask,
  onDraftChange,
  onAddTask,
  onToggleTask,
  onRemoveTask,
}: BreakScreenProps) {
  return (
    <section className="screen break-screen">
      <header className="topbar">
        <p className="brand">ARCHIVE.POMO</p>
        <p className="mode-label">PEACE STATE</p>
      </header>

      <main className="screen-body timer-body">
        <p className="subtitle">RESTORATIVE INTERVAL</p>
        <h2 className="peace-title distressed-peace">PEACE</h2>
        <p className="break-time" aria-live="polite" aria-label={"Break timer " + time}>
          {time}
        </p>
        <div className="controls">
          <button type="button" className="ts-btn" onClick={onStart} disabled={isRunning}>
            Start
          </button>
          <button type="button" className="ts-btn" onClick={onPause} disabled={!isRunning}>
            Pause
          </button>
          <button type="button" className="ts-btn" onClick={onResetOrBack}>
            Back To Work
          </button>
        </div>

        <section className="task-panel" aria-label="Peace checklist">
          <div className="task-panel-head">
            <p className="task-kicker">CHECKLIST</p>
            <p className="task-meta">{tasks.filter((task) => task.done).length}/{tasks.length} DONE</p>
          </div>

          <form className="task-form" onSubmit={onAddTask}>
            <input
              type="text"
              value={draftTask}
              onChange={(event) => onDraftChange(event.target.value)}
              className="task-input"
              placeholder="Add a calm task"
              aria-label="Add checklist task"
            />
            <button type="submit" className="ts-btn task-add-btn">
              Add
            </button>
          </form>

          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task.id} className="task-row">
                <label className="task-check-wrap">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => onToggleTask(task.id)}
                    className="task-check"
                  />
                  <span className={"task-text" + (task.done ? " task-text-done" : "")}>{task.text}</span>
                </label>
                <button
                  type="button"
                  className="task-remove"
                  onClick={() => onRemoveTask(task.id)}
                  aria-label={"Remove task " + task.text}
                >
                  x
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </section>
  );
}

export default function TimeSplit() {
  const {
    phase,
    formattedTime,
    isRunning,
    completedFocusSessions,
    start,
    pause,
    reset,
    skipToFocus,
    skipToBreak,
  } =
    useTimer();
  const {
    logs,
    deadlines,
    recordFocusSession,
    saveManualLog,
    addDeadline,
    toggleDeadline,
    removeDeadline,
  } = useLogStorage();
  const isFocus = useMemo(() => phase === "focus", [phase]);
  const [draftTask, setDraftTask] = useState<string>(() => localStorage.getItem("timesplit_task_draft") ?? "");
  const [tasks, setTasks] = useState<Task[]>(() => {
    const raw = localStorage.getItem("timesplit_tasks");
    if (!raw) {
      return [
        { id: 1, text: "Hydrate", done: false },
        { id: 2, text: "Deep breath x3", done: false },
        { id: 3, text: "Neck stretch", done: true },
      ];
    }
    try {
      return JSON.parse(raw) as Task[];
    } catch {
      return [
        { id: 1, text: "Hydrate", done: false },
        { id: 2, text: "Deep breath x3", done: false },
        { id: 3, text: "Neck stretch", done: true },
      ];
    }
  });
  const [activeView, setActiveView] = useState<AppView>("dash");
  const loggedFocusRef = useRef<number>(0);

  useEffect(() => {
    localStorage.setItem("timesplit_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("timesplit_task_draft", draftTask);
  }, [draftTask]);

  useEffect(() => {
    if (completedFocusSessions <= loggedFocusRef.current) {
      return;
    }
    const diff = completedFocusSessions - loggedFocusRef.current;
    for (let i = 0; i < diff; i += 1) {
      recordFocusSession(tasks);
    }
    loggedFocusRef.current = completedFocusSessions;
  }, [completedFocusSessions, recordFocusSession, tasks]);

  const handlePauseToPeace = () => {
    pause();
    skipToBreak();
  };

  const handleAddTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draftTask.trim();
    if (!text) {
      return;
    }
    setTasks((prev) => [...prev, { id: Date.now(), text, done: false }]);
    setDraftTask("");
  };

  const handleToggleTask = (id: number) => {
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  };

  const handleRemoveTask = (id: number) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  return (
    <>
      <div
        className="dither-global-bg"
        style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", zIndex: -1, pointerEvents: "auto" }}
        aria-hidden="true"
      >
        <Dither
          waveColor={[0.05, 0.1, 0.2]}
          disableAnimation={false}
          enableMouseInteraction
          mouseRadius={0.3}
          colorNum={4}
          pixelSize={2}
          waveAmplitude={1.0}
          waveFrequency={1.7}
          waveSpeed={0.005}
        />
      </div>

      <div className="timesplit-shell" data-phase={phase} data-view={activeView}>

      <nav className="app-nav" aria-label="Primary app navigation">
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            className={"app-nav-btn" + (activeView === item.key ? " app-nav-btn-active" : "")}
            onClick={() => setActiveView(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <AnimatePresence initial={false} mode="wait">
        {activeView === "dash" ? (
          <motion.div
            key="dash-view"
            className="app-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <AnimatePresence initial={false} mode="wait">
              {isFocus ? (
                <motion.div
                  key="focus"
                  className="screen-layer"
                  initial={{ x: 0, opacity: 1 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: "-100%", opacity: 0.92 }}
                  transition={{
                    duration: 0.72,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <FocusScreen
                    time={formattedTime}
                    isRunning={isRunning}
                    onStart={start}
                    onPause={handlePauseToPeace}
                    onResetOrBack={reset}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="break"
                  className="screen-layer"
                  initial={{ x: "100%", opacity: 0.92 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: "100%", opacity: 0.92 }}
                  transition={{
                    duration: 0.72,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <BreakScreen
                    time={formattedTime}
                    isRunning={isRunning}
                    onStart={start}
                    onPause={pause}
                    onResetOrBack={skipToFocus}
                    tasks={tasks}
                    draftTask={draftTask}
                    onDraftChange={setDraftTask}
                    onAddTask={handleAddTask}
                    onToggleTask={handleToggleTask}
                    onRemoveTask={handleRemoveTask}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : null}

        {activeView === "logs" ? (
          <motion.div
            key="logs-view"
            className="app-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Calendar
              logs={logs}
              deadlines={deadlines}
              onSaveManualLog={saveManualLog}
              onAddDeadline={addDeadline}
              onToggleDeadline={toggleDeadline}
              onRemoveDeadline={removeDeadline}
            />
          </motion.div>
        ) : null}

        {activeView === "sessions" ? (
          <motion.div
            key="sessions-view"
            className="app-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Sessions logs={logs} />
          </motion.div>
        ) : null}

        {activeView === "profile" ? (
          <motion.div
            key="profile-view"
            className="app-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Profile logs={logs} deadlines={deadlines} />
          </motion.div>
        ) : null}
      </AnimatePresence>
      </div>

      <div className="crt-vignette" aria-hidden="true" />
    </>
  );
}
