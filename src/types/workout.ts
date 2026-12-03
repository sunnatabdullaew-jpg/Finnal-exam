export type MuscleGroup =
  | "chest"
  | "back"
  | "shoulders"
  | "arms"
  | "abs"
  | "legs"
  | "recovery";

export type DayType =
  | "strength"
  | "core_conditioning"
  | "active_recovery"
  | "rest";

export type ExerciseCategory =
  | "dumbbells"
  | "pushups"
  | "abs"
  | "plank"
  | "legs"
  | "mobility";

export type ExerciseUnit = "reps" | "seconds";

export type FeelingRating = "easy" | "good" | "hard" | "exhausted";

export interface WarmupCooldownItem {
  id: string;
  name: string;
  duration: string;
  note?: string;
}

export interface ExercisePlan {
  id: string;
  name: string;
  category: ExerciseCategory;
  muscles: MuscleGroup[];
  sets: number;
  targetValue: number;
  unit: ExerciseUnit;
  restSeconds: number;
  rir: string;
  technique: string;
  progressionTag?: string;
}

export interface WorkoutDayPlan {
  day: number;
  week: number;
  title: string;
  subtitle: string;
  type: DayType;
  focusMuscles: MuscleGroup[];
  estimatedMinutes: number;
  intensity: "low" | "moderate" | "high";
  intensityLabel: string;
  recoveryNote: string;
  warmup: WarmupCooldownItem[];
  exercises: ExercisePlan[];
  cooldown: WarmupCooldownItem[];
  isWeeklyCheckin?: boolean;
  isPreCompletedDay1?: boolean;
}

export interface ExerciseLog {
  completed: boolean;
  setsCompleted: boolean[];
  actualReps: number;
  weightKg?: number;
}

export interface DayLog {
  day: number;
  status: "completed" | "in_progress" | "not_started";
  completedAt?: string;
  durationSeconds?: number;
  feeling?: FeelingRating;
  notes: string;
  warmupDone: boolean;
  cooldownDone: boolean;
  exercises: Record<string, ExerciseLog>;
}

export interface RecoveryCheckIn {
  sleepHours: number;
  energy: number; // 1..5
  soreness: number; // 1..5 (1 = свежие мышцы, 5 = сильная крепатура)
  hydrationLiters: number;
  updatedAt: string;
}

export interface WeeklyReview {
  week: number;
  rating: "great" | "steady" | "tired";
  deloadEnabled: boolean;
  progressionBonus: number; // 0, 1, 2
  note: string;
  reviewedAt: string;
}

export interface FitnessAppState {
  activeDay: number;
  logs: Record<number, DayLog>;
  recovery: RecoveryCheckIn;
  weeklyReviews: Record<number, WeeklyReview>;
  deloadWeeks: Record<number, boolean>;
}

export type AppTab = "today" | "calendar" | "stats" | "recovery";
