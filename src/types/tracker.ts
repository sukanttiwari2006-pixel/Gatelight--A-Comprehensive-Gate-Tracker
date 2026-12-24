export type AccentTheme = 'arctic' | 'emerald' | 'amber' | 'violet';
export type ColorMode = 'dark' | 'light';
export type DensityMode = 'comfortable' | 'compact';
export type BranchCode = 'CS' | 'DA' | 'EC' | 'EE' | 'ME';
export type NavTab = 'overview' | 'syllabus' | 'focus' | 'analytics' | 'settings';
export type PriorityLevel = 'high' | 'medium' | 'low';
export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';

export interface Subtopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface Topic {
  id: string;
  title: string;
  subtopics: Subtopic[];
  lecturesDone: boolean;
  lecturesCount: number;
  lecturesTotal: number;
  pyqsDone: boolean;
  pyqsSolved: number;
  pyqsTotal: number;
  revisionDone: boolean;
  revisionCount: number; // 0..3+ spaced revision cycles
  targetHours: number;
  priority: PriorityLevel;
  confidence: number; // 1..5
  notes: string;
  lastStudiedAt: string | null; // ISO date string
}

export interface Subject {
  id: string;
  code: string;
  title: string;
  weightage: number; // Approximate GATE marks weightage
  targetDate: string | null;
  topics: Topic[];
}

export interface ExamConfig {
  examLabel: string; // e.g., "GATE 2028" (fully editable to 2029, 2027, etc.)
  examYear: number;
  branchCode: BranchCode;
  branchName: string;
  targetDate: string; // YYYY-MM-DD
  dailyGoalMinutes: number;
  targetScore: number; // out of 100
  tagline: string;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO timestamp
  durationMinutes: number;
  mode: 'focus' | 'manual';
  subjectId: string;
  topicId: string | null;
  note: string;
}

export interface PomodoroConfig {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface WidgetVisibility {
  countdown: boolean;
  dailyGoal: boolean;
  quickTimer: boolean;
  priorityQueue: boolean;
  subjectSummary: boolean;
  weeklyBars: boolean;
  streakHeatmap: boolean;
  recentSessions: boolean;
}

export interface Preferences {
  colorMode: ColorMode;
  accent: AccentTheme;
  density: DensityMode;
  progressWeights: {
    lectures: number; // default 40
    pyqs: number; // default 35
    revision: number; // default 25
  };
  revisionCyclesTarget: number; // default 3
  showFloatingWidget: boolean;
  widgets: WidgetVisibility;
}

export interface TrackerState {
  version: number;
  exam: ExamConfig;
  subjects: Subject[];
  sessions: StudySession[];
  pomodoro: PomodoroConfig;
  preferences: Preferences;
  updatedAt: string;
}

export interface ProgressStats {
  totalTopics: number;
  completedTopics: number;
  lecturesDoneCount: number;
  pyqsDoneCount: number;
  revisionDoneCount: number;
  lecturesPercent: number;
  pyqsPercent: number;
  revisionPercent: number;
  overallPercent: number;
  weightedPercent: number;
  totalPyqsSolved: number;
  totalPyqsTarget: number;
  totalSubtopicsDone: number;
  totalSubtopics: number;
}
