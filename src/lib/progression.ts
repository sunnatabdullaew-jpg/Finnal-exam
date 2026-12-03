import { MUSCLE_LABELS, PROGRAM_30_DAYS } from "@/data/program30";
import {
  DayLog,
  ExerciseLog,
  ExercisePlan,
  FitnessAppState,
  MuscleGroup,
  WorkoutDayPlan,
} from "@/types/workout";

export const STORAGE_KEY = "apex30_fitness_state_v1";

export function createInitialExerciseLog(
  exercise: ExercisePlan,
  preCompleted = false
): ExerciseLog {
  return {
    completed: preCompleted,
    setsCompleted: Array.from({ length: exercise.sets }, () => preCompleted),
    actualReps: exercise.targetValue,
    weightKg: exercise.category === "dumbbells" || exercise.category === "legs" ? 6 : undefined,
  };
}

export function createDefaultDayLog(
  plan: WorkoutDayPlan,
  preCompleted = false
): DayLog {
  const exercises: Record<string, ExerciseLog> = {};
  for (const ex of plan.exercises) {
    exercises[ex.id] = createInitialExerciseLog(ex, preCompleted);
  }
  return {
    day: plan.day,
    status: preCompleted ? "completed" : "not_started",
    completedAt: preCompleted ? new Date().toISOString() : undefined,
    durationSeconds: preCompleted ? 34 * 60 : undefined,
    feeling: preCompleted ? "good" : undefined,
    notes: preCompleted
      ? "Выполнено сегодня: упражнения с гантелями, отжимания, пресс и планка. Отличный старт 30-дневного цикла!"
      : "",
    warmupDone: preCompleted,
    cooldownDone: preCompleted,
    exercises,
  };
}

export function createInitialState(): FitnessAppState {
  const day1Plan = PROGRAM_30_DAYS[0];
  return {
    activeDay: 2,
    logs: {
      1: createDefaultDayLog(day1Plan, true),
    },
    recovery: {
      sleepHours: 7.5,
      energy: 4,
      soreness: 2,
      hydrationLiters: 2.0,
      updatedAt: new Date().toISOString(),
    },
    weeklyReviews: {},
    deloadWeeks: {},
  };
}

export interface SmartExerciseTarget {
  sets: number;
  targetValue: number;
  deltaFromBase: number;
  reason: string | null;
  isDeload: boolean;
}

export function getReadinessScore(state: FitnessAppState): {
  score: number;
  label: string;
  advice: string;
  tone: "good" | "caution" | "rest";
} {
  const { sleepHours, energy, soreness, hydrationLiters } = state.recovery;

  const sleepPts = Math.min(35, Math.max(10, (sleepHours / 8.5) * 35));
  const energyPts = (energy / 5) * 30;
  const sorenessPts = ((6 - soreness) / 5) * 25;
  const waterPts = Math.min(10, (hydrationLiters / 2.5) * 10);

  const score = Math.round(
    Math.min(100, Math.max(15, sleepPts + energyPts + sorenessPts + waterPts))
  );

  if (score >= 75) {
    return {
      score,
      label: "Отличная готовность",
      advice:
        "Организм хорошо восстанавливается. Можно выполнять плановую тренировку и при хорошем самочувствии добавить +1–2 повторения.",
      tone: "good",
    };
  }
  if (score >= 52) {
    return {
      score,
      label: "Умеренная готовность",
      advice:
        "Держитесь базовых повторений с запасом 2 повторения до отказа. Следите за техникой и не гонитесь за рекордами.",
      tone: "caution",
    };
  }
  return {
    score,
    label: "Нужно больше восстановления",
    advice:
      "Высокая усталость или недовосстановление. Рекомендуем включить облегчённый режим недели или уделить время сну и растяжке.",
    tone: "rest",
  };
}

export function getSmartExerciseTarget(
  plan: WorkoutDayPlan,
  exercise: ExercisePlan,
  state: FitnessAppState
): SmartExerciseTarget {
  const isDeload = Boolean(state.deloadWeeks[plan.week]);
  const readiness = getReadinessScore(state);

  if (isDeload) {
    const deloadSets = Math.max(2, exercise.sets - 1);
    const factor = exercise.unit === "seconds" ? 0.8 : 0.8;
    const deloadTarget =
      exercise.unit === "seconds"
        ? Math.max(15, Math.round((exercise.targetValue * factor) / 5) * 5)
        : Math.max(6, Math.round(exercise.targetValue * factor));
    return {
      sets: deloadSets,
      targetValue: deloadTarget,
      deltaFromBase: deloadTarget - exercise.targetValue,
      reason: "Облегчённая неделя (-20% нагрузки для восстановления)",
      isDeload: true,
    };
  }

  let bonus = 0;
  let reason: string | null = null;

  // Check previous completed workout with same progressionTag
  if (exercise.progressionTag && plan.day > 1) {
    let latestPrevValue: number | null = null;
    let latestFeeling: DayLog["feeling"] | undefined;

    for (let d = plan.day - 1; d >= 1; d--) {
      const log = state.logs[d];
      if (!log || log.status !== "completed") continue;
      const prevPlan = PROGRAM_30_DAYS[d - 1];
      const prevEx = prevPlan.exercises.find(
        (e) => e.progressionTag === exercise.progressionTag
      );
      if (prevEx && log.exercises[prevEx.id]?.completed) {
        latestPrevValue = log.exercises[prevEx.id].actualReps;
        latestFeeling = log.feeling;
        break;
      }
    }

    const prevWeekReview = state.weeklyReviews[plan.week - 1];

    if (latestPrevValue !== null) {
      if (latestFeeling === "exhausted") {
        bonus = -1;
        reason = "Снижено для защиты от перетренированности";
      } else if (
        (latestFeeling === "easy" || prevWeekReview?.rating === "great") &&
        readiness.score >= 70 &&
        plan.week >= 2
      ) {
        const step = exercise.unit === "seconds" ? 5 : 1;
        const proposed = latestPrevValue + step;
        if (proposed > exercise.targetValue) {
          bonus = Math.min(exercise.unit === "seconds" ? 10 : 2, proposed - exercise.targetValue);
          reason = `+${bonus} ${exercise.unit === "seconds" ? "сек" : "повт."} за уверенный прогресс`;
        }
      }
    } else if (prevWeekReview?.progressionBonus && readiness.score >= 65) {
      const step =
        exercise.unit === "seconds"
          ? prevWeekReview.progressionBonus * 5
          : prevWeekReview.progressionBonus;
      bonus = step;
      reason = `+${step} ${exercise.unit === "seconds" ? "сек" : "повт."} по итогам недели`;
    }
  }

  const finalTarget = Math.max(
    exercise.unit === "seconds" ? 15 : 5,
    exercise.targetValue + bonus
  );

  return {
    sets: exercise.sets,
    targetValue: finalTarget,
    deltaFromBase: finalTarget - exercise.targetValue,
    reason,
    isDeload: false,
  };
}

export interface MuscleRecoveryInfo {
  muscle: Exclude<MuscleGroup, "recovery">;
  label: string;
  recoveryPercent: number;
  lastTrainedDay: number | null;
  statusLabel: string;
  statusTone: "ready" | "recovering" | "fatigued";
}

const TRACKED_MUSCLES: Exclude<MuscleGroup, "recovery">[] = [
  "chest",
  "back",
  "shoulders",
  "arms",
  "abs",
  "legs",
];

export function getMuscleRecoveryStatus(
  state: FitnessAppState
): MuscleRecoveryInfo[] {
  const completedDays = Object.values(state.logs)
    .filter((l) => l.status === "completed")
    .map((l) => l.day)
    .sort((a, b) => b - a);

  const referenceDay = Math.max(
    state.activeDay,
    (completedDays[0] ?? 1) + 1
  );

  const sorenessPenalty = Math.max(0, (state.recovery.soreness - 2) * 8);
  const sleepBonus = state.recovery.sleepHours >= 7.5 ? 5 : -8;

  return TRACKED_MUSCLES.map((muscle) => {
    let lastDay: number | null = null;
    for (const d of completedDays) {
      const plan = PROGRAM_30_DAYS[d - 1];
      if (!plan || plan.type === "rest" || plan.type === "active_recovery") {
        continue;
      }
      const trained = plan.exercises.some((ex) => ex.muscles.includes(muscle));
      if (trained) {
        lastDay = d;
        break;
      }
    }

    if (lastDay === null) {
      return {
        muscle,
        label: MUSCLE_LABELS[muscle],
        recoveryPercent: 100,
        lastTrainedDay: null,
        statusLabel: "Полностью готова",
        statusTone: "ready",
      };
    }

    const daysSince = Math.max(0, referenceDay - lastDay);
    let basePct = 100;
    if (daysSince === 0) basePct = 42;
    else if (daysSince === 1) basePct = 68;
    else if (daysSince === 2) basePct = 90;
    else basePct = 100;

    const adjusted = Math.min(
      100,
      Math.max(25, basePct - sorenessPenalty + (basePct < 100 ? sleepBonus : 0))
    );

    let statusLabel = "Восстановлена";
    let statusTone: MuscleRecoveryInfo["statusTone"] = "ready";
    if (adjusted < 60) {
      statusLabel = "Восстанавливается (нужен отдых)";
      statusTone = "fatigued";
    } else if (adjusted < 85) {
      statusLabel = "В процессе восстановления";
      statusTone = "recovering";
    }

    return {
      muscle,
      label: MUSCLE_LABELS[muscle],
      recoveryPercent: Math.round(adjusted),
      lastTrainedDay: lastDay,
      statusLabel,
      statusTone,
    };
  });
}

export interface PeriodStats {
  periodDays: 7 | 14 | 30;
  completedWorkouts: number;
  plannedActiveWorkouts: number;
  totalReps: number;
  pushupReps: number;
  dumbbellReps: number;
  absReps: number;
  plankSeconds: number;
  totalMinutes: number;
  muscleVolume: Record<Exclude<MuscleGroup, "recovery">, number>;
  dailyBars: {
    day: number;
    label: string;
    reps: number;
    completed: boolean;
    type: WorkoutDayPlan["type"];
  }[];
  journalEntries: {
    day: number;
    title: string;
    feeling?: DayLog["feeling"];
    notes: string;
  }[];
}

export function computeStats(
  state: FitnessAppState,
  periodDays: 7 | 14 | 30
): PeriodStats {
  const maxDay = Math.max(
    state.activeDay,
    ...Object.values(state.logs)
      .filter((l) => l.status === "completed")
      .map((l) => l.day),
    1
  );

  let startDay = 1;
  let endDay = 30;
  if (periodDays === 7) {
    endDay = Math.max(7, Math.min(30, maxDay + 2));
    startDay = Math.max(1, endDay - 6);
  } else if (periodDays === 14) {
    endDay = Math.max(14, Math.min(30, maxDay + 2));
    startDay = Math.max(1, endDay - 13);
  }

  let completedWorkouts = 0;
  let plannedActiveWorkouts = 0;
  let totalReps = 0;
  let pushupReps = 0;
  let dumbbellReps = 0;
  let absReps = 0;
  let plankSeconds = 0;
  let totalMinutes = 0;

  const muscleVolume: Record<Exclude<MuscleGroup, "recovery">, number> = {
    chest: 0,
    back: 0,
    shoulders: 0,
    arms: 0,
    abs: 0,
    legs: 0,
  };

  const dailyBars: PeriodStats["dailyBars"] = [];
  const journalEntries: PeriodStats["journalEntries"] = [];

  for (let d = startDay; d <= endDay; d++) {
    const plan = PROGRAM_30_DAYS[d - 1];
    if (!plan) continue;
    if (plan.type === "strength" || plan.type === "core_conditioning") {
      plannedActiveWorkouts++;
    }

    const log = state.logs[d];
    const isCompleted = log?.status === "completed";
    let dayReps = 0;

    if (log) {
      for (const ex of plan.exercises) {
        const exLog = log.exercises[ex.id];
        if (!exLog) continue;
        const doneSets = exLog.setsCompleted.filter(Boolean).length;
        if (doneSets === 0 && !exLog.completed) continue;
        const effectiveSets = doneSets > 0 ? doneSets : ex.sets;
        const vol = effectiveSets * (exLog.actualReps || ex.targetValue);

        if (ex.unit === "seconds") {
          if (ex.category === "plank") {
            plankSeconds += vol;
          }
        } else {
          totalReps += vol;
          dayReps += vol;
          if (ex.category === "pushups") pushupReps += vol;
          if (ex.category === "dumbbells") dumbbellReps += vol;
          if (ex.category === "abs") absReps += vol;
        }

        for (const m of ex.muscles) {
          if (m !== "recovery") {
            muscleVolume[m] += effectiveSets;
          }
        }
      }

      if (isCompleted) {
        completedWorkouts++;
        totalMinutes += log.durationSeconds
          ? Math.round(log.durationSeconds / 60)
          : plan.estimatedMinutes;
      }

      if (log.notes.trim() || log.feeling) {
        journalEntries.push({
          day: d,
          title: plan.title,
          feeling: log.feeling,
          notes: log.notes,
        });
      }
    }

    dailyBars.push({
      day: d,
      label: `Д${d}`,
      reps: dayReps,
      completed: Boolean(isCompleted),
      type: plan.type,
    });
  }

  return {
    periodDays,
    completedWorkouts,
    plannedActiveWorkouts,
    totalReps,
    pushupReps,
    dumbbellReps,
    absReps,
    plankSeconds,
    totalMinutes,
    muscleVolume,
    dailyBars,
    journalEntries: journalEntries.reverse(),
  };
}
