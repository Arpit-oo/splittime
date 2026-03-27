import { useState, useCallback, useEffect } from "react";

export type TaskSnapshot = { id: number; text: string; done: boolean };

export type DailyLog = {
  date: string;
  hours: number;
  tasksCompleted: number;
  tasksList: TaskSnapshot[];
  notes?: string;
};

export type DeadlineItem = {
  id: number;
  title: string;
  dueDate: string;
  done: boolean;
  createdAt: string;
};

type LogsStorage = {
  [date: string]: DailyLog;
};

const LOGS_STORAGE_KEY = "timesplit_logs";
const DEADLINES_STORAGE_KEY = "timesplit_deadlines";

type ManualLogInput = {
  date: string;
  hours: number;
  tasksCompleted: number;
  notes?: string;
  tasksList?: TaskSnapshot[];
};

type DeadlineInput = {
  title: string;
  dueDate: string;
};

function clampNumber(value: number, min = 0): number {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.max(min, value);
}

export function useLogStorage() {
  const [logs, setLogs] = useState<LogsStorage>({});
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);

  // Load logs from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(LOGS_STORAGE_KEY);
    if (stored) {
      try {
        setLogs(JSON.parse(stored));
      } catch {
        console.error("Failed to parse logs from storage");
      }
    }

    const storedDeadlines = localStorage.getItem(DEADLINES_STORAGE_KEY);
    if (storedDeadlines) {
      try {
        setDeadlines(JSON.parse(storedDeadlines));
      } catch {
        console.error("Failed to parse deadlines from storage");
      }
    }
  }, []);

  const persistLogs = useCallback((updater: (prev: LogsStorage) => LogsStorage) => {
    setLogs((prev) => {
      const updated = updater(prev);
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const persistDeadlines = useCallback((updater: (prev: DeadlineItem[]) => DeadlineItem[]) => {
    setDeadlines((prev) => {
      const updated = updater(prev);
      localStorage.setItem(DEADLINES_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Auto-log a completed focus session for today.
  const recordFocusSession = useCallback(
    (tasksList: TaskSnapshot[], sessionSeconds = 25 * 60) => {
      const today = new Date().toISOString().split("T")[0];
      const addHours = clampNumber(sessionSeconds / 3600);
      const tasksCompleted = tasksList.filter((t) => t.done).length;

      persistLogs((prev) => {
        const existing = prev[today];
        return {
          ...prev,
          [today]: {
            date: today,
            hours: Number(((existing?.hours ?? 0) + addHours).toFixed(2)),
            tasksCompleted: Math.max(existing?.tasksCompleted ?? 0, tasksCompleted),
            tasksList,
            notes: existing?.notes ?? "",
          },
        };
      });
    },
    [persistLogs]
  );

  // Save a manual log entry for any day.
  const saveManualLog = useCallback(
    (input: ManualLogInput) => {
      const date = input.date.trim();
      if (!date) {
        return;
      }
      const hours = clampNumber(input.hours);
      const tasksCompleted = clampNumber(input.tasksCompleted);

      persistLogs((prev) => {
        const existing = prev[date];
        return {
          ...prev,
          [date]: {
            date,
            hours: Number(((existing?.hours ?? 0) + hours).toFixed(2)),
            tasksCompleted: (existing?.tasksCompleted ?? 0) + tasksCompleted,
            tasksList: input.tasksList ?? existing?.tasksList ?? [],
            notes: input.notes?.trim() || existing?.notes || "",
          },
        };
      });
    },
    [persistLogs]
  );

  const addDeadline = useCallback(
    (input: DeadlineInput) => {
      const title = input.title.trim();
      const dueDate = input.dueDate.trim();
      if (!title || !dueDate) {
        return;
      }

      persistDeadlines((prev) => [
        ...prev,
        {
          id: Date.now(),
          title,
          dueDate,
          done: false,
          createdAt: new Date().toISOString(),
        },
      ]);
    },
    [persistDeadlines]
  );

  const toggleDeadline = useCallback(
    (id: number) => {
      persistDeadlines((prev) =>
        prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
      );
    },
    [persistDeadlines]
  );

  const removeDeadline = useCallback(
    (id: number) => {
      persistDeadlines((prev) => prev.filter((item) => item.id !== id));
    },
    [persistDeadlines]
  );

  // Get stats for a specific month (YYYY-MM)
  const getMonthStats = useCallback((yearMonth: string) => {
    const keys = Object.keys(logs).filter((date) => date.startsWith(yearMonth));
    const totalHours = keys.reduce((sum, date) => sum + (logs[date]?.hours || 0), 0);
    const totalTasks = keys.reduce((sum, date) => sum + (logs[date]?.tasksCompleted || 0), 0);
    return { totalHours, totalTasks, daysWorked: keys.length };
  }, [logs]);

  // Get today's log
  const getTodayLog = useCallback(() => {
    const today = new Date().toISOString().split("T")[0];
    return logs[today];
  }, [logs]);

  return {
    logs,
    deadlines,
    recordFocusSession,
    saveManualLog,
    addDeadline,
    toggleDeadline,
    removeDeadline,
    getMonthStats,
    getTodayLog,
  };
}
