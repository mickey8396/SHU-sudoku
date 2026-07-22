import assert from "node:assert/strict";
import test from "node:test";
import {
  createPuzzle,
  DIFFICULTIES,
  PUZZLE_HISTORY_LIMIT,
} from "../app/sudoku";
import {
  completeStage,
  createInitialProgression,
  normalizeProgression,
  STAGES,
} from "../app/stages";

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
      used.add(board[(boxRow + rowOffset) * 9 + boxColumn + columnOffset]);
    }
  }
  return Array.from({ length: 9 }, (_, index) => index + 1).filter(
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
    const column = Array.from({ length: 9 }, (_, rowIndex) => board[rowIndex * 9 + index]);
    if (normalized(row) !== expected || normalized(column) !== expected) return false;
  }
  for (let boxRow = 0; boxRow < 3; boxRow += 1) {
    for (let boxColumn = 0; boxColumn < 3; boxColumn += 1) {
      const box: number[] = [];
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          box.push(board[(boxRow * 3 + row) * 9 + boxColumn * 3 + column]);
        }
      }
      if (normalized(box) !== expected) return false;
    }
  }
  return true;
}

test("all five levels generate a valid, uniquely solvable puzzle", () => {
  const signatures = new Set<string>();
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

test("recent puzzle signatures are avoided", () => {
  const first = createPuzzle("focus");
  const second = createPuzzle("focus", [first.signature]);
  assert.notEqual(second.signature, first.signature);
});

test("replaying the same difficulty keeps generating fresh puzzles", () => {
  const recent: string[] = [];

  for (let challenge = 0; challenge < 30; challenge += 1) {
    const generated = createPuzzle("easy", recent);
    assert.ok(!recent.includes(generated.signature));
    assert.equal(solutionCount([...generated.puzzle]), 1);
    recent.unshift(generated.signature);
  }

  assert.equal(new Set(recent).size, 30);
  assert.equal(PUZZLE_HISTORY_LIMIT, 1_000);
});

test("hint allowances decrease as difficulty increases", () => {
  assert.deepEqual(
    DIFFICULTIES.map((difficulty) => difficulty.hintLimit),
    [5, 4, 3, 2, 1],
  );
});

test("stages unlock one chapter at a time after a clear", () => {
  let progression = createInitialProgression();
  assert.equal(progression.unlockedStage, 1);

  for (let index = 0; index < STAGES.length - 1; index += 1) {
    const completion = completeStage(progression, STAGES[index].id);
    progression = completion.progression;
    assert.equal(progression.unlockedStage, index + 2);
    assert.equal(completion.promotedStageId, STAGES[index + 1].id);
  }

  const finalCompletion = completeStage(progression, STAGES.at(-1)!.id);
  assert.equal(finalCompletion.progression.unlockedStage, STAGES.length);
  assert.equal(finalCompletion.promotedStageId, null);
});

test("replaying an earlier stage records a win without skipping progression", () => {
  const progression = normalizeProgression({
    unlockedStage: 3,
    stageWins: { "morning-mist": 2 },
  });
  const completion = completeStage(progression, "morning-mist");
  assert.equal(completion.progression.unlockedStage, 3);
  assert.equal(completion.progression.stageWins["morning-mist"], 3);
  assert.equal(completion.promotedStageId, null);

  const replay = completeStage(completion.progression, "morning-mist");
  assert.equal(replay.progression.unlockedStage, 3);
  assert.equal(replay.progression.stageWins["morning-mist"], 4);
});
