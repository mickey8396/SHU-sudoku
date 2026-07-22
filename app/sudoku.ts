export type DifficultyId = "starter" | "easy" | "focus" | "hard" | "master";

export type Difficulty = {
  id: DifficultyId;
  level: number;
  label: string;
  shortLabel: string;
  description: string;
  clues: number;
  hintLimit: number;
  baseScore: number;
};

export type Puzzle = {
  puzzle: number[];
  solution: number[];
  signature: string;
};

export const PUZZLE_HISTORY_LIMIT = 1_000;
const FRESH_PUZZLE_ATTEMPTS = 50;

export const DIFFICULTIES: Difficulty[] = [
  {
    id: "starter",
    level: 1,
    label: "入門",
    shortLabel: "01",
    description: "節奏輕盈，適合暖身",
    clues: 46,
    hintLimit: 5,
    baseScore: 500,
  },
  {
    id: "easy",
    level: 2,
    label: "輕鬆",
    shortLabel: "02",
    description: "需要一點觀察力",
    clues: 40,
    hintLimit: 4,
    baseScore: 850,
  },
  {
    id: "focus",
    level: 3,
    label: "專注",
    shortLabel: "03",
    description: "適合一段完整的專注時間",
    clues: 34,
    hintLimit: 3,
    baseScore: 1_300,
  },
  {
    id: "hard",
    level: 4,
    label: "挑戰",
    shortLabel: "04",
    description: "線索稀少，需要多步推理",
    clues: 29,
    hintLimit: 2,
    baseScore: 2_000,
  },
  {
    id: "master",
    level: 5,
    label: "大師",
    shortLabel: "05",
    description: "留給想安靜燃燒腦力的你",
    clues: 25,
    hintLimit: 1,
    baseScore: 3_000,
  },
];

const range = (length: number) => Array.from({ length }, (_, index) => index);

function shuffled<T>(input: T[]): T[] {
  const output = [...input];
  for (let i = output.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [output[i], output[j]] = [output[j], output[i]];
  }
  return output;
}

function shuffledGroups(): number[] {
  return shuffled(range(3)).flatMap((group) =>
    shuffled(range(3)).map((offset) => group * 3 + offset),
  );
}

function makeSolvedBoard(): number[] {
  const rows = shuffledGroups();
  const columns = shuffledGroups();
  const digits = shuffled(range(9).map((index) => index + 1));
  const pattern = (row: number, column: number) =>
    (row * 3 + Math.floor(row / 3) + column) % 9;

  return rows.flatMap((row) =>
    columns.map((column) => digits[pattern(row, column)]),
  );
}

function countSolutions(board: number[], limit = 2): number {
  let solutions = 0;

  const search = () => {
    if (solutions >= limit) return;

    let bestIndex = -1;
    let bestCandidates: number[] = [];

    for (let index = 0; index < 81; index += 1) {
      if (board[index] !== 0) continue;
      const candidates = validCandidates(board, index);
      if (candidates.length === 0) return;
      if (bestIndex === -1 || candidates.length < bestCandidates.length) {
        bestIndex = index;
        bestCandidates = candidates;
        if (candidates.length === 1) break;
      }
    }

    if (bestIndex === -1) {
      solutions += 1;
      return;
    }

    for (const digit of bestCandidates) {
      board[bestIndex] = digit;
      search();
      board[bestIndex] = 0;
      if (solutions >= limit) return;
    }
  };

  search();
  return solutions;
}

function validCandidates(board: number[], index: number): number[] {
  const row = Math.floor(index / 9);
  const column = index % 9;
  const used = new Set<number>();

  for (let cursor = 0; cursor < 9; cursor += 1) {
    used.add(board[row * 9 + cursor]);
    used.add(board[cursor * 9 + column]);
  }

  const startRow = Math.floor(row / 3) * 3;
  const startColumn = Math.floor(column / 3) * 3;
  for (let rowOffset = 0; rowOffset < 3; rowOffset += 1) {
    for (let columnOffset = 0; columnOffset < 3; columnOffset += 1) {
      used.add(board[(startRow + rowOffset) * 9 + startColumn + columnOffset]);
    }
  }

  return range(9)
    .map((candidate) => candidate + 1)
    .filter((candidate) => !used.has(candidate));
}

function carvePuzzle(solution: number[], targetClues: number): number[] {
  const puzzle = [...solution];
  const positions = shuffled(range(81));
  let clueCount = 81;

  for (const position of positions) {
    if (clueCount <= targetClues) break;
    const remembered = puzzle[position];
    puzzle[position] = 0;

    if (countSolutions([...puzzle]) !== 1) {
      puzzle[position] = remembered;
    } else {
      clueCount -= 1;
    }
  }

  return puzzle;
}

function remapPuzzleDigits(
  puzzle: number[],
  solution: number[],
  offset: number,
): Puzzle {
  const remap = (value: number) =>
    value === 0 ? 0 : ((value - 1 + offset) % 9) + 1;
  const remappedPuzzle = puzzle.map(remap);
  const remappedSolution = solution.map(remap);
  return {
    puzzle: remappedPuzzle,
    solution: remappedSolution,
    signature: remappedPuzzle.join(""),
  };
}

export function createPuzzle(
  difficultyId: DifficultyId,
  recentSignatures: string[] = [],
): Puzzle {
  const difficulty =
    DIFFICULTIES.find((item) => item.id === difficultyId) ?? DIFFICULTIES[0];
  const recent = new Set(recentSignatures.filter((signature) => typeof signature === "string"));

  for (let attempt = 0; attempt < FRESH_PUZZLE_ATTEMPTS; attempt += 1) {
    const solution = makeSolvedBoard();
    const puzzle = carvePuzzle(solution, difficulty.clues);

    for (const offset of shuffled(range(9))) {
      const candidate = remapPuzzleDigits(puzzle, solution, offset);
      if (!recent.has(candidate.signature)) return candidate;
    }
  }

  throw new Error("Unable to generate a fresh Sudoku puzzle.");
}

export function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function calculateScore(
  difficulty: Difficulty,
  seconds: number,
  mistakes: number,
  hints: number,
): { total: number; timeBonus: number; cleanBonus: number; penalties: number } {
  const timeTarget = [0, 420, 600, 840, 1_200, 1_500][difficulty.level];
  const timeBonus = Math.max(0, Math.round((timeTarget - seconds) * 0.65));
  const cleanBonus = mistakes === 0 ? Math.round(difficulty.baseScore * 0.2) : 0;
  const penalties = mistakes * 45 + hints * 120;
  const total = Math.max(
    100,
    difficulty.baseScore + timeBonus + cleanBonus - penalties,
  );
  return { total, timeBonus, cleanBonus, penalties };
}
