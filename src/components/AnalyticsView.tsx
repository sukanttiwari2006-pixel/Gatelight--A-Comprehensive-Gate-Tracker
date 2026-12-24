import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { ExamConfig, StudySession, Subject } from '../types/tracker';
import {
  formatDuration,
  formatFriendlyDate,
  getHeatmapGrid,
  getLastNDaysSeries,
  getOverallStats,
  getStudyStreak,
  getSubjectMinutesMap,
  getSubjectStats,
  getTodayDateKey,
  getTotalMinutes,
  type ProgressWeights,
} from '../utils/trackerLogic';

interface AnalyticsViewProps {
  exam: ExamConfig;
  subjects: Subject[];
  sessions: StudySession[];
  weights: ProgressWeights;
  onAddManualSession: (session: Omit<StudySession, 'id' | 'startedAt'>) => void;
  onDeleteSession: (sessionId: string) => void;
}

const SLICE_COLORS = [
  '#4E8DF5',
  '#28B47E',
  '#E2A336',
  '#8C7DF5',
  '#38BDF8',
  '#E4606D',
  '#94A3B8',
];

const HEATMAP_COLORS = [
  'var(--border-subtle)',
  'rgba(78, 141, 245, 0.25)',
  'rgba(78, 141, 245, 0.48)',
  'rgba(78, 141, 245, 0.72)',
  'var(--accent)',
];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  exam,
  subjects,
  sessions,
  weights,
  onAddManualSession,
  onDeleteSession,
}) => {
  const [rangeDays, setRangeDays] = useState<14 | 30>(14);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [hoveredHeat, setHoveredHeat] = useState<{ date: string; minutes: number } | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const [showLogForm, setShowLogForm] = useState(false);
  const [logDate, setLogDate] = useState(getTodayDateKey());
  const [logMinutes, setLogMinutes] = useState('45');
  const [logSubjectId, setLogSubjectId] = useState(subjects[0]?.id ?? '');
  const [logNote, setLogNote] = useState('');

  const todayKey = getTodayDateKey();
  const overall = getOverallStats(subjects, weights);
  const totalMins = getTotalMinutes(sessions);
  const streak = getStudyStreak(sessions, todayKey);
  const series = useMemo(() => getLastNDaysSeries(sessions, rangeDays, todayKey), [sessions, rangeDays, todayKey]);
  const rangeTotal = series.reduce((sum, d) => sum + d.minutes, 0);
  const dailyAvg = Math.round(rangeTotal / rangeDays);
  const peakMinutes = Math.max(...series.map((d) => d.minutes), 60);
  const maxBar = Math.ceil(Math.max(peakMinutes, exam.dailyGoalMinutes) / 30) * 30;
  const heatmap = useMemo(() => getHeatmapGrid(sessions, 12, todayKey), [sessions, todayKey]);

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  // Donut allocation slices
  const donutSlices = useMemo(() => {
    const map = getSubjectMinutesMap(sessions);
    const sorted = Array.from(map.entries())
      .map(([subjectId, mins]) => ({
        subjectId,
        code: subjectById.get(subjectId)?.code ?? 'OTH',
        title: subjectById.get(subjectId)?.title ?? 'Other',
        minutes: mins,
      }))
      .filter((x) => x.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes);

    const top = sorted.slice(0, 6);
    const rest = sorted.slice(6).reduce((acc, x) => acc + x.minutes, 0);
    if (rest > 0) {
      top.push({ subjectId: 'other', code: 'ETC', title: 'Other subjects', minutes: rest });
    }
    const grand = top.reduce((acc, x) => acc + x.minutes, 0) || 1;
    let cumulative = 0;
    return top.map((item, idx) => {
      const pct = (item.minutes / grand) * 100;
      const start = cumulative;
      cumulative += pct;
      return {
        ...item,
        pct: Math.round(pct),
        start,
        length: pct,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
      };
    });
  }, [sessions, subjectById]);

  const sortedSessions = useMemo(
    () =>
      [...sessions]
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.startedAt.localeCompare(a.startedAt)))
        .slice(0, 20),
    [sessions]
  );

  const activeDay = series.find((d) => d.date === hoveredDay) ?? series[series.length - 1];
  const activeDonut = donutSlices.find((s) => s.subjectId === hoveredSlice);

  const submitManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(600, Number(logMinutes) || 45));
    onAddManualSession({
      date: logDate,
      durationMinutes: mins,
      mode: 'manual',
      subjectId: logSubjectId || subjects[0]?.id || '',
      topicId: null,
      note: logNote.trim() || 'Self-study block',
    });
    setLogNote('');
    setShowLogForm(false);
  };

  return (
    <div className="animate-view-enter space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Study Analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {exam.examLabel} mastery trends, subject time distribution, and session consistency.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <div className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {([14, 30] as Array<14 | 30>).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium font-mono-num transition-colors ${
                  rangeDays === days
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowLogForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Log session
          </button>
        </div>
      </div>

      {/* Inline Manual Study Session Form */}
      {showLogForm && (
        <form
          onSubmit={submitManualLog}
          className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-5 space-y-4 animate-modal-enter"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Log offline study session
            </h2>
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              aria-label="Close manual session form"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <label className="sm:col-span-3 block">
              <span className="block text-[11px] text-[var(--text-muted)] mb-1">Date</span>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="sm:col-span-2 block">
              <span className="block text-[11px] text-[var(--text-muted)] mb-1">Minutes</span>
              <input
                type="number"
                min={5}
                max={600}
                value={logMinutes}
                onChange={(e) => setLogMinutes(e.target.value)}
                required
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs font-mono-num text-[var(--text-primary)]"
              />
            </label>
            <label className="sm:col-span-3 block">
              <span className="block text-[11px] text-[var(--text-muted)] mb-1">Subject</span>
              <select
                value={logSubjectId}
                onChange={(e) => setLogSubjectId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                {subjects.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.code} · {subj.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="sm:col-span-4 block">
              <span className="block text-[11px] text-[var(--text-muted)] mb-1">Note</span>
              <input
                type="text"
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
                placeholder="Solved PYQs from workbook"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
            >
              Save entry
            </button>
          </div>
        </form>
      )}

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Total studied', value: formatDuration(totalMins), sub: `${sessions.length} sessions` },
          { label: `${rangeDays}d daily avg`, value: formatDuration(dailyAvg), sub: `Goal ${formatDuration(exam.dailyGoalMinutes)}` },
          { label: 'Active streak', value: `${streak}d`, sub: 'Consecutive days' },
          { label: 'Weighted progress', value: `${overall.weightedPercent}%`, sub: `Unweighted ${overall.overallPercent}%` },
          { label: 'PYQs solved', value: `${overall.totalPyqsSolved}`, sub: `of ${overall.totalPyqsTarget} target` },
          { label: 'Lectures done', value: `${overall.lecturesDoneCount}/${overall.totalTopics}`, sub: `${overall.revisionDoneCount} revised` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="text-[11px] text-[var(--text-muted)]">{kpi.label}</div>
            <div className="font-mono-num text-xl font-semibold text-[var(--text-primary)] mt-1.5 leading-none">
              {kpi.value}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-1.5 font-mono-num">
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row: Trend Bars + Donut Allocation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section className="xl:col-span-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Daily study trend ({rangeDays} days)
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-num">
                Total in range: {formatDuration(rangeTotal)} · Daily goal {formatDuration(exam.dailyGoalMinutes)}
              </p>
            </div>
            {activeDay && (
              <div className="text-xs font-mono-num text-[var(--text-secondary)]">
                {activeDay.label}:{' '}
                <span className="text-[var(--text-primary)] font-semibold">
                  {formatDuration(activeDay.minutes)}
                </span>{' '}
                ({activeDay.sessionsCount})
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-stretch gap-3 h-56">
              {/* Quiet Y-axis scale ticks */}
              <div className="hidden sm:flex flex-col justify-between text-[10px] font-mono-num text-[var(--text-muted)] text-right w-11 shrink-0 py-0.5 whitespace-nowrap">
                <span>{formatDuration(maxBar)}</span>
                <span>{formatDuration(Math.round(maxBar / 2))}</span>
                <span>0m</span>
              </div>

              {/* Plot Area */}
              <div className="relative flex-1 flex items-end gap-1 sm:gap-1.5 border-b border-[var(--border-subtle)]">
                {/* Horizontal midline guide */}
                <div className="absolute left-0 right-0 bottom-1/2 border-t border-[var(--border-subtle)]/50 pointer-events-none" />
                {/* Goal Dashed Reference Line */}
                <div
                  className="absolute left-0 right-0 border-t border-dashed border-[var(--border-strong)] pointer-events-none"
                  style={{ bottom: `${Math.min(100, (exam.dailyGoalMinutes / maxBar) * 100)}%` }}
                >
                  <span className="absolute right-0 -top-4 text-[10px] font-mono-num text-[var(--text-muted)] bg-[var(--bg-surface)] px-1">
                    Goal {formatDuration(exam.dailyGoalMinutes)}
                  </span>
                </div>

                {series.map((d) => {
                  const heightPct = Math.max(d.minutes > 0 ? 4 : 1.5, (d.minutes / maxBar) * 100);
                  const isHovered = hoveredDay === d.date;
                  const isToday = d.date === todayKey;
                  return (
                    <div
                      key={d.date}
                      onMouseEnter={() => setHoveredDay(d.date)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className="flex-1 flex items-end justify-center h-full cursor-default"
                    >
                      <div
                        className="w-full rounded-t-sm transition-all duration-200"
                        style={{
                          maxWidth: rangeDays === 14 ? '30px' : '16px',
                          height: `${heightPct}%`,
                          backgroundColor: isHovered
                            ? 'var(--accent-hover)'
                            : isToday
                              ? 'var(--accent)'
                              : d.minutes >= exam.dailyGoalMinutes
                                ? 'var(--status-done)'
                                : d.minutes > 0
                                  ? 'rgba(78, 141, 245, 0.62)'
                                  : 'var(--border-subtle)',
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* X-axis day labels */}
            <div className="flex items-center gap-1 sm:gap-1.5 sm:pl-14">
              {series.map((d, idx) => {
                const isToday = d.date === todayKey;
                const showLabel = rangeDays === 14 ? idx % 2 === 0 || isToday : idx % 5 === 0 || isToday;
                return (
                  <span
                    key={d.date}
                    className="flex-1 text-center text-[10px] font-mono-num text-[var(--text-muted)] h-3 leading-none whitespace-nowrap"
                  >
                    {showLabel ? d.label.split(' ')[1] : ''}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* Time Allocation Donut */}
        <section className="xl:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Time by subject
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Hover any subject slice to inspect share.
            </p>
          </div>

          {donutSlices.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-12 text-center">
              Log study sessions to visualize subject balance.
            </p>
          ) : (
            <div className="flex flex-col items-center gap-5">
              <div className="relative w-44 h-44">
                <svg viewBox="0 0 42 42" className="w-full h-full -rotate-90">
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--border-subtle)" strokeWidth="5.2" />
                  {donutSlices.map((slice) => (
                    <circle
                      key={slice.subjectId}
                      cx="21"
                      cy="21"
                      r="15.915"
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={hoveredSlice === slice.subjectId ? 6.4 : 5.2}
                      strokeDasharray={`${Math.max(0.5, slice.length - 0.8)} ${100 - Math.max(0.5, slice.length - 0.8)}`}
                      strokeDashoffset={-slice.start}
                      className="transition-all duration-200 cursor-pointer"
                      onMouseEnter={() => setHoveredSlice(slice.subjectId)}
                      onMouseLeave={() => setHoveredSlice(null)}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span className="font-mono-num text-lg font-semibold text-[var(--text-primary)] leading-none">
                    {activeDonut ? formatDuration(activeDonut.minutes) : formatDuration(totalMins)}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] mt-1 truncate max-w-full">
                    {activeDonut ? `${activeDonut.code} · ${activeDonut.pct}%` : 'All subjects'}
                  </span>
                </div>
              </div>

              <div className="w-full space-y-1.5">
                {donutSlices.map((slice) => (
                  <div
                    key={slice.subjectId}
                    onMouseEnter={() => setHoveredSlice(slice.subjectId)}
                    onMouseLeave={() => setHoveredSlice(null)}
                    className={`flex items-center justify-between text-xs px-2 py-1 rounded-md transition-colors cursor-default ${
                      hoveredSlice === slice.subjectId ? 'bg-[var(--bg-elevated)]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="text-[var(--text-primary)] truncate">
                        {slice.code} · {slice.title}
                      </span>
                    </div>
                    <span className="font-mono-num text-[var(--text-secondary)] shrink-0 ml-2">
                      {formatDuration(slice.minutes)} ({slice.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Subject Mastery Matrix: Lectures vs PYQs vs Revision */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Subject mastery breakdown
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Compare lectures, PYQs, and revision completion across every section.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[2px] bg-[var(--accent)]" />
              Lectures
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[2px] bg-[var(--status-done)]" />
              PYQs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[2px] bg-[var(--status-warn)]" />
              Revision
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          {subjects.map((subj) => {
            const s = getSubjectStats(subj, weights);
            return (
              <div key={subj.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div className="truncate">
                    <span className="font-mono-num text-[var(--accent)] mr-2">{subj.code}</span>
                    <span className="text-[var(--text-primary)] font-medium">{subj.title}</span>
                  </div>
                  <span className="font-mono-num text-[var(--text-muted)] shrink-0">
                    ~{subj.weightage} marks · {s.overallPercent}%
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                      style={{ width: `${s.lecturesPercent}%` }}
                    />
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--status-done)] transition-all duration-300"
                      style={{ width: `${s.pyqsPercent}%` }}
                    />
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--status-warn)] transition-all duration-300"
                      style={{ width: `${s.revisionPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Consistency Heatmap */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              12-week study consistency
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-num">
              {hoveredHeat
                ? `${formatFriendlyDate(hoveredHeat.date)} · ${formatDuration(hoveredHeat.minutes)} studied`
                : 'Hover any cell to inspect daily minutes.'}
            </p>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
            <span>0m</span>
            {HEATMAP_COLORS.map((col, idx) => (
              <span key={idx} className="w-3 h-3 rounded-[2px] inline-block" style={{ backgroundColor: col }} />
            ))}
            <span>3h+</span>
          </div>
        </div>
        <div className="overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
            {heatmap.map((cell) => (
              <div
                key={cell.date}
                onMouseEnter={() => setHoveredHeat(cell)}
                onMouseLeave={() => setHoveredHeat(null)}
                className="w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] rounded-[3px] transition-transform hover:scale-125"
                style={{ backgroundColor: HEATMAP_COLORS[cell.level] }}
                title={`${cell.date}: ${formatDuration(cell.minutes)}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Recent Sessions History Table */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Recent study sessions
          </h2>
          <span className="text-xs font-mono-num text-[var(--text-muted)]">
            Showing {sortedSessions.length} of {sessions.length}
          </span>
        </div>

        {sortedSessions.length === 0 ? (
          <p className="p-8 text-center text-sm text-[var(--text-muted)]">
            No study sessions recorded yet. Start a Pomodoro block or click &ldquo;Log session&rdquo;.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2.5 px-5 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Subject</th>
                  <th className="py-2.5 px-4 font-medium">Note</th>
                  <th className="py-2.5 px-4 font-medium">Source</th>
                  <th className="py-2.5 px-4 font-medium text-right">Duration</th>
                  <th className="py-2.5 px-5 font-medium text-right w-14">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {sortedSessions.map((sess) => {
                  const subj = subjectById.get(sess.subjectId);
                  return (
                    <tr key={sess.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                      <td className="py-2.5 px-5 font-mono-num text-[var(--text-secondary)] whitespace-nowrap">
                        {formatFriendlyDate(sess.date)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-mono-num text-[var(--accent)] mr-1.5">
                          {subj?.code ?? 'GEN'}
                        </span>
                        <span className="text-[var(--text-primary)]">{subj?.title ?? 'General'}</span>
                      </td>
                      <td className="py-2.5 px-4 text-[var(--text-secondary)] max-w-[280px] truncate">
                        {sess.note || 'Study session'}
                      </td>
                      <td className="py-2.5 px-4 text-[var(--text-muted)] capitalize whitespace-nowrap">
                        {sess.mode === 'focus' ? 'Pomodoro' : 'Manual'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-[var(--text-primary)] font-medium whitespace-nowrap">
                        {formatDuration(sess.durationMinutes)}
                      </td>
                      <td className="py-2.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteSession(sess.id)}
                          aria-label={`Delete study session on ${sess.date}`}
                          className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--status-risk)] hover:bg-[var(--status-risk-soft)] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
