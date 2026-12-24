import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WEIGHTS,
  buildSyllabusCsv,
  formatDuration,
  formatTimer,
  getDailyMinutes,
  getDaysRemaining,
  getHeatmapGrid,
  getLastNDaysSeries,
  getOverallStats,
  getPriorityQueue,
  getStudyStreak,
  getSubjectStats,
  getTopicCompletion,
  validateBackupPayload,
} from './trackerLogic';
import { createInitialState } from '../data/syllabusPresets';
import type { StudySession, Subject, Topic } from '../types/tracker';

function makeTopic(overrides: Partial<Topic> = {}): Topic {
  return {
    id: 't1',
    title: 'Sample Topic',
    subtopics: [
      { id: 's1', title: 'Sub A', completed: true },
      { id: 's2', title: 'Sub B', completed: false },
    ],
    lecturesDone: false,
    lecturesCount: 1,
    lecturesTotal: 2,
    pyqsDone: false,
    pyqsSolved: 10,
    pyqsTotal: 20,
    revisionDone: false,
    revisionCount: 0,
    targetHours: 4,
    priority: 'high',
    confidence: 3,
    notes: '',
    lastStudiedAt: null,
    ...overrides,
  };
}

test('getTopicCompletion calculates weighted partial and full progress', () => {
  const full = makeTopic({ lecturesDone: true, pyqsDone: true, revisionDone: true });
  assert.equal(getTopicCompletion(full, DEFAULT_WEIGHTS), 100);

  const partial = makeTopic({
    lecturesDone: true, // 40%
    pyqsDone: false,
    pyqsSolved: 10,
    pyqsTotal: 20, // 0.5 * 35% = 17.5%
    revisionDone: false,
    revisionCount: 0, // 0%
  });
  assert.equal(getTopicCompletion(partial, DEFAULT_WEIGHTS), 58);

  const customWeights = { lectures: 50, pyqs: 50, revision: 0 };
  const half = makeTopic({ lecturesDone: true, pyqsDone: false, pyqsSolved: 0, pyqsTotal: 10 });
  assert.equal(getTopicCompletion(half, customWeights), 50);
});

test('getOverallStats computes subject-weighted completion properly', () => {
  const subjects: Subject[] = [
    {
      id: 'sub1',
      code: 'A',
      title: 'Heavy',
      weightage: 80,
      targetDate: null,
      topics: [makeTopic({ id: 't1', lecturesDone: true, pyqsDone: true, revisionDone: true })],
    },
    {
      id: 'sub2',
      code: 'B',
      title: 'Light',
      weightage: 20,
      targetDate: null,
      topics: [
        makeTopic({
          id: 't2',
          lecturesDone: false,
          lecturesCount: 0,
          pyqsDone: false,
          pyqsSolved: 0,
          revisionDone: false,
          revisionCount: 0,
        }),
      ],
    },
  ];
  const stats = getOverallStats(subjects, DEFAULT_WEIGHTS);
  assert.equal(stats.overallPercent, 50);
  assert.equal(stats.weightedPercent, 80);
  assert.equal(stats.completedTopics, 1);
  assert.equal(stats.totalTopics, 2);
  assert.equal(getSubjectStats(subjects[0], DEFAULT_WEIGHTS).overallPercent, 100);
});

test('getDaysRemaining handles future, today, past, and invalid dates', () => {
  const baseNow = new Date(2026, 11, 23); // Dec 23, 2026
  assert.equal(getDaysRemaining('2026-12-23', baseNow), 0);
  assert.equal(getDaysRemaining('2026-12-30', baseNow), 7);
  assert.equal(getDaysRemaining('2026-01-01', baseNow), 0);
  assert.equal(getDaysRemaining('not-a-date', baseNow), 0);
});

test('getStudyStreak counts consecutive days accurately including morning grace', () => {
  const mk = (date: string, mins: number): StudySession => ({
    id: date,
    date,
    startedAt: `${date}T10:00:00.000Z`,
    durationMinutes: mins,
    mode: 'focus',
    subjectId: 'cs-ga',
    topicId: null,
    note: '',
  });
  const sessions = [mk('2026-12-23', 45), mk('2026-12-22', 60), mk('2026-12-21', 30), mk('2026-12-19', 25)];
  assert.equal(getStudyStreak(sessions, '2026-12-23'), 3);
  assert.equal(getStudyStreak(sessions.slice(1), '2026-12-23'), 2);
  assert.equal(getDailyMinutes(sessions, '2026-12-22'), 60);
  assert.equal(getStudyStreak([], '2026-12-23'), 0);
});

test('getLastNDaysSeries and getHeatmapGrid produce exact lengths and levels', () => {
  const series = getLastNDaysSeries([], 14, '2026-12-23');
  assert.equal(series.length, 14);
  assert.equal(series[13].date, '2026-12-23');

  const grid = getHeatmapGrid(
    [
      {
        id: 'x',
        date: '2026-12-23',
        startedAt: '2026-12-23T08:00:00.000Z',
        durationMinutes: 190,
        mode: 'focus',
        subjectId: 'cs-os',
        topicId: null,
        note: '',
      },
    ],
    12,
    '2026-12-23'
  );
  assert.equal(grid.length, 84);
  assert.equal(grid[grid.length - 1].level, 4);
  assert.equal(grid[0].level, 0);
});

test('getPriorityQueue favors high-weightage incomplete topics', () => {
  const state = createInitialState();
  const queue = getPriorityQueue(state.subjects, state.preferences.progressWeights, 5);
  assert.equal(queue.length, 5);
  assert.ok(queue[0].score >= queue[1].score);
  assert.ok(queue.every((q) => q.completion < 100));
});

test('formatTimer and formatDuration format cleanly', () => {
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(1500), '25:00');
  assert.equal(formatTimer(3665), '01:01:05');
  assert.equal(formatDuration(0), '0m');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(120), '2h');
  assert.equal(formatDuration(135), '2h 15m');
});

test('validateBackupPayload accepts valid state and rejects malformed payloads', () => {
  const valid = createInitialState();
  assert.equal(validateBackupPayload(valid).valid, true);
  assert.equal(validateBackupPayload(null).valid, false);
  assert.equal(validateBackupPayload({ exam: { examLabel: 'X' } }).valid, false);
});

test('buildSyllabusCsv escapes commas and quotes properly', () => {
  const state = createInitialState();
  state.subjects[0].topics[0].notes = 'Line with, comma and "quote"';
  const csv = buildSyllabusCsv(state);
  assert.ok(csv.includes('"Line with, comma and ""quote"""'));
  assert.ok(csv.startsWith('Subject Code,Subject,Marks Weightage'));
});
