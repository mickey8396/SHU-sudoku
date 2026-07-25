"use client";

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  calculateScore,
  createPuzzle,
  DIFFICULTIES,
  type Difficulty,
  type DifficultyId,
  formatTime,
  PUZZLE_HISTORY_LIMIT,
  type Puzzle,
} from "./sudoku";
import { LineIcon } from "./ui-icons";

type View = "home" | "daily" | "free" | "calendar" | "settings" | "game";
type GameMode = "daily" | "free";
type ThemePreference = "system" | "light" | "dark";

type AttemptRecord = {
  bestSeconds: number;
  completions: number;
  lastCompletedAt: string;
};

type DailyRecord = Partial<Record<DifficultyId, AttemptRecord>>;
type DailyRecords = Record<string, DailyRecord>;
type FreeRecords = Partial<Record<DifficultyId, AttemptRecord>>;

type GameSession = {
  mode: GameMode;
  dateKey: string;
  difficultyId: DifficultyId;
};

type Snapshot = {
  values: number[];
  notes: number[][];
};

type SavedGame = {
  session: GameSession;
  puzzle: Puzzle;
  values: number[];
  notes: number[][];
  seconds: number;
  mistakes: number;
  hints: number;
  noteMode: boolean;
};

type Palette = {
  paper: string;
  paper2: string;
  ink: string;
  quiet: string;
  line: string;
  tone: string;
  solid: string;
  highlight: string;
  highlightInk: string;
};

const DAILY_RECORDS_KEY = "site81-daily-records-v1";
const FREE_RECORDS_KEY = "site81-free-records-v1";
const SETTINGS_KEY = "site81-settings-v1";
const HISTORY_KEY = "site81-puzzle-history-v1";
const ACTIVE_GAME_KEY = "site81-active-game-v1";

const LIGHT_PALETTES: Palette[] = [
  {
    paper: "#e9e6dc",
    paper2: "#f4f1e8",
    ink: "#24231f",
    quiet: "#777368",
    line: "#c8c2b5",
    tone: "#c9b09a",
    solid: "#805c48",
    highlight: "#dbc2a8",
    highlightInk: "#24231f",
  },
  {
    paper: "#e4e7df",
    paper2: "#f2f3ed",
    ink: "#20251f",
    quiet: "#6d746b",
    line: "#bec5ba",
    tone: "#aebda9",
    solid: "#526953",
    highlight: "#c5d0bd",
    highlightInk: "#20251f",
  },
  {
    paper: "#e9e2da",
    paper2: "#f5efe9",
    ink: "#28211e",
    quiet: "#786d67",
    line: "#cbbdb3",
    tone: "#c9a593",
    solid: "#865440",
    highlight: "#dbb9a7",
    highlightInk: "#28211e",
  },
  {
    paper: "#e3e5e5",
    paper2: "#f0f2f1",
    ink: "#202425",
    quiet: "#687174",
    line: "#bbc2c3",
    tone: "#a9b9bc",
    solid: "#4f686d",
    highlight: "#c0ced0",
    highlightInk: "#202425",
  },
];

const DARK_PALETTES: Palette[] = [
  {
    paper: "#22211e",
    paper2: "#2b2925",
    ink: "#eee9df",
    quiet: "#a29c91",
    line: "#4a4640",
    tone: "#775f4f",
    solid: "#c39a7b",
    highlight: "#d8b89a",
    highlightInk: "#241f1b",
  },
  {
    paper: "#1e231f",
    paper2: "#272d28",
    ink: "#e8ede6",
    quiet: "#98a197",
    line: "#414a42",
    tone: "#526754",
    solid: "#9fbb9f",
    highlight: "#b9c9b4",
    highlightInk: "#1d241e",
  },
  {
    paper: "#251f1c",
    paper2: "#302723",
    ink: "#f0e7e0",
    quiet: "#aa9990",
    line: "#50423b",
    tone: "#795243",
    solid: "#cf9174",
    highlight: "#dcb09a",
    highlightInk: "#281d19",
  },
  {
    paper: "#1d2223",
    paper2: "#252c2e",
    ink: "#e7ecec",
    quiet: "#96a1a4",
    line: "#3f4a4d",
    tone: "#4f666b",
    solid: "#9ab8be",
    highlight: "#b8ccd0",
    highlightInk: "#192224",
  },
];

const blankNotes = () => Array.from({ length: 81 }, () => [] as number[]);
const rangeNine = () => Array.from({ length: 9 }, (_, index) => index + 1);

function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function shiftDate(key: string, offset: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + offset);
  return localDateKey(date);
}

function formatDate(key: string): string {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(parseDateKey(key));
}

function monthPaletteIndex(date: Date): number {
  return Math.abs(date.getFullYear() * 12 + date.getMonth()) % LIGHT_PALETTES.length;
}

function isPeer(first: number, second: number): boolean {
  const firstRow = Math.floor(first / 9);
  const firstColumn = first % 9;
  const secondRow = Math.floor(second / 9);
  const secondColumn = second % 9;
  return (
    firstRow === secondRow ||
    firstColumn === secondColumn ||
    (Math.floor(firstRow / 3) === Math.floor(secondRow / 3) &&
      Math.floor(firstColumn / 3) === Math.floor(secondColumn / 3))
  );
}

function safeParse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function validSavedGame(value: unknown): value is SavedGame {
  if (!value || typeof value !== "object") return false;
  const game = value as Partial<SavedGame>;
  return Boolean(
    game.session &&
      game.puzzle &&
      Array.isArray(game.puzzle.puzzle) &&
      game.puzzle.puzzle.length === 81 &&
      Array.isArray(game.puzzle.solution) &&
      game.puzzle.solution.length === 81 &&
      Array.isArray(game.values) &&
      game.values.length === 81 &&
      Array.isArray(game.notes) &&
      game.notes.length === 81,
  );
}

function updateAttempt(
  previous: AttemptRecord | undefined,
  seconds: number,
): AttemptRecord {
  return {
    bestSeconds: previous
      ? Math.min(previous.bestSeconds, seconds)
      : seconds,
    completions: (previous?.completions ?? 0) + 1,
    lastCompletedAt: new Date().toISOString(),
  };
}

function currentStreak(records: DailyRecords): number {
  let streak = 0;
  let cursor = localDateKey();
  while (Object.keys(records[cursor] ?? {}).length > 0) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

function Mast({
  kicker,
  onSettings,
}: {
  kicker: string;
  onSettings: () => void;
}) {
  return (
    <header className="mast">
      <div>
        <h1 className="brand">
          SITE 81 <span>YCL@2026</span>
        </h1>
        <p className="kicker">{kicker}</p>
      </div>
      <button
        className="round-button"
        onClick={onSettings}
        type="button"
        aria-label="開啟設定"
      >
        <LineIcon name="settings" size={19} />
      </button>
    </header>
  );
}

export default function Home() {
  const today = localDateKey();
  const [view, setView] = useState<View>("home");
  const [selectedDate, setSelectedDate] = useState(today);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const date = parseDateKey(today);
    return new Date(date.getFullYear(), date.getMonth(), 1, 12);
  });
  const [themePreference, setThemePreference] =
    useState<ThemePreference>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [records, setRecords] = useState<DailyRecords>({});
  const [freeRecords, setFreeRecords] = useState<FreeRecords>({});
  const [session, setSession] = useState<GameSession | null>(null);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [values, setValues] = useState<number[]>(Array(81).fill(0));
  const [notes, setNotes] = useState<number[][]>(blankNotes);
  const [selected, setSelected] = useState<number | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hints, setHints] = useState(0);
  const [paused, setPaused] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [victoryScore, setVictoryScore] =
    useState<ReturnType<typeof calculateScore> | null>(null);
  const [generating, setGenerating] = useState(false);
  const [errorCell, setErrorCell] = useState<number | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const completionHandled = useRef(false);

  const effectiveMode =
    themePreference === "system"
      ? systemDark
        ? "dark"
        : "light"
      : themePreference;
  const paletteDate = view === "calendar" ? calendarMonth : parseDateKey(selectedDate);
  const paletteIndex = monthPaletteIndex(paletteDate);
  const palette =
    effectiveMode === "dark"
      ? DARK_PALETTES[paletteIndex]
      : LIGHT_PALETTES[paletteIndex];
  const paletteStyle = {
    "--paper": palette.paper,
    "--paper-2": palette.paper2,
    "--ink": palette.ink,
    "--quiet": palette.quiet,
    "--line": palette.line,
    "--tone": palette.tone,
    "--solid": palette.solid,
    "--highlight": palette.highlight,
    "--highlight-ink": palette.highlightInk,
  } as CSSProperties;

  const difficulty = useMemo<Difficulty>(
    () =>
      DIFFICULTIES.find((item) => item.id === session?.difficultyId) ??
      DIFFICULTIES[0],
    [session?.difficultyId],
  );
  const hintsRemaining = Math.max(0, difficulty.hintLimit - hints);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const hydrationTimer = window.setTimeout(() => {
      const savedSettings = safeParse<{ theme?: ThemePreference }>(
        localStorage.getItem(SETTINGS_KEY),
        {},
      );
      if (
        savedSettings.theme === "light" ||
        savedSettings.theme === "dark" ||
        savedSettings.theme === "system"
      ) {
        setThemePreference(savedSettings.theme);
      }
      setRecords(
        safeParse<DailyRecords>(
          localStorage.getItem(DAILY_RECORDS_KEY),
          {},
        ),
      );
      setFreeRecords(
        safeParse<FreeRecords>(localStorage.getItem(FREE_RECORDS_KEY), {}),
      );

      const savedGame = safeParse<unknown>(
        localStorage.getItem(ACTIVE_GAME_KEY),
        null,
      );
      if (validSavedGame(savedGame)) {
        setSession(savedGame.session);
        setPuzzle(savedGame.puzzle);
        setValues(savedGame.values);
        setNotes(savedGame.notes);
        setSeconds(savedGame.seconds);
        setMistakes(savedGame.mistakes);
        setHints(savedGame.hints);
        setNoteMode(savedGame.noteMode);
        setSelectedDate(savedGame.session.dateKey);
        setPaused(true);
        setView("game");
      }
      setHydrated(true);
    }, 0);

    return () => window.clearTimeout(hydrationTimer);
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    if (
      !hydrated ||
      !session ||
      !puzzle ||
      completed ||
      generating
    ) {
      return;
    }
    const savedGame: SavedGame = {
      session,
      puzzle,
      values,
      notes,
      seconds,
      mistakes,
      hints,
      noteMode,
    };
    localStorage.setItem(ACTIVE_GAME_KEY, JSON.stringify(savedGame));
  }, [
    completed,
    generating,
    hints,
    hydrated,
    mistakes,
    noteMode,
    notes,
    puzzle,
    seconds,
    session,
    values,
  ]);

  useEffect(() => {
    if (
      view !== "game" ||
      !puzzle ||
      paused ||
      completed ||
      generating
    ) {
      return;
    }
    const timer = window.setInterval(
      () => setSeconds((current) => current + 1),
      1_000,
    );
    return () => window.clearInterval(timer);
  }, [completed, generating, paused, puzzle, view]);

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden && view === "game" && puzzle && !completed) {
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () =>
      document.removeEventListener("visibilitychange", pauseWhenHidden);
  }, [completed, puzzle, view]);

  const pushUndo = useCallback(() => {
    setUndoStack((stack) => [
      ...stack.slice(-19),
      { values: [...values], notes: notes.map((cell) => [...cell]) },
    ]);
  }, [notes, values]);

  const clearPeerNotes = useCallback((index: number, digit: number) => {
    setNotes((current) =>
      current.map((cellNotes, cellIndex) =>
        isPeer(index, cellIndex)
          ? cellNotes.filter((candidate) => candidate !== digit)
          : cellNotes,
      ),
    );
  }, []);

  const startGame = useCallback(
    (mode: GameMode, difficultyId: DifficultyId, dateKey = selectedDate) => {
      setView("game");
      setGenerating(true);
      setCompleted(false);
      completionHandled.current = false;
      setVictoryScore(null);
      setSession({ mode, dateKey, difficultyId });
      setSelectedDate(dateKey);
      setPuzzle(null);
      setValues(Array(81).fill(0));
      setNotes(blankNotes());
      setSelected(null);
      setUndoStack([]);
      setNoteMode(false);
      setSeconds(0);
      setMistakes(0);
      setHints(0);
      setPaused(false);
      localStorage.removeItem(ACTIVE_GAME_KEY);

      window.setTimeout(() => {
        const recent =
          mode === "free"
            ? safeParse<string[]>(localStorage.getItem(HISTORY_KEY), [])
            : [];
        const seed =
          mode === "daily"
            ? `site81-daily-v1:${dateKey}:${difficultyId}`
            : undefined;
        const nextPuzzle = createPuzzle(difficultyId, recent, seed);
        if (mode === "free") {
          const nextHistory = [
            nextPuzzle.signature,
            ...recent.filter(
              (signature) => signature !== nextPuzzle.signature,
            ),
          ].slice(0, PUZZLE_HISTORY_LIMIT);
          localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
        }
        setPuzzle(nextPuzzle);
        setValues([...nextPuzzle.puzzle]);
        setGenerating(false);
      }, 80);
    },
    [selectedDate],
  );

  const handleNumber = useCallback(
    (digit: number) => {
      if (
        selected === null ||
        !puzzle ||
        puzzle.puzzle[selected] !== 0 ||
        paused ||
        completed ||
        generating
      ) {
        return;
      }

      pushUndo();
      if (noteMode && values[selected] === 0) {
        setNotes((current) =>
          current.map((cellNotes, index) =>
            index === selected
              ? cellNotes.includes(digit)
                ? cellNotes.filter((candidate) => candidate !== digit)
                : [...cellNotes, digit].sort()
              : cellNotes,
          ),
        );
        return;
      }

      const correct = puzzle.solution[selected] === digit;
      setValues((current) =>
        current.map((value, index) => (index === selected ? digit : value)),
      );
      setNotes((current) =>
        current.map((cellNotes, index) =>
          index === selected ? [] : cellNotes,
        ),
      );

      if (correct) {
        clearPeerNotes(selected, digit);
        navigator.vibrate?.(10);
      } else {
        setMistakes((current) => current + 1);
        setErrorCell(selected);
        window.setTimeout(() => setErrorCell(null), 520);
        navigator.vibrate?.([22, 35, 22]);
      }
    },
    [
      clearPeerNotes,
      completed,
      generating,
      noteMode,
      paused,
      puzzle,
      pushUndo,
      selected,
      values,
    ],
  );

  const handleErase = useCallback(() => {
    if (
      selected === null ||
      !puzzle ||
      puzzle.puzzle[selected] !== 0 ||
      paused ||
      completed ||
      generating
    ) {
      return;
    }
    pushUndo();
    setValues((current) =>
      current.map((value, index) => (index === selected ? 0 : value)),
    );
    setNotes((current) =>
      current.map((cellNotes, index) =>
        index === selected ? [] : cellNotes,
      ),
    );
  }, [completed, generating, paused, puzzle, pushUndo, selected]);

  const handleUndo = useCallback(() => {
    const previous = undoStack.at(-1);
    if (!previous || paused || completed || generating) return;
    setValues(previous.values);
    setNotes(previous.notes);
    setUndoStack((stack) => stack.slice(0, -1));
  }, [completed, generating, paused, undoStack]);

  const handleHint = useCallback(() => {
    if (
      !puzzle ||
      paused ||
      completed ||
      generating ||
      hints >= difficulty.hintLimit
    ) {
      return;
    }
    const target =
      selected !== null && values[selected] !== puzzle.solution[selected]
        ? selected
        : values.findIndex(
            (value, index) => value !== puzzle.solution[index],
          );
    if (target < 0) return;
    pushUndo();
    const digit = puzzle.solution[target];
    setValues((current) =>
      current.map((value, index) => (index === target ? digit : value)),
    );
    setNotes((current) =>
      current.map((cellNotes, index) => (index === target ? [] : cellNotes)),
    );
    clearPeerNotes(target, digit);
    setHints((current) => current + 1);
    setSelected(target);
    navigator.vibrate?.(10);
  }, [
    clearPeerNotes,
    completed,
    difficulty.hintLimit,
    generating,
    hints,
    paused,
    puzzle,
    pushUndo,
    selected,
    values,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (view !== "game") return;
      if (event.key >= "1" && event.key <= "9") {
        handleNumber(Number(event.key));
      } else if (event.key === "Backspace" || event.key === "Delete") {
        handleErase();
      } else if (event.key.toLowerCase() === "n") {
        setNoteMode((current) => !current);
      } else if (event.key === "Escape") {
        setPaused((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleErase, handleNumber, view]);

  useEffect(() => {
    if (
      !puzzle ||
      !session ||
      completed ||
      generating ||
      completionHandled.current
    ) {
      return;
    }
    const solved = values.every(
      (value, index) => value === puzzle.solution[index],
    );
    if (!solved) return;

    completionHandled.current = true;
    const completionFrame = window.requestAnimationFrame(() => {
      const result = calculateScore(difficulty, seconds, mistakes, hints);
      setVictoryScore(result);
      setCompleted(true);
      setPaused(true);
      localStorage.removeItem(ACTIVE_GAME_KEY);
      navigator.vibrate?.([32, 48, 72]);

      if (session.mode === "daily") {
        setRecords((current) => {
          const day = current[session.dateKey] ?? {};
          const next: DailyRecords = {
            ...current,
            [session.dateKey]: {
              ...day,
              [session.difficultyId]: updateAttempt(
                day[session.difficultyId],
                seconds,
              ),
            },
          };
          localStorage.setItem(DAILY_RECORDS_KEY, JSON.stringify(next));
          return next;
        });
      } else {
        setFreeRecords((current) => {
          const next: FreeRecords = {
            ...current,
            [session.difficultyId]: updateAttempt(
              current[session.difficultyId],
              seconds,
            ),
          };
          localStorage.setItem(FREE_RECORDS_KEY, JSON.stringify(next));
          return next;
        });
      }
    });

    return () => window.cancelAnimationFrame(completionFrame);
  }, [
    completed,
    difficulty,
    generating,
    hints,
    mistakes,
    puzzle,
    seconds,
    session,
    values,
  ]);

  const selectedValue = selected === null ? 0 : values[selected];
  const numberCounts = rangeNine().map(
    (digit) => values.filter((value) => value === digit).length,
  );

  const leaveGame = () => {
    setPaused(true);
    setCompleted(false);
    setVictoryScore(null);
    setView(session?.mode === "free" ? "free" : "daily");
  };

  const setTheme = (theme: ThemePreference) => {
    setThemePreference(theme);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme }));
  };

  const openDailyDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setView("daily");
  };

  const renderLevelCards = (mode: GameMode) => (
    <div className="level-list">
      {DIFFICULTIES.map((item) => {
        const attempt =
          mode === "daily"
            ? records[selectedDate]?.[item.id]
            : freeRecords[item.id];
        const state = attempt
          ? attempt.completions > 1
            ? `最佳紀錄 · ${formatTime(attempt.bestSeconds)}`
            : `已完成 · ${formatTime(attempt.bestSeconds)}`
          : mode === "daily"
            ? "尚未完成"
            : "尚無紀錄";
        return (
          <button
            className="level-card"
            key={item.id}
            onClick={() => startGame(mode, item.id)}
            type="button"
          >
            <span className="level-name">
              <strong>{item.label}</strong>
              <small>{item.englishLabel}</small>
            </span>
            <span className={`level-state ${attempt ? "done" : "pending"}`}>
              {state}
            </span>
            <LineIcon name="chevron-right" size={18} />
          </button>
        );
      })}
    </div>
  );

  const selectedDayRecord = records[selectedDate] ?? {};
  const selectedDayCount = Object.keys(selectedDayRecord).length;
  const monthPrefix = `${calendarMonth.getFullYear()}-${String(
    calendarMonth.getMonth() + 1,
  ).padStart(2, "0")}`;
  const monthRecords = Object.entries(records).filter(([key]) =>
    key.startsWith(monthPrefix),
  );
  const monthChallengeDays = monthRecords.filter(
    ([, record]) => Object.keys(record).length > 0,
  ).length;
  const monthCompleteDays = monthRecords.filter(
    ([, record]) => Object.keys(record).length === DIFFICULTIES.length,
  ).length;

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1, 12).getDay();
    const daysInMonth = new Date(year, month + 1, 0, 12).getDate();
    return {
      blanks: Array.from({ length: firstDay }, (_, index) => index),
      days: Array.from({ length: daysInMonth }, (_, index) => index + 1),
    };
  }, [calendarMonth]);

  return (
    <main
      className="site81-app"
      data-mode={effectiveMode}
      style={paletteStyle}
    >
      <div className="phone-shell">
        <div className="status-bar" aria-hidden="true">
          <span>9:41</span>
          <span>●●● ︎⌁ ▰</span>
        </div>

        <div className="screen">
          {view === "home" && (
            <>
              <Mast
                kicker={new Intl.DateTimeFormat("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })
                  .format(parseDateKey(today))
                  .toUpperCase()}
                onSettings={() => setView("settings")}
              />
              <p className="tagline">81 格，不接受差不多。</p>

              <section className="feature-card primary-feature">
                <div className="section-label">
                  <span>每日挑戰</span>
                  <span>{today.slice(5).replace("-", " · ")}</span>
                </div>
                <h2>今天，留一段時間給細節。</h2>
                <div
                  className="completion-dots"
                  aria-label={`今日完成 ${Object.keys(records[today] ?? {}).length} 題，共三題`}
                >
                  {DIFFICULTIES.map((item) => (
                    <span
                      className={records[today]?.[item.id] ? "done" : ""}
                      key={item.id}
                    />
                  ))}
                </div>
                <p>三種難度，不限次數。完成任一題，就留下今天的挑戰紀錄。</p>
                <button
                  className="wide-button solid"
                  onClick={() => openDailyDate(today)}
                  type="button"
                >
                  進入今日挑戰
                </button>
              </section>

              <section className="feature-card secondary-feature">
                <div className="section-label">
                  <span>自由遊玩</span>
                  <span>FREE PLAY</span>
                </div>
                <h2>不限日期，照自己的節奏。</h2>
                <p>挑一種現在適合的推理強度，隨時開始，不計入每日挑戰。</p>
                <button
                  className="wide-button"
                  onClick={() => setView("free")}
                  type="button"
                >
                  選擇難度
                </button>
              </section>
            </>
          )}

          {view === "daily" && (
            <>
              <Mast
                kicker="DAILY CHALLENGE"
                onSettings={() => setView("settings")}
              />
              <section className="daily-heading">
                <div>
                  <p className="body-copy">{formatDate(selectedDate)}</p>
                  <h2>今日三題</h2>
                </div>
                <div
                  className="completion-dots"
                  aria-label={`完成 ${selectedDayCount} 題，共三題`}
                >
                  {DIFFICULTIES.map((item) => (
                    <span
                      className={selectedDayRecord[item.id] ? "done" : ""}
                      key={item.id}
                    />
                  ))}
                </div>
              </section>
              <p className="body-copy">
                完成任一難度即留下挑戰日；三題完成，日期標記為全數完成。過去日期也可以補玩。
              </p>
              {renderLevelCards("daily")}
              <button
                className="wide-button"
                onClick={() => {
                  const date = parseDateKey(selectedDate);
                  setCalendarMonth(
                    new Date(date.getFullYear(), date.getMonth(), 1, 12),
                  );
                  setView("calendar");
                }}
                type="button"
              >
                查看日期紀錄
              </button>
            </>
          )}

          {view === "free" && (
            <>
              <Mast
                kicker="FREE PLAY"
                onSettings={() => setView("settings")}
              />
              <section className="page-heading">
                <p className="body-copy">自由遊玩</p>
                <h2>現在想解多深？</h2>
              </section>
              <p className="body-copy">
                不限場次，不影響每日挑戰紀錄。每次都會產生新的唯一解題目。
              </p>
              {renderLevelCards("free")}
            </>
          )}

          {view === "calendar" && (
            <>
              <Mast
                kicker="CHALLENGE LOG"
                onSettings={() => setView("settings")}
              />
              <section className="calendar-heading">
                <button
                  className="round-button"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(
                        calendarMonth.getFullYear(),
                        calendarMonth.getMonth() - 1,
                        1,
                        12,
                      ),
                    )
                  }
                  type="button"
                  aria-label="上個月"
                >
                  <LineIcon name="arrow-left" size={18} />
                </button>
                <div>
                  <p className="body-copy">{calendarMonth.getFullYear()}</p>
                  <h2>
                    {new Intl.DateTimeFormat("en-US", {
                      month: "long",
                    })
                      .format(calendarMonth)
                      .toUpperCase()}
                  </h2>
                </div>
                <button
                  className="round-button next"
                  onClick={() =>
                    setCalendarMonth(
                      new Date(
                        calendarMonth.getFullYear(),
                        calendarMonth.getMonth() + 1,
                        1,
                        12,
                      ),
                    )
                  }
                  type="button"
                  aria-label="下個月"
                >
                  <LineIcon name="arrow-left" size={18} />
                </button>
              </section>
              <div className="calendar-grid" aria-label="每日挑戰日期紀錄">
                {["日", "一", "二", "三", "四", "五", "六"].map(
                  (weekday) => (
                    <span className="weekday" key={weekday}>
                      {weekday}
                    </span>
                  ),
                )}
                {calendarDays.blanks.map((blank) => (
                  <span className="calendar-day empty" key={`blank-${blank}`} />
                ))}
                {calendarDays.days.map((day) => {
                  const dateKey = `${monthPrefix}-${String(day).padStart(2, "0")}`;
                  const record = records[dateKey] ?? {};
                  const count = Object.keys(record).length;
                  const future = dateKey > today;
                  return (
                    <button
                      className={[
                        "calendar-day",
                        dateKey === today ? "today" : "",
                        count === DIFFICULTIES.length
                          ? "complete"
                          : count > 0
                            ? "partial"
                            : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      disabled={future}
                      key={dateKey}
                      onClick={() => openDailyDate(dateKey)}
                      type="button"
                      aria-label={`${dateKey}，${
                        count === 3
                          ? "三題完成"
                          : count > 0
                            ? `完成 ${count} 題`
                            : "尚未挑戰"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              <section className="calendar-summary">
                <div>
                  <strong>{monthChallengeDays}</strong>
                  <span>本月挑戰</span>
                </div>
                <div>
                  <strong>{currentStreak(records)}</strong>
                  <span>連續天數</span>
                </div>
                <div>
                  <strong>{monthCompleteDays}</strong>
                  <span>全數完成</span>
                </div>
              </section>
              <p className="calendar-note">
                實心日期代表三題完成；小圓點代表至少完成一題。紀錄保存在這台裝置，過去日期可以補玩。
              </p>
            </>
          )}

          {view === "settings" && (
            <>
              <Mast
                kicker="SETTINGS"
                onSettings={() => setView("settings")}
              />
              <section className="page-heading">
                <p className="body-copy">DESIGN FOR DESIGNER</p>
                <h2>把畫面調成你的光線。</h2>
              </section>
              <section className="settings-card">
                <div className="section-label">
                  <span>顯示模式</span>
                  <span>APPEARANCE</span>
                </div>
                <div className="theme-options">
                  {(
                    [
                      ["system", "跟隨系統"],
                      ["light", "淺色"],
                      ["dark", "深色"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      className={themePreference === value ? "active" : ""}
                      key={value}
                      onClick={() => setTheme(value)}
                      type="button"
                      aria-pressed={themePreference === value}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p>
                  每個月會自動換一組低飽和色票；同月份所有手機一致，深色與淺色各有對應版本。
                </p>
              </section>
              <section className="settings-card">
                <div className="section-label">
                  <span>離線遊玩</span>
                  <span>ON DEVICE</span>
                </div>
                <h3>加入 iPhone 主畫面</h3>
                <p>
                  用 Safari 開啟網站，點分享，再選「加入主畫面」。首次載入後，沒有網路也能繼續玩。
                </p>
              </section>
              <aside className="privacy-note">
                <LineIcon name="lock" size={20} />
                <p>
                  挑戰日期、最佳時間與遊戲進度只保存在這台手機，不需要登入，也不會上傳。
                </p>
              </aside>
            </>
          )}

          {view === "game" && session && (
            <>
              <header className="game-header">
                <button
                  className="round-button"
                  onClick={leaveGame}
                  type="button"
                  aria-label="返回"
                >
                  <LineIcon name="arrow-left" size={19} />
                </button>
                <div>
                  <p className="kicker">{difficulty.englishLabel}</p>
                  <strong>{difficulty.label}</strong>
                </div>
                <button
                  className="timer-button"
                  onClick={() => setPaused((current) => !current)}
                  type="button"
                  aria-label={paused ? "繼續計時" : "暫停計時"}
                >
                  <LineIcon name="clock" size={15} />
                  <span>{formatTime(seconds)}</span>
                </button>
              </header>

              <div
                className={`sudoku-frame ${generating ? "generating" : ""}`}
                aria-busy={generating}
              >
                <div className="sudoku-board" role="grid" aria-label="9 乘 9 數獨盤面">
                  {values.map((value, index) => {
                    const given = Boolean(puzzle?.puzzle[index]);
                    const classNames = ["sudoku-cell"];
                    if (given) classNames.push("given");
                    if (selected === index) classNames.push("selected");
                    else if (selected !== null && isPeer(selected, index)) {
                      classNames.push("peer");
                    }
                    if (selectedValue && value === selectedValue) {
                      classNames.push("same-value");
                    }
                    if (value && puzzle && value !== puzzle.solution[index]) {
                      classNames.push("incorrect");
                    }
                    if (errorCell === index) classNames.push("shake");
                    return (
                      <button
                        className={classNames.join(" ")}
                        disabled={generating || paused}
                        key={index}
                        onClick={() => setSelected(index)}
                        role="gridcell"
                        type="button"
                        aria-label={`第 ${Math.floor(index / 9) + 1} 列，第 ${
                          (index % 9) + 1
                        } 欄${value ? `，數字 ${value}` : "，空格"}`}
                        aria-selected={selected === index}
                      >
                        {value ? (
                          <span className="cell-value">{value}</span>
                        ) : (
                          <span className="cell-notes" aria-hidden="true">
                            {rangeNine().map((digit) => (
                              <i key={digit}>
                                {notes[index]?.includes(digit) ? digit : ""}
                              </i>
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {paused && !generating && !completed && (
                  <div className="pause-layer">
                    <LineIcon name="clock" size={28} />
                    <h2>先停在這一格。</h2>
                    <p>時間已暫停，回來再繼續。</p>
                    <button
                      className="wide-button solid"
                      onClick={() => setPaused(false)}
                      type="button"
                    >
                      繼續遊戲
                    </button>
                  </div>
                )}

                {generating && (
                  <div className="pause-layer" role="status">
                    <span className="loader" aria-hidden="true" />
                    <p>正在排列一題新的數獨…</p>
                  </div>
                )}
              </div>

              <div className="action-grid" aria-label="遊戲工具">
                <button
                  disabled={!undoStack.length || paused}
                  onClick={handleUndo}
                  type="button"
                >
                  <LineIcon name="undo" size={19} />
                  <small>復原</small>
                </button>
                <button onClick={handleErase} type="button" disabled={paused}>
                  <LineIcon name="erase" size={19} />
                  <small>清除</small>
                </button>
                <button
                  className={noteMode ? "active" : ""}
                  onClick={() => setNoteMode((current) => !current)}
                  type="button"
                  disabled={paused}
                  aria-pressed={noteMode}
                >
                  <LineIcon name="note" size={19} />
                  <small>筆記</small>
                </button>
                <button
                  disabled={hintsRemaining === 0 || paused}
                  onClick={handleHint}
                  type="button"
                  aria-label={`提示，剩餘 ${hintsRemaining} 次`}
                >
                  <LineIcon name="hint" size={19} />
                  <small>提示 {hintsRemaining}</small>
                </button>
              </div>

              <div className="number-grid" aria-label="數字選擇">
                {rangeNine().map((digit) => (
                  <button
                    className={numberCounts[digit - 1] >= 9 ? "complete" : ""}
                    disabled={
                      numberCounts[digit - 1] >= 9 || generating || paused
                    }
                    key={digit}
                    onClick={() => handleNumber(digit)}
                    type="button"
                  >
                    {digit}
                  </button>
                ))}
              </div>
              <div className="game-footnote">
                <span>錯誤 {mistakes}</span>
                <span>
                  {session.mode === "daily"
                    ? formatDate(session.dateKey)
                    : "自由遊玩"}
                </span>
              </div>
            </>
          )}
        </div>

        {view !== "game" && (
          <nav className="bottom-nav" aria-label="主要導覽">
            <button
              className={view === "home" || view === "daily" || view === "free" ? "active" : ""}
              onClick={() => setView("home")}
              type="button"
            >
              <LineIcon name="home" size={19} />
              <small>首頁</small>
            </button>
            <button
              className={view === "calendar" ? "active" : ""}
              onClick={() => setView("calendar")}
              type="button"
            >
              <LineIcon name="calendar" size={19} />
              <small>紀錄</small>
            </button>
            <button
              className={view === "settings" ? "active" : ""}
              onClick={() => setView("settings")}
              type="button"
            >
              <LineIcon name="settings" size={19} />
              <small>設定</small>
            </button>
          </nav>
        )}

        {completed && victoryScore && session && (
          <div className="modal-backdrop">
            <section
              className="completion-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="completion-title"
            >
              <div className="result-mark" aria-hidden="true">
                81
              </div>
              <p className="kicker">BEAUTIFULLY DONE</p>
              <h2 id="completion-title">不差一格。</h2>
              <p>
                你完成了「{difficulty.label} {difficulty.englishLabel}」，
                留下 {formatTime(seconds)} 的專注時間。
              </p>
              <div className="result-stats">
                <div>
                  <strong>{formatTime(seconds)}</strong>
                  <span>本次時間</span>
                </div>
                <div>
                  <strong>{mistakes}</strong>
                  <span>錯誤</span>
                </div>
                <div>
                  <strong>{hints}</strong>
                  <span>提示</span>
                </div>
              </div>
              <button
                className="wide-button solid"
                onClick={() =>
                  startGame(
                    session.mode,
                    session.difficultyId,
                    session.dateKey,
                  )
                }
                type="button"
              >
                再玩一場
              </button>
              <button
                className="wide-button"
                onClick={() => {
                  setCompleted(false);
                  setVictoryScore(null);
                  setView(session.mode === "daily" ? "daily" : "free");
                }}
                type="button"
              >
                返回難度選擇
              </button>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
