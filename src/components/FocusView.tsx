import React from 'react';
import {
  Bell,
  CheckCircle2,
  Pause,
  PictureInPicture2,
  Pin,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PomodoroConfig, PomodoroPhase, Subject } from '../types/tracker';
import { formatDuration, formatTimer } from '../utils/trackerLogic';

interface FocusViewProps {
  phase: PomodoroPhase;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  completedCycles: number;
  pomodoro: PomodoroConfig;
  subjects: Subject[];
  selectedSubjectId: string;
  selectedTopicId: string;
  sessionNote: string;
  todayMinutes: number;
  dailyGoalMinutes: number;
  showFloatingWidget: boolean;
  pipStatusMessage: string;
  onSelectPhase: (phase: PomodoroPhase) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSkipPhase: () => void;
  onLogCompleteNow: () => void;
  onApplyPreset: (focus: number, shortBreak: number, longBreak: number) => void;
  onUpdatePomodoro: (patch: Partial<PomodoroConfig>) => void;
  onSelectSubject: (subjectId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onChangeNote: (note: string) => void;
  onToggleFloatingWidget: () => void;
  onPopOutWindow: () => void;
}

export const FocusView: React.FC<FocusViewProps> = ({
  phase,
  secondsLeft,
  totalSeconds,
  isRunning,
  completedCycles,
  pomodoro,
  subjects,
  selectedSubjectId,
  selectedTopicId,
  sessionNote,
  todayMinutes,
  dailyGoalMinutes,
  showFloatingWidget,
  pipStatusMessage,
  onSelectPhase,
  onToggleRun,
  onReset,
  onSkipPhase,
  onLogCompleteNow,
  onApplyPreset,
  onUpdatePomodoro,
  onSelectSubject,
  onSelectTopic,
  onChangeNote,
  onToggleFloatingWidget,
  onPopOutWindow,
}) => {
  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];
  const progress =
    totalSeconds > 0 ? Math.max(0, Math.min(1, (totalSeconds - secondsLeft) / totalSeconds)) : 0;

  const ringSize = 276;
  const stroke = 9;
  const radius = (ringSize - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const phaseColor = phase === 'focus' ? 'var(--accent)' : 'var(--status-done)';
  const phaseSubtitle =
    phase === 'focus'
      ? 'Deep focus block'
      : phase === 'shortBreak'
        ? 'Short recovery break'
        : 'Long reset break';

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      onUpdatePomodoro({ notificationsEnabled: false });
      return;
    }
    if (!pomodoro.notificationsEnabled) {
      try {
        const perm = await Notification.requestPermission();
        onUpdatePomodoro({ notificationsEnabled: perm === 'granted' });
      } catch {
        onUpdatePomodoro({ notificationsEnabled: false });
      }
    } else {
      onUpdatePomodoro({ notificationsEnabled: false });
    }
  };

  return (
    <div className="animate-view-enter space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Focus Timer
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Pomodoro study blocks automatically log into your syllabus analytics and streak history.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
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
            {showFloatingWidget ? 'Hide widget' : 'Mini widget'}
          </button>
          <button
            type="button"
            onClick={onPopOutWindow}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap"
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
            Pop-out window
          </button>
        </div>
      </div>

      {pipStatusMessage && (
        <p className="text-xs text-[var(--text-secondary)] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
          {pipStatusMessage}
        </p>
      )}

      {/* Main Split Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Timer Stage */}
        <section className="xl:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 flex flex-col items-center justify-between gap-7">
          {/* Phase Segmented Control */}
          <div
            className="inline-flex items-center p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)]"
            role="tablist"
            aria-label="Timer mode"
          >
            {(
              [
                ['focus', 'Focus'],
                ['shortBreak', 'Short break'],
                ['longBreak', 'Long break'],
              ] as Array<[PomodoroPhase, string]>
            ).map(([p, label]) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={phase === p}
                onClick={() => onSelectPhase(p)}
                className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  phase === p
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Precision Countdown Dial */}
          <div className="relative flex items-center justify-center my-2">
            <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} className="-rotate-90">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth={stroke}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={phaseColor}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{
                  transition: isRunning
                    ? 'stroke-dashoffset 1000ms linear'
                    : 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-xs text-[var(--text-muted)] mb-2">{phaseSubtitle}</span>
              <span
                data-testid="pomodoro-clock"
                className="font-mono-num text-[52px] font-semibold tracking-tight text-[var(--text-primary)] leading-none"
              >
                {formatTimer(secondsLeft)}
              </span>
              <span className="text-xs text-[var(--text-secondary)] mt-3 max-w-[190px] truncate">
                {activeSubject ? `${activeSubject.code} · ${activeSubject.title}` : 'Select subject'}
              </span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex flex-col items-center gap-4 w-full">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset timer"
                className="h-11 w-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center justify-center transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleRun}
                className="h-12 px-8 rounded-lg bg-[var(--accent)] text-white text-sm font-semibold hover:bg-[var(--accent-hover)] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start session
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onSkipPhase}
                aria-label="Skip to next phase"
                className="h-11 w-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center justify-center transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {phase === 'focus' && (
              <button
                type="button"
                onClick={onLogCompleteNow}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--status-done)] hover:bg-[var(--status-done-soft)] transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Finish & log this focus block
              </button>
            )}
          </div>

          {/* Quiet Session Footer Meta */}
          <div className="w-full pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] flex-wrap gap-2 font-mono-num">
            <span>Cycles completed: {completedCycles}</span>
            <span>
              Today: {formatDuration(todayMinutes)} / {formatDuration(dailyGoalMinutes)}
            </span>
          </div>
        </section>

        {/* Right: Session Linking & Timer Config */}
        <section className="xl:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Link study block
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Assign time to a subject and topic for accurate analytics.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Subject
                </span>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => onSelectSubject(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  {subjects.map((subj) => (
                    <option key={subj.id} value={subj.id}>
                      {subj.code} · {subj.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Topic (optional)
                </span>
                <select
                  value={selectedTopicId}
                  onChange={(e) => onSelectTopic(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value="">General subject study</option>
                  {(activeSubject?.topics ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Session goal note
                </span>
                <input
                  type="text"
                  value={sessionNote}
                  onChange={(e) => onChangeNote(e.target.value)}
                  placeholder="e.g. Solve 15 pipelining PYQs"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </label>
            </div>

            {/* Duration Presets */}
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <span className="block text-xs font-semibold text-[var(--text-primary)]">
                Interval presets
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { f: 25, s: 5, l: 15, label: '25 / 5', sub: 'Classic' },
                  { f: 50, s: 10, l: 20, label: '50 / 10', sub: 'Deep' },
                  { f: 90, s: 20, l: 30, label: '90 / 20', sub: 'Marathon' },
                ].map((preset) => {
                  const active =
                    pomodoro.focusMinutes === preset.f && pomodoro.shortBreakMinutes === preset.s;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onApplyPreset(preset.f, preset.s, preset.l)}
                      className={`py-2.5 px-2 rounded-lg border text-center transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                          : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="font-mono-num text-xs font-semibold">{preset.label}</div>
                      <div className="text-[11px] opacity-80 mt-0.5">{preset.sub}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <label className="block">
                  <span className="block text-[11px] text-[var(--text-muted)] mb-1">Focus (m)</span>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={pomodoro.focusMinutes}
                    onChange={(e) =>
                      onUpdatePomodoro({
                        focusMinutes: Math.max(1, Math.min(180, Number(e.target.value) || 25)),
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs font-mono-num text-[var(--text-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] text-[var(--text-muted)] mb-1">Short (m)</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={pomodoro.shortBreakMinutes}
                    onChange={(e) =>
                      onUpdatePomodoro({
                        shortBreakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs font-mono-num text-[var(--text-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] text-[var(--text-muted)] mb-1">Long (m)</span>
                  <input
                    type="number"
                    min={5}
                    max={90}
                    value={pomodoro.longBreakMinutes}
                    onChange={(e) =>
                      onUpdatePomodoro({
                        longBreakMinutes: Math.max(5, Math.min(90, Number(e.target.value) || 15)),
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs font-mono-num text-[var(--text-primary)]"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Alerts & Auto-start Toggles */}
          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdatePomodoro({ soundEnabled: !pomodoro.soundEnabled })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                  pomodoro.soundEnabled
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {pomodoro.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                Chime
              </button>
              <button
                type="button"
                onClick={requestNotifications}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                  pomodoro.notificationsEnabled
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                Alerts
              </button>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={pomodoro.autoStartBreaks}
                onChange={(e) => onUpdatePomodoro({ autoStartBreaks: e.target.checked })}
                className="accent-[var(--accent)]"
              />
              Auto-start breaks
            </label>
          </div>
        </section>
      </div>
    </div>
  );
};
