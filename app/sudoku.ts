export type DifficultyId = "relaxed" | "focused" | "intense";

export type Difficulty = {
  id: DifficultyId;
  level: number;
  label: string;
  englishLabel: string;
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
    id: "relaxed",
    level: 1,
    label: "輕鬆",
    englishLabel: "RELAXED",
    description: "線索充足，適合暖身與放鬆",
    clues: 42,
    hintLimit: 5,
    baseScore: 800,
  },
  {
    id: "focused",
    level: 2,
    label: "專注",
    englishLabel: "FOCUSED",
    description: "需要一段完整、不被打斷的思考",
    clues: 34,
    hintLimit: 3,
    baseScore: 1_400,
  },
  {
    id: "intense",
    level: 3,
    label: "極限",
    englishLabel: "INTENSE",
    description: "線索精簡，留給想追到底的時刻",
    clues: 27,
    hintLimit: 1,
    baseScore: 2_300,
  },
];

type RandomSource = () => number;

const range = (length: number) => Array.from({ length }, (_, index) => index);

function seededRandom(seed: string): RandomSource {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return () => {
    hash += 0x6d2b79f5;
    let value = hash;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(input: T[], random: RandomSource): T[] {
  const output = [...input];
  for (let index = output.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [output[index], output[target]] = [output[target], output[index]];
  }
  return output;
}

function shuffledGroups(random: RandomSource): number[] {
  return shuffled(range(3), random).flatMap((group) =>
    shuffled(range(3), random).map((offset) => group * 3 + offset),
  );
}

function makeSolvedBoard(random: RandomSource): number[] {
  const rows = shuffledGroups(random);
  const columns = shuffledGroups(random);
  const digits = shuffled(range(9).map((index) => index + 1), random);
  const pattern = (row: number, column: number) =>
    (row * 3 + Math.floor(row / 3) + column) % 9;

  return rows.flatMap((row) =>
    columns.map((column) => digits[pattern(row, column)]),
  );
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

function carvePuzzle(
  solution: number[],
  targetClues: number,
  random: RandomSource,
): number[] {
  const puzzle = [...solution];
  const positions = shuffled(range(81), random);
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

/**
 * A seed makes a puzzle deterministic. Daily challenges use
 * `date + difficulty + version`, so every device receives the same board.
 * Free play omits the seed and continues to avoid recent local puzzles.
 */
export function createPuzzle(
  difficultyId: DifficultyId,
  recentSignatures: string[] = [],
  seed?: string,
): Puzzle {
  const difficulty =
    DIFFICULTIES.find((item) => item.id === difficultyId) ?? DIFFICULTIES[0];
  const recent = new Set(
    recentSignatures.filter((signature) => typeof signature === "string"),
  );
  const random = seed ? seededRandom(seed) : Math.random;

  for (let attempt = 0; attempt < FRESH_PUZZLE_ATTEMPTS; attempt += 1) {
    const solution = makeSolvedBoard(random);
    const puzzle = carvePuzzle(solution, difficulty.clues, random);

    for (const offset of shuffled(range(9), random)) {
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
  const timeTargets = [0, 600, 900, 1_500];
  const timeBonus = Math.max(
    0,
    Math.round((timeTargets[difficulty.level] - seconds) * 0.65),
  );
  const cleanBonus =
    mistakes === 0 ? Math.round(difficulty.baseScore * 0.2) : 0;
  const penalties = mistakes * 45 + hints * 120;
  const total = Math.max(
    100,
    difficulty.baseScore + timeBonus + cleanBonus - penalties,
  );
  return { total, timeBonus, cleanBonus, penalties };
}
