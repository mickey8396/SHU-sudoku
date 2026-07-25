import assert from "node:assert/strict";
import test from "node:test";
import {
  createPuzzle,
  DIFFICULTIES,
  formatTime,
  PUZZLE_HISTORY_LIMIT,
} from "../app/sudoku";

function candidates(board: number[], index: number): number[] {
  const row = Math.floor(index / 9);
  const column = index % 9;
  const used = new Set<number>();
  for (let cursor = 0; cursor < 9; cursor += 1) {
    used.add(board[row * 9 + cursor]);
    used.add(board[cursor * 9 + column]);
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxColumn = Math.floor(column / 3) * 3;
  for (let rowOffset = 0; rowOffset < 3; rowOffset += 1) {
    for (let columnOffset = 0; columnOffset < 3; columnOffset += 1) {
      used.add(
        board[(boxRow + rowOffset) * 9 + boxColumn + columnOffset],
      );
    }
  }
  return Array.from({ length: 9 }, (_, candidate) => candidate + 1).filter(
    (digit) => !used.has(digit),
  );
}

function solutionCount(board: number[], limit = 2): number {
  let count = 0;
  const search = () => {
    if (count >= limit) return;
    let index = -1;
    let nextCandidates: number[] = [];
    for (let cellIndex = 0; cellIndex < 81; cellIndex += 1) {
      if (board[cellIndex] !== 0) continue;
      const cellCandidates = candidates(board, cellIndex);
      if (cellCandidates.length === 0) return;
      if (index === -1 || cellCandidates.length < nextCandidates.length) {
        index = cellIndex;
        nextCandidates = cellCandidates;
        if (cellCandidates.length === 1) break;
      }
    }
    if (index < 0) {
      count += 1;
      return;
    }
    for (const digit of nextCandidates) {
      board[index] = digit;
      search();
      board[index] = 0;
    }
  };
  search();
  return count;
}

function isValidSolution(board: number[]): boolean {
  const expected = "123456789";
  const normalized = (values: number[]) => [...values].sort().join("");
  for (let index = 0; index < 9; index += 1) {
    const row = board.slice(index * 9, index * 9 + 9);
    const column = Array.from(
      { length: 9 },
      (_, rowIndex) => board[rowIndex * 9 + index],
    );
    if (normalized(row) !== expected || normalized(column) !== expected) {
      return false;
    }
  }
  for (let boxRow = 0; boxRow < 3; boxRow += 1) {
    for (let boxColumn = 0; boxColumn < 3; boxColumn += 1) {
      const box: number[] = [];
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          box.push(
            board[(boxRow * 3 + row) * 9 + boxColumn * 3 + column],
          );
        }
      }
      if (normalized(box) !== expected) return false;
    }
  }
  return true;
}

test("all three SITE 81 levels generate valid, uniquely solvable puzzles", () => {
  const signatures = new Set<string>();
  assert.deepEqual(
    DIFFICULTIES.map((difficulty) => difficulty.id),
    ["relaxed", "focused", "intense"],
  );

  for (const difficulty of DIFFICULTIES) {
    const generated = createPuzzle(difficulty.id, [...signatures]);
    assert.equal(generated.puzzle.length, 81);
    assert.equal(generated.solution.length, 81);
    assert.ok(isValidSolution(generated.solution));
    assert.equal(solutionCount([...generated.puzzle]), 1);
    assert.ok(!signatures.has(generated.signature));
    assert.ok(
      generated.puzzle.filter(Boolean).length >= difficulty.clues,
      `${difficulty.label} should retain at least its target clue count`,
    );
    signatures.add(generated.signature);
  }
});

test("daily puzzles are deterministic by date and difficulty", () => {
  const first = createPuzzle(
    "focused",
    [],
    "site81-daily-v1:2026-07-24:focused",
  );
  const second = createPuzzle(
    "focused",
    [],
    "site81-daily-v1:2026-07-24:focused",
  );
  const nextDay = createPuzzle(
    "focused",
    [],
    "site81-daily-v1:2026-07-25:focused",
  );

  assert.deepEqual(second.puzzle, first.puzzle);
  assert.deepEqual(second.solution, first.solution);
  assert.notEqual(nextDay.signature, first.signature);
});

test("free play avoids recent puzzle signatures", () => {
  const recent: string[] = [];
  for (let challenge = 0; challenge < 18; challenge += 1) {
    const generated = createPuzzle("relaxed", recent);
    assert.ok(!recent.includes(generated.signature));
    assert.equal(solutionCount([...generated.puzzle]), 1);
    recent.unshift(generated.signature);
  }
  assert.equal(new Set(recent).size, 18);
  assert.equal(PUZZLE_HISTORY_LIMIT, 1_000);
});

test("hint allowances match the three difficulty levels", () => {
  assert.deepEqual(
    DIFFICULTIES.map((difficulty) => difficulty.hintLimit),
    [5, 3, 1],
  );
});

test("timer formatting stays tabular and predictable", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(522), "08:42");
  assert.equal(formatTime(3_661), "61:01");
});
