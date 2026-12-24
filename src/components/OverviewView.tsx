import React from 'react';
import {
  ArrowRight,
  Edit3,
  Pause,
  Pin,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  ExamConfig,
  PomodoroPhase,
  StudySession,
  Subject,
  WidgetVisibility,
} from '../types/tracker';
import {
  formatDuration,
  formatFriendlyDate,
  formatTimer,
  getDailyMinutes,
  getDaysRemaining,
  getHeatmapGrid,
  getLastNDaysSeries,
  getOverallStats,
  getPriorityQueue,
  getStudyStreak,
  getSubjectStats,
  getTodayDateKey,
  type ProgressWeights,
} from '../utils/trackerLogic';
import { ProgressRing } from './ProgressRing';

interface OverviewViewProps {
  exam: ExamConfig;
  subjects: Subject[];
  sessions: StudySession[];
  weights: ProgressWeights;
  widgets: WidgetVisibility;
  phase: PomodoroPhase;
  secondsLeft: number;
  isRunning: boolean;
  showFloatingWidget: boolean;
  onEditExam: () => void;
  onOpenSyllabus: () => void;
  onOpenFocus: () => void;
  onOpenAnalytics: () => void;
  onOpenSettings: () => void;
  onToggleRun: () => void;
  onToggleFloatingWidget: () => void;
  onStartFocusForTopic: (subjectId: string, topicId: string) => void;
}

const HEATMAP_COLORS = [
  'var(--border-subtle)',
  'rgba(78, 141, 245, 0.25)',
  'rgba(78, 141, 245, 0.48)',
  'rgba(78, 141, 245, 0.72)',
  'var(--accent)',
];

export const OverviewView: React.FC<OverviewViewProps> = ({
  exam,
  subjects,
  sessions,
  weights,
  widgets,
  phase,
  secondsLeft,
  isRunning,
  showFloatingWidget,
  onEditExam,
  onOpenSyllabus,
  onOpenFocus,
  onOpenAnalytics,
  onOpenSettings,
  onToggleRun,
  onToggleFloatingWidget,
  onStartFocusForTopic,
}) => {
  const todayKey = getTodayDateKey();
  const stats = getOverallStats(subjects, weights);
  const daysLeft = getDaysRemaining(exam.targetDate);
  const todayMins = getDailyMinutes(sessions, todayKey);
  const dailyPct = Math.min(100, Math.round((todayMins / Math.max(1, exam.dailyGoalMinutes)) * 100));
  const streak = getStudyStreak(sessions, todayKey);
  const queue = getPriorityQueue(subjects, weights, 5);
  const series7 = getLastNDaysSeries(sessions, 10, todayKey);
  const peakMinutes = Math.max(...series7.map((d) => d.minutes), 60);
  const maxBar = Math.max(peakMinutes * 1.2, Math.min(exam.dailyGoalMinutes * 1.05, peakMinutes * 1.65));
  const showGoalLine = exam.dailyGoalMinutes <= maxBar;
  const heatmap = getHeatmapGrid(sessions, 12, todayKey);
  const recent = [...sessions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.startedAt.localeCompare(b.startedAt)))
    .slice(0, 5);

  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="animate-view-enter space-y-6 pb-20">
      {/* Editable Exam Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {exam.examLabel}
            </h1>
            <button
              type="button"
              onClick={onEditExam}
              aria-label="Edit target exam year and date"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3 h-3" />
              Edit target
            </button>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            {exam.branchName} · Target {formatFriendlyDate(exam.targetDate)} · {exam.tagline}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onToggleFloatingWidget}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              showFloatingWidget
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
            {showFloatingWidget ? 'Hide widget' : 'Floating widget'}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Customize dashboard widgets"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Widgets
          </button>
          <button
            type="button"
            onClick={onOpenFocus}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Start focus
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {widgets.countdown && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
            <span className="text-xs text-[var(--text-muted)]">Exam countdown</span>
            <div>
              <div className="font-mono-num text-3xl font-semibold text-[var(--text-primary)] leading-none">
                {daysLeft}
                <span className="text-sm font-normal text-[var(--text-muted)] ml-1.5">days</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-2 font-mono-num">
                Target score {exam.targetScore}/100
              </p>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <span className="text-xs text-[var(--text-muted)] block">Weighted syllabus</span>
            <div className="font-mono-num text-3xl font-semibold text-[var(--text-primary)] leading-none">
              {stats.weightedPercent}%
            </div>
            <p className="text-xs text-[var(--text-secondary)] font-mono-num">
              {stats.completedTopics}/{stats.totalTopics} topics complete
            </p>
          </div>
          <ProgressRing percent={stats.weightedPercent} size={64} strokeWidth={6} />
        </div>

        {widgets.dailyGoal && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-3">
            <div className="space-y-1.5">
              <span className="text-xs text-[var(--text-muted)] block">Today&apos;s focus</span>
              <div className="font-mono-num text-3xl font-semibold text-[var(--text-primary)] leading-none">
                {formatDuration(todayMins)}
              </div>
              <p className="text-xs text-[var(--text-secondary)] font-mono-num">
                {dailyPct}% of {formatDuration(exam.dailyGoalMinutes)} goal
              </p>
            </div>
            <ProgressRing
              percent={dailyPct}
              size={64}
              strokeWidth={6}
              color={dailyPct >= 100 ? 'var(--status-done)' : 'var(--accent)'}
            />
          </div>
        )}

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
          <span className="text-xs text-[var(--text-muted)]">Study streak</span>
          <div>
            <div className="font-mono-num text-3xl font-semibold text-[var(--text-primary)] leading-none">
              {streak}
              <span className="text-sm font-normal text-[var(--text-muted)] ml-1.5">
                {streak === 1 ? 'day' : 'days'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-2 font-mono-num">
              {stats.totalPyqsSolved} PYQs solved overall
            </p>
          </div>
        </div>
      </div>

      {/* Main Bento Widgets Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Priority Queue Widget */}
        {widgets.priorityQueue && (
          <section className="xl:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    High-weightage next up
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Ranked by GATE marks weightage, priority, and remaining work.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenSyllabus}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
                >
                  Open syllabus
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-[var(--border-subtle)]">
                {queue.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                    Every topic in your syllabus is 100% completed. Great work!
                  </p>
                ) : (
                  queue.map((item) => (
                    <div
                      key={item.topic.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {item.topic.title}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-num">
                          <span>{item.subjectCode}</span>
                          <span aria-hidden="true"> · </span>
                          <span>~{item.subjectWeightage} marks</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.reason}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                          {item.completion}%
                        </span>
                        <button
                          type="button"
                          onClick={() => onStartFocusForTopic(item.subjectId, item.topic.id)}
                          className="px-2.5 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
                        >
                          Focus
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        {/* Quick Pomodoro + Weekly Bars Stack */}
        <div className={`${widgets.priorityQueue ? 'xl:col-span-5' : 'xl:col-span-12'} flex flex-col gap-5`}>
          {widgets.quickTimer && (
            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[var(--text-muted)]">
                  {phase === 'focus'
                    ? 'Focus block ready'
                    : phase === 'shortBreak'
                      ? 'Short break'
                      : 'Long break'}
                </div>
                <div className="font-mono-num text-3xl font-semibold text-[var(--text-primary)] mt-1 leading-none">
                  {formatTimer(secondsLeft)}
                </div>
                <button
                  type="button"
                  onClick={onOpenFocus}
                  className="text-xs text-[var(--accent)] hover:underline mt-2 inline-block"
                >
                  Open full Pomodoro studio
                </button>
              </div>
              <button
                type="button"
                onClick={onToggleRun}
                aria-label={isRunning ? 'Pause quick timer' : 'Start quick timer'}
                className="h-12 w-12 rounded-xl bg-[var(--accent)] text-white inline-flex items-center justify-center hover:bg-[var(--accent-hover)] transition-colors shrink-0"
              >
                {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
            </section>
          )}

          {widgets.weeklyBars && (
            <section className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Last 10 days study time
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-num">
                    Goal line: {formatDuration(exam.dailyGoalMinutes)}/day
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
                >
                  Analytics
                </button>
              </div>

              <div className="flex flex-col h-36 justify-end gap-1.5">
                <div className="relative flex-1 flex items-end justify-between gap-1.5">
                  {showGoalLine && (
                    <div
                      className="absolute left-0 right-0 border-t border-dashed border-[var(--border-strong)] pointer-events-none"
                      style={{ bottom: `${(exam.dailyGoalMinutes / maxBar) * 100}%` }}
                    >
                      <span className="absolute right-0 -top-4 text-[10px] font-mono-num text-[var(--text-muted)] bg-[var(--bg-surface)] px-1">
                        {formatDuration(exam.dailyGoalMinutes)}
                      </span>
                    </div>
                  )}
                  {series7.map((d) => {
                    const hPct = Math.max(d.minutes > 0 ? 7 : 2, (d.minutes / maxBar) * 100);
                    const isToday = d.date === todayKey;
                    return (
                      <div
                        key={d.date}
                        title={`${d.label}: ${formatDuration(d.minutes)}`}
                        className="flex-1 flex items-end justify-center h-full"
                      >
                        <div
                          className="w-full max-w-[24px] rounded-t-md transition-all duration-300"
                          style={{
                            height: `${hPct}%`,
                            backgroundColor: isToday
                              ? 'var(--accent)'
                              : d.minutes >= exam.dailyGoalMinutes
                                ? 'var(--status-done)'
                                : d.minutes > 0
                                  ? 'rgba(78, 141, 245, 0.58)'
                                  : 'var(--border-subtle)',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  {series7.map((d) => (
                    <span
                      key={d.date}
                      className="flex-1 text-center text-[10px] font-mono-num text-[var(--text-muted)] leading-none"
                    >
                      {d.shortDay.slice(0, 2)}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom Configurable Widgets Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {widgets.subjectSummary && (
          <section className="xl:col-span-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Subject completion snapshot
              </h2>
              <button
                type="button"
                onClick={onOpenSyllabus}
                className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                Manage
              </button>
            </div>
            <div className="space-y-3">
              {subjects.slice(0, 6).map((subj) => {
                const s = getSubjectStats(subj, weights);
                return (
                  <div key={subj.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[var(--text-primary)] truncate">
                        <span className="font-mono-num text-[var(--text-muted)] mr-2">{subj.code}</span>
                        {subj.title}
                      </span>
                      <span className="font-mono-num text-[var(--text-secondary)] shrink-0">
                        {s.overallPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${s.overallPercent}%`,
                          backgroundColor:
                            s.overallPercent === 100 ? 'var(--status-done)' : 'var(--accent)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className={`${widgets.subjectSummary ? 'xl:col-span-6' : 'xl:col-span-12'} flex flex-col gap-5`}>
          {widgets.streakHeatmap && (
            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  12-week consistency
                </h2>
                <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>Less</span>
                  {HEATMAP_COLORS.map((col, idx) => (
                    <span
                      key={idx}
                      className="w-2.5 h-2.5 rounded-[2px] inline-block"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                  <span>More</span>
                </div>
              </div>
              <div className="overflow-x-auto pb-1">
                <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
                  {heatmap.map((cell) => (
                    <div
                      key={cell.date}
                      title={`${cell.date}: ${formatDuration(cell.minutes)}`}
                      className="w-[14px] h-[14px] sm:w-[16px] sm:h-[16px] rounded-[3px] transition-transform hover:scale-125"
                      style={{ backgroundColor: HEATMAP_COLORS[cell.level] }}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {widgets.recentSessions && (
            <section className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Recent study sessions
                </h2>
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {recent.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-4">
                    Complete a Pomodoro session to log your first study entry.
                  </p>
                ) : (
                  recent.map((sess) => {
                    const subj = subjectById.get(sess.subjectId);
                    return (
                      <div key={sess.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                        <div className="min-w-0">
                          <span className="text-[var(--text-primary)] font-medium">
                            {subj ? subj.code : 'Study'}
                          </span>
                          <span className="text-[var(--text-muted)] mx-1.5">·</span>
                          <span className="text-[var(--text-secondary)] truncate">
                            {sess.note || 'Focus session'}
                          </span>
                        </div>
                        <span className="font-mono-num text-[var(--text-secondary)] shrink-0">
                          {formatDuration(sess.durationMinutes)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
