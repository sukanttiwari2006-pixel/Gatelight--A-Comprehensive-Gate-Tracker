import React, { useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  FileSpreadsheet,
  MonitorDown,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AccentTheme,
  BranchCode,
  ColorMode,
  DensityMode,
  ExamConfig,
  Preferences,
  TrackerState,
  WidgetVisibility,
} from '../types/tracker';
import { BRANCH_LIST } from '../data/syllabusPresets';
import { exportJsonBackup, exportOfflineHtmlSnapshot, exportSyllabusCsv } from '../utils/offlineExport';
import { normalizeWeights, validateBackupPayload } from '../utils/trackerLogic';

interface SettingsViewProps {
  state: TrackerState;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
  onEditExam: () => void;
  onSwitchBranch: (branch: BranchCode) => void;
  onUpdatePreferences: (patch: Partial<Preferences>) => void;
  onToggleWidget: (key: keyof WidgetVisibility) => void;
  onImportState: (next: TrackerState) => void;
  onResetProgressOnly: () => void;
  onRestoreDemoData: () => void;
}

const ACCENT_OPTIONS: Array<{ id: AccentTheme; label: string; swatch: string }> = [
  { id: 'arctic', label: 'Arctic Blue', swatch: '#4E8DF5' },
  { id: 'emerald', label: 'Emerald Sage', swatch: '#2EBE88' },
  { id: 'amber', label: 'Amber Brass', swatch: '#E5A23A' },
  { id: 'violet', label: 'Soft Iris', swatch: '#8C7DF5' },
];

const WIDGET_LABELS: Array<{ key: keyof WidgetVisibility; label: string; desc: string }> = [
  { key: 'countdown', label: 'Exam countdown', desc: 'Days remaining to target GATE date' },
  { key: 'dailyGoal', label: 'Daily study goal ring', desc: 'Progress toward your daily minute target' },
  { key: 'quickTimer', label: 'Quick Pomodoro widget', desc: 'Start/pause focus blocks from Overview' },
  { key: 'priorityQueue', label: 'High-weightage queue', desc: 'Incomplete topics ranked by marks impact' },
  { key: 'subjectSummary', label: 'Subject snapshot', desc: 'Compact completion bars across top subjects' },
  { key: 'weeklyBars', label: '10-day trend chart', desc: 'Recent daily focus minutes vs goal' },
  { key: 'streakHeatmap', label: '12-week heatmap', desc: 'Calendar consistency grid' },
  { key: 'recentSessions', label: 'Recent sessions', desc: 'Latest Pomodoro and manual study logs' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  isInstallable,
  isInstalled,
  onInstallApp,
  onEditExam,
  onSwitchBranch,
  onUpdatePreferences,
  onToggleWidget,
  onImportState,
  onResetProgressOnly,
  onRestoreDemoData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);

  const { preferences, exam } = state;
  const normW = normalizeWeights(preferences.progressWeights);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateBackupPayload(parsed);
      if (!result.valid || !result.data) {
        setFeedback({ kind: 'err', text: result.error ?? 'Invalid backup file format.' });
      } else {
        onImportState(result.data);
        setFeedback({ kind: 'ok', text: `Imported backup for ${result.data.exam.examLabel} successfully.` });
      }
    } catch {
      setFeedback({ kind: 'err', text: 'Could not read JSON file. Please choose a valid GateLight backup.' });
    }
    e.target.value = '';
  };

  return (
    <div className="animate-view-enter space-y-6 pb-20 max-w-4xl">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Settings & Offline Files
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Configure appearance, syllabus formula, overview widgets, and local backup files. Everything stays on your device.
        </p>
      </div>

      {/* Exam Target & Branch */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Exam target & branch</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Currently tracking {exam.examLabel} ({exam.branchCode}) · Target {exam.targetDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onEditExam}
            className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap"
          >
            Edit year & date
          </button>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)]">
          <span className="block text-xs text-[var(--text-secondary)] mb-2.5">
            Switch official syllabus preset (replaces current syllabus)
          </span>
          <div className="flex flex-wrap gap-2">
            {BRANCH_LIST.map((branch) => {
              const active = exam.branchCode === branch.code;
              return (
                <button
                  key={branch.code}
                  type="button"
                  onClick={() => {
                    if (!active) {
                      onSwitchBranch(branch.code);
                      setFeedback({
                        kind: 'ok',
                        text: `Loaded official ${branch.code} (${branch.name}) syllabus.`,
                      });
                    }
                  }}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                      : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {branch.code} · {branch.shortName}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Appearance & Accent Theme */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Appearance</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Tuned for low eye strain during long Windows desktop study sessions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <span className="block text-xs text-[var(--text-secondary)] mb-2">Theme mode</span>
            <div className="inline-flex p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)]">
              {(['dark', 'light'] as ColorMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdatePreferences({ colorMode: mode })}
                  className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                    preferences.colorMode === mode
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mode} mode
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs text-[var(--text-secondary)] mb-2">Syllabus density</span>
            <div className="inline-flex p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)]">
              {(['comfortable', 'compact'] as DensityMode[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onUpdatePreferences({ density: d })}
                  className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                    preferences.density === d
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <span className="block text-xs text-[var(--text-secondary)] mb-2">Accent color</span>
          <div className="flex flex-wrap gap-2.5">
            {ACCENT_OPTIONS.map((opt) => {
              const active = preferences.accent === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePreferences({ accent: opt.id })}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: opt.swatch }} />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Progress Formula Weights */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Topic completion weighting
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Adjust how Lectures, PYQs, and Revisions contribute to completion %.
            </p>
          </div>
          <span className="font-mono-num text-xs text-[var(--text-secondary)]">
            {Math.round(normW.lectures * 100)}% Lec · {Math.round(normW.pyqs * 100)}% PYQ · {Math.round(normW.revision * 100)}% Rev
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(
            [
              ['lectures', 'Lectures weight'],
              ['pyqs', 'PYQs weight'],
              ['revision', 'Revision weight'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block space-y-1.5">
              <span className="flex justify-between text-xs text-[var(--text-secondary)]">
                <span>{label}</span>
                <span className="font-mono-num text-[var(--text-primary)]">
                  {preferences.progressWeights[key]}
                </span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={preferences.progressWeights[key]}
                onChange={(e) =>
                  onUpdatePreferences({
                    progressWeights: {
                      ...preferences.progressWeights,
                      [key]: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[var(--accent)]"
              />
            </label>
          ))}
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <span className="text-xs text-[var(--text-secondary)]">
            Spaced revision cycles per topic
          </span>
          <select
            value={preferences.revisionCyclesTarget}
            onChange={(e) => onUpdatePreferences({ revisionCyclesTarget: Number(e.target.value) })}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-mono-num text-[var(--text-primary)]"
          >
            <option value={2}>2 cycles (R1–R2)</option>
            <option value={3}>3 cycles (R1–R3)</option>
            <option value={4}>4 cycles (R1–R4)</option>
          </select>
        </div>
      </section>

      {/* Dashboard Widgets Configurator */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Overview widgets
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Toggle which widgets appear on your home dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {WIDGET_LABELS.map((item) => {
            const enabled = preferences.widgets[item.key];
            return (
              <label
                key={item.key}
                className="flex items-start gap-3 p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)]/70 hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => onToggleWidget(item.key)}
                  className="mt-0.5 h-4 w-4 rounded accent-[var(--accent)]"
                />
                <div>
                  <div className="text-xs font-medium text-[var(--text-primary)]">{item.label}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{item.desc}</div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Local Offline File Backup & Windows Install */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Local offline files & Windows app
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            All data auto-saves locally in your browser. Export backups or install as a standalone Windows app anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportJsonBackup(state);
              setFeedback({ kind: 'ok', text: 'Downloaded JSON backup file.' });
            }}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              exportSyllabusCsv(state);
              setFeedback({ kind: 'ok', text: 'Exported syllabus spreadsheet (.csv).' });
            }}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--status-done)]" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => {
              exportOfflineHtmlSnapshot(state);
              setFeedback({ kind: 'ok', text: 'Downloaded standalone offline HTML snapshot.' });
            }}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
          >
            <FileCode2 className="w-3.5 h-3.5 text-[var(--status-warn)]" />
            Offline HTML
          </button>
        </div>

        {/* Windows Desktop Install Box */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)]/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <MonitorDown className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" />
            <div className="text-xs leading-relaxed">
              <div className="font-medium text-[var(--text-primary)]">
                {isInstalled ? 'Installed as desktop app' : 'Install GateLight on Windows'}
              </div>
              <p className="text-[var(--text-muted)] mt-0.5">
                {isInstalled
                  ? 'Running in standalone offline desktop mode.'
                  : 'In Microsoft Edge or Chrome, click the install icon in the address bar (or Apps → Install this site as an app) to launch GateLight in its own offline window.'}
              </p>
            </div>
          </div>
          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={onInstallApp}
              className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              Install app
            </button>
          )}
        </div>

        {feedback && (
          <p
            role="status"
            className={`text-xs rounded-lg px-3.5 py-2 border ${
              feedback.kind === 'ok'
                ? 'bg-[var(--status-done-soft)] border-[var(--status-done)]/30 text-[var(--status-done)]'
                : 'bg-[var(--status-risk-soft)] border-[var(--status-risk)]/30 text-[var(--status-risk)]'
            }`}
          >
            {feedback.text}
          </p>
        )}

        {/* Reset Controls */}
        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
          {confirmReset ? (
            <div className="inline-flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Clear all progress & sessions?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgressOnly();
                  setConfirmReset(false);
                  setFeedback({ kind: 'ok', text: 'All topic progress and session logs were cleared.' });
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--status-risk)] text-white text-xs font-medium"
              >
                Yes, reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--status-risk)] hover:bg-[var(--status-risk-soft)] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset progress to 0%
            </button>
          )}

          {confirmDemo ? (
            <div className="inline-flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Restore initial GATE 2028 CS sample?</span>
              <button
                type="button"
                onClick={() => {
                  onRestoreDemoData();
                  setConfirmDemo(false);
                  setFeedback({ kind: 'ok', text: 'Restored sample GATE 2028 CS workspace.' });
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-xs font-medium"
              >
                Restore
              </button>
              <button
                type="button"
                onClick={() => setConfirmDemo(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDemo(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore sample data
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
