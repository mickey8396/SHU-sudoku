"use client";

/* eslint-disable @next/next/no-img-element -- Stage art uses hand-tuned 192px/384px responsive WebP exports for static hosting. */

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
  type DifficultyId,
  formatTime,
  PUZZLE_HISTORY_LIMIT,
  type Puzzle,
} from "./sudoku";
import {
  completeStage,
  createInitialProgression,
  getStage,
  normalizeProgression,
  STAGES,
  type Stage,
  type StageId,
  type StageProgression,
} from "./stages";
import { LineIcon } from "./ui-icons";

type View = "game" | "stats" | "profile";
type GameStep = "stages" | "difficulty" | "playing";

type Profile = {
  name: string;
  avatar: StageId;
};

type Stats = {
  totalScore: number;
  gamesWon: number;
  perfectGames: number;
  streak: number;
  lastPlayed: string | null;
  bestTimes: Record<DifficultyId, number | null>;
};

type Snapshot = {
  values: number[];
  notes: number[][];
};

type StageArtworkProps = {
  stage: Stage;
  size: number;
  className?: string;
  eager?: boolean;
};

const PROFILE_KEY = "xuri-sudoku-profile-v1";
const STATS_KEY = "xuri-sudoku-stats-v1";
const HISTORY_KEY = "xuri-sudoku-puzzle-history-v1";
const PROGRESSION_KEY = "xuri-sudoku-progression-v1";

const DEFAULT_PROFILE: Profile = { name: "旅人", avatar: "morning-mist" };
const EMPTY_STATS: Stats = {
  totalScore: 0,
  gamesWon: 0,
  perfectGames: 0,
  streak: 0,
  lastPlayed: null,
  bestTimes: {
    starter: null,
    easy: null,
    focus: null,
    hard: null,
    master: null,
  },
};

function StageArtwork({ stage, size, className = "", eager = false }: StageArtworkProps) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={`stage-artwork ${className}`.trim()}
      decoding="async"
      height={size}
      loading={eager ? "eager" : "lazy"}
      sizes={`${size}px`}
      src={`${stage.imageBase}-192.webp`}
      srcSet={`${stage.imageBase}-192.webp 192w, ${stage.imageBase}-384.webp 384w`}
      width={size}
    />
  );
}

function FlowSteps({ current }: { current: 1 | 2 | 3 }) {
  const labels = ["選擇關卡", "選擇難度", "開始數獨"];
  return (
    <ol className="flow-steps" aria-label="開始遊戲流程">
      {labels.map((label, index) => {
        const step = (index + 1) as 1 | 2 | 3;
        const state = step < current ? "complete" : step === current ? "active" : "pending";
        return (
          <li className={state} key={label} aria-current={step === current ? "step" : undefined}>
            <span>{step < current ? <LineIcon name="check" size={13} /> : step}</span>
            <small>{label}</small>
          </li>
        );
      })}
    </ol>
  );
}

function blankNotes(): number[][] {
  return Array.from({ length: 81 }, () => []);
}

function isPeer(a: number, b: number): boolean {
  const aRow = Math.floor(a / 9);
  const aColumn = a % 9;
  const bRow = Math.floor(b / 9);
  const bColumn = b % 9;
  return (
    aRow === bRow ||
    aColumn === bColumn ||
    (Math.floor(aRow / 3) === Math.floor(bRow / 3) &&
      Math.floor(aColumn / 3) === Math.floor(bColumn / 3))
  );
}

function todayKey(): string {
  return new Date().toLocaleDateString("sv-SE");
}

function isYesterday(date: string): boolean {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return date === yesterday.toLocaleDateString("sv-SE");
}

function rankForScore(score: number) {
  if (score >= 25_000) {
    return {
      name: "棕櫚金",
      next: Math.max(35_000, Math.ceil((score + 1) / 10_000) * 10_000),
    };
  }
  if (score >= 12_000) return { name: "陶土棕", next: 25_000 };
  if (score >= 5_000) return { name: "鼠尾草", next: 12_000 };
  if (score >= 1_500) return { name: "晨霧", next: 5_000 };
  return { name: "初光", next: 1_500 };
}

function normalizeProfile(value: unknown): Profile {
  if (!value || typeof value !== "object") return DEFAULT_PROFILE;
  const candidate = value as Partial<Profile>;
  const name = typeof candidate.name === "string"
    ? candidate.name.trim().slice(0, 12) || DEFAULT_PROFILE.name
    : DEFAULT_PROFILE.name;
  const avatar = STAGES.some((stage) => stage.id === candidate.avatar)
    ? candidate.avatar as StageId
    : DEFAULT_PROFILE.avatar;
  return { name, avatar };
}

export default function Home() {
  const [view, setView] = useState<View>("game");
  const [gameStep, setGameStep] = useState<GameStep>("stages");
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [profileDraft, setProfileDraft] = useState<Profile>(DEFAULT_PROFILE);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [progression, setProgression] = useState<StageProgression>(createInitialProgression);
  const [selectedStageId, setSelectedStageId] = useState<StageId>("morning-mist");
  const [promotedStageId, setPromotedStageId] = useState<StageId | null>(null);
  const [difficultyId, setDifficultyId] = useState<DifficultyId>("easy");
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
  const [victoryScore, setVictoryScore] = useState<ReturnType<typeof calculateScore> | null>(null);
  const [generating, setGenerating] = useState(false);
  const [errorCell, setErrorCell] = useState<number | null>(null);
  const initialized = useRef(false);

  const difficulty = useMemo(
    () => DIFFICULTIES.find((item) => item.id === difficultyId) ?? DIFFICULTIES[1],
    [difficultyId],
  );
  const selectedStage = useMemo(() => getStage(selectedStageId), [selectedStageId]);
  const profileStage = useMemo(() => getStage(profile.avatar), [profile.avatar]);
  const promotedStage = useMemo(
    () => promotedStageId ? getStage(promotedStageId) : null,
    [promotedStageId],
  );
  const hintsRemaining = Math.max(0, difficulty.hintLimit - hints);

  const pushUndo = useCallback(() => {
    setUndoStack((stack) => [
      ...stack.slice(-19),
      { values: [...values], notes: notes.map((cell) => [...cell]) },
    ]);
  }, [notes, values]);

  const startNewGame = useCallback((nextDifficulty: DifficultyId) => {
    setGenerating(true);
    setCompleted(false);
    setVictoryScore(null);
    setPromotedStageId(null);
    setPaused(false);
    setSelected(null);
    setSeconds(0);
    setMistakes(0);
    setHints(0);
    setNoteMode(false);
    setUndoStack([]);

    window.setTimeout(() => {
      let recent: string[] = [];
      try {
        const storedHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
        recent = Array.isArray(storedHistory)
          ? storedHistory.filter((signature): signature is string => typeof signature === "string")
          : [];
      } catch {
        recent = [];
      }
      const nextPuzzle = createPuzzle(nextDifficulty, recent);
      const nextHistory = [
        nextPuzzle.signature,
        ...recent.filter((signature) => signature !== nextPuzzle.signature),
      ].slice(0, PUZZLE_HISTORY_LIMIT);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
      setPuzzle(nextPuzzle);
      setValues([...nextPuzzle.puzzle]);
      setNotes(blankNotes());
      setDifficultyId(nextDifficulty);
      setGenerating(false);
    }, 80);
  }, []);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const hydrationTimer = window.setTimeout(() => {
      const savedProfile = localStorage.getItem(PROFILE_KEY);
      const savedStats = localStorage.getItem(STATS_KEY);
      const savedProgression = localStorage.getItem(PROGRESSION_KEY);

      if (savedProfile) {
        try {
          const nextProfile = normalizeProfile(JSON.parse(savedProfile));
          setProfile(nextProfile);
          setProfileDraft(nextProfile);
          localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
        } catch {
          setShowProfileEditor(true);
        }
      } else {
        window.setTimeout(() => setShowProfileEditor(true), 450);
      }

      if (savedStats) {
        try {
          setStats({ ...EMPTY_STATS, ...(JSON.parse(savedStats) as Stats) });
        } catch {
          setStats(EMPTY_STATS);
        }
      }

      if (savedProgression) {
        try {
          setProgression(normalizeProgression(JSON.parse(savedProgression)));
        } catch {
          setProgression(createInitialProgression());
        }
      }
    }, 0);

    return () => window.clearTimeout(hydrationTimer);
  }, []);

  useEffect(() => {
    if (
      view !== "game" ||
      gameStep !== "playing" ||
      !puzzle ||
      paused ||
      completed ||
      generating
    ) {
      return;
    }
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1_000);
    return () => window.clearInterval(timer);
  }, [completed, gameStep, generating, paused, puzzle, view]);

  const clearPeerNotes = useCallback((index: number, digit: number) => {
    setNotes((current) =>
      current.map((cellNotes, cellIndex) =>
        isPeer(index, cellIndex)
          ? cellNotes.filter((candidate) => candidate !== digit)
          : cellNotes,
      ),
    );
  }, []);

  const handleNumber = useCallback((digit: number) => {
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

    const isCorrect = puzzle.solution[selected] === digit;
    setValues((current) =>
      current.map((value, index) => (index === selected ? digit : value)),
    );
    setNotes((current) =>
      current.map((cellNotes, index) => (index === selected ? [] : cellNotes)),
    );

    if (isCorrect) {
      clearPeerNotes(selected, digit);
      if (navigator.vibrate) navigator.vibrate(12);
    } else {
      setMistakes((count) => count + 1);
      setErrorCell(selected);
      window.setTimeout(() => setErrorCell(null), 560);
      if (navigator.vibrate) navigator.vibrate([24, 35, 24]);
    }
  }, [clearPeerNotes, completed, generating, noteMode, paused, puzzle, pushUndo, selected, values]);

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
      current.map((cellNotes, index) => (index === selected ? [] : cellNotes)),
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
    if (!puzzle || paused || completed || generating || hints >= difficulty.hintLimit) return;
    const target =
      selected !== null && values[selected] !== puzzle.solution[selected]
        ? selected
        : values.findIndex((value, index) => value !== puzzle.solution[index]);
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
    setHints((count) => count + 1);
    setSelected(target);
    if (navigator.vibrate) navigator.vibrate(12);
  }, [clearPeerNotes, completed, difficulty.hintLimit, generating, hints, paused, puzzle, pushUndo, selected, values]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (view !== "game" || gameStep !== "playing") return;
      if (event.key >= "1" && event.key <= "9") {
        handleNumber(Number(event.key));
      } else if (event.key === "Backspace" || event.key === "Delete") {
        handleErase();
      } else if (event.key.toLowerCase() === "n") {
        setNoteMode((value) => !value);
      } else if (event.key === "Escape") {
        setPaused((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gameStep, handleErase, handleNumber, view]);

  useEffect(() => {
    if (!puzzle || completed || generating || gameStep !== "playing") return;
    const solved = values.every((value, index) => value === puzzle.solution[index]);
    if (!solved) return;

    const completionFrame = window.requestAnimationFrame(() => {
      const result = calculateScore(difficulty, seconds, mistakes, hints);
      const stageCompletion = completeStage(progression, selectedStageId);
      setCompleted(true);
      setVictoryScore(result);
      setProgression(stageCompletion.progression);
      setPromotedStageId(stageCompletion.promotedStageId);
      localStorage.setItem(PROGRESSION_KEY, JSON.stringify(stageCompletion.progression));
      if (navigator.vibrate) navigator.vibrate([35, 50, 80]);

      setStats((current) => {
        const today = todayKey();
        const streak =
          current.lastPlayed === today
            ? current.streak
            : current.lastPlayed && isYesterday(current.lastPlayed)
              ? current.streak + 1
              : 1;
        const currentBest = current.bestTimes[difficultyId];
        const nextStats: Stats = {
          ...current,
          totalScore: current.totalScore + result.total,
          gamesWon: current.gamesWon + 1,
          perfectGames: current.perfectGames + (mistakes === 0 && hints === 0 ? 1 : 0),
          streak,
          lastPlayed: today,
          bestTimes: {
            ...current.bestTimes,
            [difficultyId]: currentBest === null ? seconds : Math.min(currentBest, seconds),
          },
        };
        localStorage.setItem(STATS_KEY, JSON.stringify(nextStats));
        return nextStats;
      });
    });

    return () => window.cancelAnimationFrame(completionFrame);
  }, [completed, difficulty, difficultyId, gameStep, generating, hints, mistakes, progression, puzzle, seconds, selectedStageId, values]);

  const hasPuzzleProgress = useCallback(() =>
    Boolean(puzzle?.puzzle.some((given, index) => given === 0 && values[index] !== 0)),
  [puzzle, values]);

  const chooseStage = (stage: Stage) => {
    if (stage.order > progression.unlockedStage) return;
    setSelectedStageId(stage.id);
    setGameStep("difficulty");
    setPuzzle(null);
    setValues(Array(81).fill(0));
  };

  const chooseDifficulty = (nextDifficulty: DifficultyId) => {
    setGameStep("playing");
    startNewGame(nextDifficulty);
  };

  const leavePuzzle = () => {
    if (hasPuzzleProgress() && !window.confirm("離開會放棄這一題目前的進度，確定返回難度選擇嗎？")) {
      return;
    }
    setPaused(false);
    setCompleted(false);
    setVictoryScore(null);
    setPuzzle(null);
    setValues(Array(81).fill(0));
    setGameStep("difficulty");
  };

  const replacePuzzle = () => {
    if (hasPuzzleProgress() && !window.confirm("換一題會清除目前進度，確定繼續嗎？")) return;
    startNewGame(difficultyId);
  };

  const returnToStageMap = () => {
    setCompleted(false);
    setVictoryScore(null);
    setPromotedStageId(null);
    setPuzzle(null);
    setValues(Array(81).fill(0));
    setGameStep("stages");
    setView("game");
  };

  const continueToPromotedStage = () => {
    if (!promotedStage) return;
    setCompleted(false);
    setVictoryScore(null);
    setPuzzle(null);
    setValues(Array(81).fill(0));
    setSelectedStageId(promotedStage.id);
    setPromotedStageId(null);
    setGameStep("difficulty");
  };

  const saveProfile = () => {
    const nextProfile: Profile = {
      ...profileDraft,
      name: profileDraft.name.trim().slice(0, 12) || "旅人",
    };
    setProfile(nextProfile);
    setProfileDraft(nextProfile);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
    setShowProfileEditor(false);
  };

  const selectedValue = selected === null ? 0 : values[selected];
  const numberCounts = rangeNine().map(
    (digit) => values.filter((value) => value === digit).length,
  );
  const rank = rankForScore(stats.totalScore);
  const previousRankStart =
    stats.totalScore >= 25_000
      ? 25_000
      : stats.totalScore >= 12_000
        ? 12_000
        : stats.totalScore >= 5_000
          ? 5_000
          : stats.totalScore >= 1_500
            ? 1_500
            : 0;
  const rankProgress = Math.min(
    100,
    ((stats.totalScore - previousRankStart) / (rank.next - previousRankStart)) * 100,
  );

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView("game")} aria-label="回到遊戲">
          <span className="brand-mark" aria-hidden="true">序</span>
          <span>
            <strong>序日</strong>
            <small>SUDOKU IN QUIET</small>
          </span>
        </button>
        <button className="profile-chip" onClick={() => setShowProfileEditor(true)}>
          <StageArtwork stage={profileStage} size={28} />
          <span>{profile.name}</span>
        </button>
      </header>

      {view === "game" && gameStep === "stages" && (
        <section className="journey-view" aria-labelledby="stage-title">
          <div className="welcome-row journey-welcome">
            <div>
              <p className="eyebrow">YOUR QUIET JOURNEY</p>
              <h1 id="stage-title">先選一段旅程，<em>再開始。</em></h1>
            </div>
            <div className="unlock-count" aria-label={`已解鎖 ${progression.unlockedStage} 個關卡`}>
              <strong>{progression.unlockedStage}</strong>
              <small>／{STAGES.length} 解鎖</small>
            </div>
          </div>

          <FlowSteps current={1} />

          <div className="stage-list">
            {STAGES.map((stage) => {
              const locked = stage.order > progression.unlockedStage;
              const wins = progression.stageWins[stage.id];
              return (
                <button
                  className={`stage-card ${locked ? "locked" : "unlocked"}`}
                  disabled={locked}
                  key={stage.id}
                  onClick={() => chooseStage(stage)}
                  aria-label={locked ? `${stage.label}，尚未解鎖` : `選擇第 ${stage.order} 章 ${stage.label}`}
                >
                  <span className="stage-art-frame">
                    <StageArtwork stage={stage} size={92} eager={stage.order === 1} />
                    {locked && <span className="stage-lock"><LineIcon name="lock" size={17} /></span>}
                  </span>
                  <span className="stage-card-copy">
                    <small>CHAPTER {String(stage.order).padStart(2, "0")} · {stage.englishLabel}</small>
                    <strong>{stage.label}</strong>
                    <span>{stage.description}</span>
                    <i>{locked ? "完成上一章後解鎖" : wins > 0 ? `已完成 ${wins} 次 · 可再挑戰` : "可開始"}</i>
                  </span>
                  <LineIcon className="stage-chevron" name="chevron-right" size={20} />
                </button>
              );
            })}
          </div>

          <p className="stage-rule-note">已完成關卡可重複挑戰；每次都會重新隨機產生唯一解題目，並避開這台裝置最近 {PUZZLE_HISTORY_LIMIT.toLocaleString()} 題。</p>
        </section>
      )}

      {view === "game" && gameStep === "difficulty" && (
        <section className="difficulty-view" aria-labelledby="difficulty-title">
          <div className="selection-topbar">
            <button onClick={() => setGameStep("stages")} aria-label="返回關卡選擇">
              <LineIcon name="arrow-left" size={20} />
            </button>
            <span>第 {String(selectedStage.order).padStart(2, "0")} 章</span>
          </div>

          <FlowSteps current={2} />

          <div className="stage-spotlight">
            <StageArtwork stage={selectedStage} size={108} eager />
            <div>
              <p className="eyebrow">{selectedStage.englishLabel}</p>
              <h1>{selectedStage.label}</h1>
              <p>{selectedStage.description}</p>
            </div>
          </div>

          <div className="section-heading difficulty-heading">
            <h2 id="difficulty-title">選擇難度</h2>
            <span>5 LEVELS</span>
          </div>

          <div className="difficulty-list">
            {DIFFICULTIES.map((item) => (
              <button key={item.id} onClick={() => chooseDifficulty(item.id)}>
                <span className="difficulty-index">{item.shortLabel}</span>
                <span className="difficulty-copy">
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                  <span className="difficulty-meter" aria-label={`難度 ${item.level} 級`}>
                    {Array.from({ length: 5 }, (_, index) => <i className={index < item.level ? "filled" : ""} key={index} />)}
                  </span>
                </span>
                <span className="difficulty-facts">
                  <small>線索 {item.clues}</small>
                  <small>提示 {item.hintLimit} 次</small>
                </span>
                <LineIcon name="chevron-right" size={18} />
              </button>
            ))}
          </div>
        </section>
      )}

      {view === "game" && gameStep === "playing" && (
        <section className="game-view" aria-label="數獨遊戲">
          <FlowSteps current={3} />

          <div className="game-route-bar">
            <button className="route-back" onClick={leavePuzzle} aria-label="返回難度選擇">
              <LineIcon name="arrow-left" size={19} />
            </button>
            <StageArtwork stage={selectedStage} size={48} eager />
            <div>
              <small>第 {String(selectedStage.order).padStart(2, "0")} 章 · {selectedStage.label}</small>
              <strong>{difficulty.label}</strong>
            </div>
            <div className="hint-balance" aria-label={`剩餘提示 ${hintsRemaining} 次`}>
              <small>提示</small>
              <strong>{hintsRemaining}<i>／{difficulty.hintLimit}</i></strong>
            </div>
          </div>

          <section className="play-card">
            <div className="game-meta">
              <div>
                <span className="level-dot" aria-hidden="true" />
                <strong>{difficulty.description}</strong>
                <small>線索 {difficulty.clues} 格 · 唯一解</small>
              </div>
              <div className="timer-wrap">
                <span>{formatTime(seconds)}</span>
                <button
                  onClick={() => setPaused((value) => !value)}
                  aria-label={paused ? "繼續遊戲" : "暫停遊戲"}
                >
                  <LineIcon name={paused ? "play" : "pause"} size={16} />
                </button>
              </div>
            </div>

            <div
              className={`sudoku-frame ${generating ? "is-generating" : ""}`}
              aria-busy={generating}
            >
              <div className="sudoku-board" role="grid" aria-label="9 乘 9 數獨棋盤">
                {values.map((value, index) => {
                  const isGiven = Boolean(puzzle?.puzzle[index]);
                  const row = Math.floor(index / 9) + 1;
                  const column = (index % 9) + 1;
                  const classNames = ["sudoku-cell"];
                  if (isGiven) classNames.push("given");
                  if (selected === index) classNames.push("selected");
                  else if (selected !== null && isPeer(selected, index)) classNames.push("peer");
                  if (selectedValue && value === selectedValue) classNames.push("same-value");
                  if (value && puzzle && value !== puzzle.solution[index]) classNames.push("incorrect");
                  if (errorCell === index) classNames.push("shake");

                  return (
                    <button
                      key={index}
                      className={classNames.join(" ")}
                      onClick={() => !paused && setSelected(index)}
                      role="gridcell"
                      aria-label={`第 ${row} 列，第 ${column} 欄${value ? `，數字 ${value}` : "，空格"}`}
                      aria-selected={selected === index}
                      disabled={generating}
                    >
                      {value ? (
                        <span className="cell-value">{value}</span>
                      ) : (
                        <span className="cell-notes" aria-hidden="true">
                          {rangeNine().map((digit) => (
                            <i key={digit}>{notes[index]?.includes(digit) ? digit : ""}</i>
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {paused && !completed && (
                <div className="pause-layer">
                  <span aria-hidden="true"><LineIcon name="pause" size={34} /></span>
                  <h2>先歇一會</h2>
                  <p>時間已暫停，回來時再繼續。</p>
                  <button onClick={() => setPaused(false)}>繼續遊戲</button>
                </div>
              )}

              {generating && (
                <div className="generating-layer" role="status">
                  <span className="quiet-loader" aria-hidden="true" />
                  <p>正在為你排列一題新的數獨…</p>
                </div>
              )}
            </div>

            <div className="tool-row" aria-label="遊戲工具">
              <button
                className={noteMode ? "active" : ""}
                onClick={() => setNoteMode((value) => !value)}
                aria-pressed={noteMode}
              >
                <LineIcon className="tool-icon" name="note" size={20} />
                <small>筆記</small>
                {noteMode && <b>ON</b>}
              </button>
              <button onClick={handleUndo} disabled={!undoStack.length}>
                <LineIcon className="tool-icon" name="undo" size={20} />
                <small>復原</small>
              </button>
              <button onClick={handleErase}>
                <LineIcon className="tool-icon" name="erase" size={20} />
                <small>清除</small>
              </button>
              <button
                onClick={handleHint}
                disabled={hintsRemaining === 0 || generating || paused || completed}
                aria-label={`使用提示，剩餘 ${hintsRemaining} 次`}
              >
                <LineIcon className="tool-icon" name="hint" size={20} />
                <small>提示</small>
                <b>{hintsRemaining}</b>
              </button>
            </div>

            <div className="number-pad" aria-label="數字鍵盤">
              {rangeNine().map((digit) => (
                <button
                  key={digit}
                  onClick={() => handleNumber(digit)}
                  className={numberCounts[digit - 1] >= 9 ? "complete" : ""}
                  disabled={numberCounts[digit - 1] >= 9 || generating || paused}
                >
                  {digit}
                </button>
              ))}
            </div>

            <div className="game-footnote">
              <span>錯誤 {mistakes}</span>
              <button onClick={replacePuzzle}>換一題</button>
              <span>基礎分 {difficulty.baseScore.toLocaleString()}</span>
            </div>
          </section>
        </section>
      )}

      {view === "stats" && (
        <section className="sub-view stats-view">
          <p className="eyebrow">YOUR RHYTHM</p>
          <h1>每一次專注，<em>都有留下。</em></h1>

          <div className="score-hero">
            <div>
              <small>累積積分</small>
              <strong>{stats.totalScore.toLocaleString()}</strong>
            </div>
            <div className="rank-seal">
              <span>{rank.name.slice(0, 1)}</span>
              <small>{rank.name}</small>
            </div>
            <div className="rank-progress">
              <i style={{ width: `${rankProgress}%` }} />
            </div>
            <p>距離下一階還有 {(rank.next - stats.totalScore).toLocaleString()} 分</p>
          </div>

          <div className="stat-grid">
            <article><strong>{stats.gamesWon}</strong><span>完成題數</span></article>
            <article><strong>{stats.perfectGames}</strong><span>零失誤</span></article>
            <article><strong>{stats.streak}</strong><span>連續日</span></article>
          </div>

          <section className="journey-summary">
            <div className="section-heading"><h2>關卡進度</h2><span>JOURNEY</span></div>
            <div className="journey-progress-copy">
              <strong>{progression.unlockedStage}／{STAGES.length}</strong>
              <span>已解鎖章節</span>
            </div>
            <div className="journey-progress-bar">
              <i style={{ width: `${(progression.unlockedStage / STAGES.length) * 100}%` }} />
            </div>
            <div className="journey-stage-dots" aria-label="關卡解鎖狀態">
              {STAGES.map((stage) => (
                <span className={stage.order <= progression.unlockedStage ? "unlocked" : ""} key={stage.id}>
                  {String(stage.order).padStart(2, "0")}
                </span>
              ))}
            </div>
          </section>

          <section className="best-times">
            <div className="section-heading">
              <h2>最快紀錄</h2>
              <span>BEST TIME</span>
            </div>
            {DIFFICULTIES.map((item) => (
              <div key={item.id}>
                <span><i>{item.shortLabel}</i>{item.label}</span>
                <strong>{stats.bestTimes[item.id] === null ? "—" : formatTime(stats.bestTimes[item.id]!)}</strong>
              </div>
            ))}
          </section>
        </section>
      )}

      {view === "profile" && (
        <section className="sub-view profile-view">
          <p className="eyebrow">A SPACE OF YOUR OWN</p>
          <h1>把這段安靜，<em>調成你的樣子。</em></h1>
          <button className="profile-card" onClick={() => setShowProfileEditor(true)}>
            <span><StageArtwork stage={profileStage} size={54} /></span>
            <div><strong>{profile.name}</strong><small>編輯名稱與圖像頭像</small></div>
            <LineIcon name="chevron-right" size={20} />
          </button>

          <section className="preference-card">
            <div className="section-heading"><h2>遊戲偏好</h2><span>GAME</span></div>
            <button onClick={returnToStageMap}>
              <span>選擇關卡</span><strong>已解鎖 {progression.unlockedStage}／{STAGES.length}</strong>
            </button>
            <div><span>錯誤提醒</span><strong>即時</strong></div>
            <div><span>資料儲存</span><strong>此裝置</strong></div>
          </section>

          <aside className="privacy-note">
            <LineIcon name="lock" size={23} />
            <p><strong>保留你的安靜。</strong>名稱、頭像、關卡與成績目前只保存在這台裝置，不會上傳。</p>
          </aside>

          <aside className="device-transfer-note">
            <LineIcon name="profile" size={23} />
            <p><strong>準備換裝置？</strong>目前紀錄不會自動帶到新裝置。若要跨裝置使用，必須先加入帳號登入與後端資料庫同步。</p>
          </aside>
        </section>
      )}

      <nav className="bottom-nav" aria-label="主要導覽">
        <button className={view === "game" ? "active" : ""} onClick={() => setView("game")}>
          <LineIcon name="game" size={20} /><small>遊戲</small>
        </button>
        <button className={view === "stats" ? "active" : ""} onClick={() => setView("stats")}>
          <LineIcon name="stats" size={20} /><small>成績</small>
        </button>
        <button className={view === "profile" ? "active" : ""} onClick={() => setView("profile")}>
          <LineIcon name="profile" size={20} /><small>我的</small>
        </button>
      </nav>

      {showProfileEditor && (
        <div className="modal-backdrop" role="presentation">
          <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title">
            <button className="modal-close" onClick={() => setShowProfileEditor(false)} aria-label="關閉">×</button>
            <p className="eyebrow">MAKE IT YOURS</p>
            <h2 id="profile-title">這一格，<em>是你的。</em></h2>
            <label htmlFor="player-name">使用者名稱</label>
            <input
              id="player-name"
              value={profileDraft.name}
              onChange={(event) => setProfileDraft((current) => ({ ...current, name: event.target.value }))}
              placeholder="輸入你的名字"
              maxLength={12}
              autoComplete="nickname"
            />
            <span className="field-label">選擇圖像頭像</span>
            <div className="avatar-grid">
              {STAGES.map((stage) => (
                <button
                  key={stage.id}
                  className={profileDraft.avatar === stage.id ? "active" : ""}
                  onClick={() => setProfileDraft((current) => ({ ...current, avatar: stage.id }))}
                  aria-label={`選擇 ${stage.label} 頭像`}
                  aria-pressed={profileDraft.avatar === stage.id}
                >
                  <StageArtwork stage={stage} size={48} />
                </button>
              ))}
            </div>
            <button className="primary-button" onClick={saveProfile}>儲存我的設定</button>
          </section>
        </div>
      )}

      {completed && victoryScore && (
        <div className="modal-backdrop victory-backdrop">
          <div className="confetti" aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => (
              <i key={index} style={{ "--i": index } as CSSProperties} />
            ))}
          </div>
          <section className="victory-modal" role="dialog" aria-modal="true" aria-labelledby="victory-title">
            <div className="victory-orbit" aria-hidden="true"><span><LineIcon name="check" size={25} /></span></div>
            <p className="eyebrow">BEAUTIFULLY DONE</p>
            <h2 id="victory-title">完成了，<em>{profile.name}。</em></h2>
            <p className="victory-copy">你完成了「{selectedStage.label}」的一題數獨，留下 {formatTime(seconds)} 的專注時間。</p>

            {promotedStage && (
              <div className="promotion-card">
                <StageArtwork stage={promotedStage} size={76} eager />
                <div><small>NEW CHAPTER</small><strong>已解鎖 · {promotedStage.label}</strong><span>{promotedStage.description}</span></div>
              </div>
            )}

            {!promotedStage && selectedStage.order === STAGES.length && (
              <p className="final-stage-note">五個章節都已解鎖，你可以自由選擇喜歡的關卡與難度繼續挑戰。</p>
            )}

            <strong className="points-earned">+{victoryScore.total.toLocaleString()}<small>本題積分</small></strong>
            <div className="score-breakdown">
              <span>基礎分 <b>+{difficulty.baseScore}</b></span>
              <span>時間獎勵 <b>+{victoryScore.timeBonus}</b></span>
              {victoryScore.cleanBonus > 0 && <span>零失誤 <b>+{victoryScore.cleanBonus}</b></span>}
              {victoryScore.penalties > 0 && <span>提示／錯誤 <b>−{victoryScore.penalties}</b></span>}
            </div>
            {promotedStage ? (
              <div className="victory-action-stack">
                <button className="primary-button" onClick={continueToPromotedStage}>選擇下一章難度</button>
                <button className="secondary-button" onClick={() => startNewGame(difficultyId)}>再挑戰本章</button>
              </div>
            ) : (
              <button className="primary-button" onClick={() => startNewGame(difficultyId)}>同章再玩一題</button>
            )}
            <p className="victory-replay-note">再次挑戰會依目前難度重新產生題目，不會沿用剛完成的盤面。</p>
            <button className="text-button" onClick={returnToStageMap}>回到關卡地圖</button>
          </section>
        </div>
      )}
    </main>
  );
}

function rangeNine(): number[] {
  return Array.from({ length: 9 }, (_, index) => index + 1);
}
