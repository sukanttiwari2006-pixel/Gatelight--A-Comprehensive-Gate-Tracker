import type {
  PriorityLevel,
  ProgressStats,
  StudySession,
  Subject,
  Topic,
  TrackerState,
} from '../types/tracker';

export interface ProgressWeights {
  lectures: number;
  pyqs: number;
  revision: number;
}

export const DEFAULT_WEIGHTS: ProgressWeights = {
  lectures: 40,
  pyqs: 35,
  revision: 25,
};

export function normalizeWeights(weights: ProgressWeights): ProgressWeights {
  const sum = Math.max(0, weights.lectures) + Math.max(0, weights.pyqs) + Math.max(0, weights.revision);
  if (sum <= 0) return DEFAULT_WEIGHTS;
  return {
    lectures: Math.max(0, weights.lectures) / sum,
    pyqs: Math.max(0, weights.pyqs) / sum,
    revision: Math.max(0, weights.revision) / sum,
  };
}

export function getTopicCompletion(
  topic: Topic,
  weights: ProgressWeights = DEFAULT_WEIGHTS
): number {
  const w = normalizeWeights(weights);
  const lecScore = topic.lecturesDone
    ? 1
    : topic.lecturesTotal > 0
      ? Math.min(1, topic.lecturesCount / topic.lecturesTotal)
      : 0;
  const pyqScore = topic.pyqsDone
    ? 1
    : topic.pyqsTotal > 0
      ? Math.min(1, topic.pyqsSolved / topic.pyqsTotal)
      : 0;
  const revScore = topic.revisionDone ? 1 : topic.revisionCount > 0 ? Math.min(1, topic.revisionCount / 3) : 0;

  const raw = (lecScore * w.lectures + pyqScore * w.pyqs + revScore * w.revision) * 100;
  return Math.min(100, Math.round(raw + 1e-9));
}

export function isTopicFullyComplete(topic: Topic): boolean {
  return topic.lecturesDone && topic.pyqsDone && topic.revisionDone;
}

export function computeStatsForTopics(
  topics: Topic[],
  weights: ProgressWeights = DEFAULT_WEIGHTS
): ProgressStats {
  const totalTopics = topics.length;
  if (totalTopics === 0) {
    return {
      totalTopics: 0,
      completedTopics: 0,
      lecturesDoneCount: 0,
      pyqsDoneCount: 0,
      revisionDoneCount: 0,
      lecturesPercent: 0,
      pyqsPercent: 0,
      revisionPercent: 0,
      overallPercent: 0,
      weightedPercent: 0,
      totalPyqsSolved: 0,
      totalPyqsTarget: 0,
      totalSubtopicsDone: 0,
      totalSubtopics: 0,
    };
  }

  let completedTopics = 0;
  let lecturesDoneCount = 0;
  let pyqsDoneCount = 0;
  let revisionDoneCount = 0;
  let sumCompletion = 0;
  let totalPyqsSolved = 0;
  let totalPyqsTarget = 0;
  let totalSubtopicsDone = 0;
  let totalSubtopics = 0;

  for (const topic of topics) {
    if (isTopicFullyComplete(topic)) completedTopics += 1;
    if (topic.lecturesDone) lecturesDoneCount += 1;
    if (topic.pyqsDone) pyqsDoneCount += 1;
    if (topic.revisionDone) revisionDoneCount += 1;
    sumCompletion += getTopicCompletion(topic, weights);
    totalPyqsSolved += Math.max(0, topic.pyqsSolved);
    totalPyqsTarget += Math.max(0, topic.pyqsTotal);
    for (const sub of topic.subtopics) {
      totalSubtopics += 1;
      if (sub.completed) totalSubtopicsDone += 1;
    }
  }

  const avg = Math.round(sumCompletion / totalTopics);
  return {
    totalTopics,
    completedTopics,
    lecturesDoneCount,
    pyqsDoneCount,
    revisionDoneCount,
    lecturesPercent: Math.round((lecturesDoneCount / totalTopics) * 100),
    pyqsPercent: Math.round((pyqsDoneCount / totalTopics) * 100),
    revisionPercent: Math.round((revisionDoneCount / totalTopics) * 100),
    overallPercent: avg,
    weightedPercent: avg,
    totalPyqsSolved,
    totalPyqsTarget,
    totalSubtopicsDone,
    totalSubtopics,
  };
}

export function getSubjectStats(
  subject: Subject,
  weights: ProgressWeights = DEFAULT_WEIGHTS
): ProgressStats {
  return computeStatsForTopics(subject.topics, weights);
}

export function getOverallStats(
  subjects: Subject[],
  weights: ProgressWeights = DEFAULT_WEIGHTS
): ProgressStats {
  const allTopics = subjects.flatMap((s) => s.topics);
  const base = computeStatsForTopics(allTopics, weights);

  let weightSum = 0;
  let weightedScore = 0;
  for (const subject of subjects) {
    if (subject.topics.length === 0) continue;
    const sStats = getSubjectStats(subject, weights);
    const w = Math.max(0.5, subject.weightage);
    weightSum += w;
    weightedScore += sStats.overallPercent * w;
  }

  return {
    ...base,
    weightedPercent: weightSum > 0 ? Math.round(weightedScore / weightSum) : 0,
  };
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(now: Date = new Date()): string {
  return formatDateKey(now);
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y || 2028, (m || 1) - 1, d || 1);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateKey(dt);
}

export function getDaysRemaining(targetDate: string, now: Date = new Date()): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return 0;
  const target = parseDateKey(targetDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.max(0, Math.round(diffMs / 86400000));
}

export function getDailyMinutes(sessions: StudySession[], dateKey: string): number {
  return sessions
    .filter((s) => s.date === dateKey)
    .reduce((acc, s) => acc + Math.max(0, s.durationMinutes), 0);
}

export function getTotalMinutes(sessions: StudySession[]): number {
  return sessions.reduce((acc, s) => acc + Math.max(0, s.durationMinutes), 0);
}

export function getStudyStreak(
  sessions: StudySession[],
  todayKey: string = getTodayDateKey()
): number {
  const activeDates = new Set<string>();
  const totals = new Map<string, number>();
  for (const s of sessions) {
    totals.set(s.date, (totals.get(s.date) ?? 0) + s.durationMinutes);
  }
  totals.forEach((mins, date) => {
    if (mins > 0) activeDates.add(date);
  });

  if (activeDates.size === 0) return 0;

  let cursor = activeDates.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  if (!activeDates.has(cursor)) return 0;

  let streak = 0;
  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function getLastNDaysSeries(
  sessions: StudySession[],
  days: number,
  todayKey: string = getTodayDateKey()
): Array<{ date: string; label: string; shortDay: string; minutes: number; sessionsCount: number }> {
  const map = new Map<string, { minutes: number; count: number }>();
  for (const s of sessions) {
    const prev = map.get(s.date) ?? { minutes: 0, count: 0 };
    map.set(s.date, { minutes: prev.minutes + s.durationMinutes, count: prev.count + 1 });
  }

  const weekdayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const monthDayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const out = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const key = shiftDateKey(todayKey, -i);
    const dt = parseDateKey(key);
    const entry = map.get(key) ?? { minutes: 0, count: 0 };
    out.push({
      date: key,
      label: monthDayFmt.format(dt),
      shortDay: weekdayFmt.format(dt),
      minutes: entry.minutes,
      sessionsCount: entry.count,
    });
  }
  return out;
}

export function getHeatmapGrid(
  sessions: StudySession[],
  weeks: number = 12,
  todayKey: string = getTodayDateKey()
): Array<{ date: string; minutes: number; level: 0 | 1 | 2 | 3 | 4 }> {
  const totalDays = weeks * 7;
  const map = new Map<string, number>();
  for (const s of sessions) {
    map.set(s.date, (map.get(s.date) ?? 0) + s.durationMinutes);
  }

  const out: Array<{ date: string; minutes: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const key = shiftDateKey(todayKey, -i);
    const minutes = map.get(key) ?? 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (minutes >= 180) level = 4;
    else if (minutes >= 120) level = 3;
    else if (minutes >= 60) level = 2;
    else if (minutes > 0) level = 1;
    out.push({ date: key, minutes, level });
  }
  return out;
}

export function getSubjectMinutesMap(sessions: StudySession[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) {
    map.set(s.subjectId, (map.get(s.subjectId) ?? 0) + Math.max(0, s.durationMinutes));
  }
  return map;
}

export interface PriorityQueueItem {
  subjectId: string;
  subjectCode: string;
  subjectTitle: string;
  subjectWeightage: number;
  topic: Topic;
  completion: number;
  score: number;
  reason: string;
}

const PRIORITY_FACTOR: Record<PriorityLevel, number> = {
  high: 1.45,
  medium: 1.0,
  low: 0.72,
};

export function getPriorityQueue(
  subjects: Subject[],
  weights: ProgressWeights = DEFAULT_WEIGHTS,
  limit: number = 6
): PriorityQueueItem[] {
  const items: PriorityQueueItem[] = [];

  for (const subject of subjects) {
    for (const topic of subject.topics) {
      const completion = getTopicCompletion(topic, weights);
      if (completion >= 100) continue;

      const remaining = (100 - completion) / 100;
      const score = Math.round(
        Math.max(1, subject.weightage) * PRIORITY_FACTOR[topic.priority] * remaining * 10
      ) / 10;

      let reason = 'Lectures pending';
      if (topic.lecturesDone && !topic.pyqsDone) reason = 'Solve PYQs next';
      else if (topic.lecturesDone && topic.pyqsDone && !topic.revisionDone)
        reason = 'Ready for revision';
      else if (topic.lecturesCount > 0 && !topic.lecturesDone) reason = 'In progress';

      items.push({
        subjectId: subject.id,
        subjectCode: subject.code,
        subjectTitle: subject.title,
        subjectWeightage: subject.weightage,
        topic,
        completion,
        score,
        reason,
      });
    }
  }

  return items.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatFriendlyDate(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const dt = parseDateKey(dateKey);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dt);
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  data?: TrackerState;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = raw as Partial<TrackerState>;
  if (!obj.exam || typeof obj.exam.examLabel !== 'string' || typeof obj.exam.targetDate !== 'string') {
    return { valid: false, error: 'Backup is missing exam target configuration.' };
  }
  if (!Array.isArray(obj.subjects) || !obj.subjects.every((s) => s && typeof s.title === 'string' && Array.isArray(s.topics))) {
    return { valid: false, error: 'Backup syllabus structure is invalid or corrupted.' };
  }
  if (!Array.isArray(obj.sessions)) {
    return { valid: false, error: 'Backup study sessions list is invalid.' };
  }
  if (!obj.pomodoro || typeof obj.pomodoro.focusMinutes !== 'number') {
    return { valid: false, error: 'Backup Pomodoro settings are invalid.' };
  }
  if (!obj.preferences || typeof obj.preferences.accent !== 'string') {
    return { valid: false, error: 'Backup preferences are invalid.' };
  }
  return { valid: true, data: obj as TrackerState };
}

export function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSyllabusCsv(state: TrackerState): string {
  const header = [
    'Subject Code',
    'Subject',
    'Marks Weightage',
    'Topic',
    'Priority',
    'Lectures Done',
    'Lectures Progress',
    'PYQs Done',
    'PYQs Solved',
    'PYQs Target',
    'Revision Done',
    'Revision Cycles',
    'Completion %',
    'Notes',
  ];
  const rows = [header.map(escapeCsvCell).join(',')];

  for (const subject of state.subjects) {
    for (const topic of subject.topics) {
      rows.push(
        [
          subject.code,
          subject.title,
          subject.weightage,
          topic.title,
          topic.priority,
          topic.lecturesDone ? 'Yes' : 'No',
          `${topic.lecturesCount}/${topic.lecturesTotal}`,
          topic.pyqsDone ? 'Yes' : 'No',
          topic.pyqsSolved,
          topic.pyqsTotal,
          topic.revisionDone ? 'Yes' : 'No',
          topic.revisionCount,
          getTopicCompletion(topic, state.preferences.progressWeights),
          topic.notes,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }
  return rows.join('\n');
}
