export type StageId =
  | "morning-mist"
  | "moss-garden"
  | "quiet-dunes"
  | "clay-light"
  | "moon-rhythm";

export type Stage = {
  id: StageId;
  order: number;
  label: string;
  englishLabel: string;
  description: string;
  imageBase: string;
};

export type StageProgression = {
  unlockedStage: number;
  stageWins: Record<StageId, number>;
};

export type StageCompletion = {
  progression: StageProgression;
  promotedStageId: StageId | null;
};

export const STAGES: Stage[] = [
  {
    id: "morning-mist",
    order: 1,
    label: "晨霧",
    englishLabel: "MORNING MIST",
    description: "從第一道光開始，找回數字的節奏。",
    imageBase: "/icons/stages/stage-01-morning-mist",
  },
  {
    id: "moss-garden",
    order: 2,
    label: "苔庭",
    englishLabel: "MOSS GARDEN",
    description: "沿著線索前進，讓答案慢慢長出。",
    imageBase: "/icons/stages/stage-02-moss-garden",
  },
  {
    id: "quiet-dunes",
    order: 3,
    label: "風丘",
    englishLabel: "QUIET DUNES",
    description: "在起伏之間，看見穩定而清楚的規律。",
    imageBase: "/icons/stages/stage-03-quiet-dunes",
  },
  {
    id: "clay-light",
    order: 4,
    label: "陶光",
    englishLabel: "CLAY LIGHT",
    description: "把更多推理收進一段沉靜的秩序。",
    imageBase: "/icons/stages/stage-04-clay-light",
  },
  {
    id: "moon-rhythm",
    order: 5,
    label: "月序",
    englishLabel: "MOON RHYTHM",
    description: "走完最後一章，完成屬於自己的節奏。",
    imageBase: "/icons/stages/stage-05-moon-rhythm",
  },
];

const EMPTY_STAGE_WINS: Record<StageId, number> = {
  "morning-mist": 0,
  "moss-garden": 0,
  "quiet-dunes": 0,
  "clay-light": 0,
  "moon-rhythm": 0,
};

export function createInitialProgression(): StageProgression {
  return {
    unlockedStage: 1,
    stageWins: { ...EMPTY_STAGE_WINS },
  };
}

export function getStage(stageId: StageId): Stage {
  return STAGES.find((stage) => stage.id === stageId) ?? STAGES[0];
}

export function normalizeProgression(value: unknown): StageProgression {
  const initial = createInitialProgression();
  if (!value || typeof value !== "object") return initial;

  const candidate = value as Partial<StageProgression>;
  const unlockedStage = Math.min(
    STAGES.length,
    Math.max(1, Math.floor(Number(candidate.unlockedStage) || 1)),
  );
  const stageWins = { ...EMPTY_STAGE_WINS };

  if (candidate.stageWins && typeof candidate.stageWins === "object") {
    for (const stage of STAGES) {
      const wins = Number(candidate.stageWins[stage.id]);
      stageWins[stage.id] = Number.isFinite(wins)
        ? Math.max(0, Math.floor(wins))
        : 0;
    }
  }

  return { unlockedStage, stageWins };
}

export function completeStage(
  current: StageProgression,
  stageId: StageId,
): StageCompletion {
  const normalized = normalizeProgression(current);
  const stage = getStage(stageId);
  const stageWins = {
    ...normalized.stageWins,
    [stage.id]: normalized.stageWins[stage.id] + 1,
  };

  const canPromote =
    stage.order === normalized.unlockedStage && stage.order < STAGES.length;
  const unlockedStage = canPromote
    ? normalized.unlockedStage + 1
    : normalized.unlockedStage;

  return {
    progression: { unlockedStage, stageWins },
    promotedStageId: canPromote ? STAGES[unlockedStage - 1].id : null,
  };
}
