import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { BranchCode, ExamConfig } from '../types/tracker';
import { BRANCH_LIST } from '../data/syllabusPresets';

interface ExamTargetModalProps {
  open: boolean;
  exam: ExamConfig;
  onClose: () => void;
  onSave: (next: ExamConfig, replaceSyllabusBranch?: BranchCode) => void;
}

export const ExamTargetModal: React.FC<ExamTargetModalProps> = ({
  open,
  exam,
  onClose,
  onSave,
}) => {
  const [label, setLabel] = useState(exam.examLabel);
  const [year, setYear] = useState(String(exam.examYear));
  const [branch, setBranch] = useState<BranchCode>(exam.branchCode);
  const [targetDate, setTargetDate] = useState(exam.targetDate);
  const [dailyGoal, setDailyGoal] = useState(String(exam.dailyGoalMinutes));
  const [targetScore, setTargetScore] = useState(String(exam.targetScore));
  const [tagline, setTagline] = useState(exam.tagline);
  const [replaceSyllabus, setReplaceSyllabus] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setLabel(exam.examLabel);
    setYear(String(exam.examYear));
    setBranch(exam.branchCode);
    setTargetDate(exam.targetDate);
    setDailyGoal(String(exam.dailyGoalMinutes));
    setTargetScore(String(exam.targetScore));
    setTagline(exam.tagline);
    setReplaceSyllabus(false);
    setError('');
  }, [open, exam]);

  if (!open) return null;

  const handleYearPreset = (yr: number) => {
    setYear(String(yr));
    setLabel(`GATE ${yr}`);
    setTargetDate(`${yr}-02-05`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      setError('Please enter an exam label (for example, GATE 2028 or GATE 2029).');
      return;
    }
    const parsedYear = Number(year);
    if (!Number.isFinite(parsedYear) || parsedYear < 2025 || parsedYear > 2040) {
      setError('Please enter a valid target year between 2025 and 2040.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setError('Please choose a valid exam date.');
      return;
    }
    const parsedGoal = Math.max(15, Math.min(720, Number(dailyGoal) || 180));
    const parsedScore = Math.max(1, Math.min(100, Number(targetScore) || 75));
    const branchMeta = BRANCH_LIST.find((b) => b.code === branch) ?? BRANCH_LIST[0];

    onSave(
      {
        examLabel: trimmedLabel,
        examYear: parsedYear,
        branchCode: branchMeta.code,
        branchName: branchMeta.name,
        targetDate,
        dailyGoalMinutes: parsedGoal,
        targetScore: parsedScore,
        tagline: tagline.trim() || 'Official syllabus · offline study workspace',
      },
      branch !== exam.branchCode && replaceSyllabus ? branch : undefined
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-enter w-full max-w-lg rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 id="exam-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
              Edit Exam Target
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Customize your target year, branch, countdown date, and daily study goal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit exam target dialog"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Quick year preset
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[2027, 2028, 2029, 2030].map((yr) => {
                const active = Number(year) === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => handleYearPreset(yr)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium font-mono-num border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                        : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    GATE {yr}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Exam label
              </span>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="GATE 2028"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] transition-colors"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Target year
              </span>
              <input
                type="number"
                min={2025}
                max={2040}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)] focus:border-[var(--accent)] transition-colors"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Exam date
              </span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)] focus:border-[var(--accent)] transition-colors"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Branch
              </span>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value as BranchCode)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] transition-colors"
              >
                {BRANCH_LIST.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} · {b.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {branch !== exam.branchCode && (
            <label className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceSyllabus}
                onChange={(e) => setReplaceSyllabus(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Load the official {branch} syllabus preset (replaces your current custom syllabus items).
              </span>
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Daily goal (minutes)
              </span>
              <input
                type="number"
                min={15}
                max={720}
                step={15}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)] focus:border-[var(--accent)] transition-colors"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Target score (out of 100)
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)] focus:border-[var(--accent)] transition-colors"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Personal subtitle
            </span>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Aiming for IISc / Top IITs"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] transition-colors"
            />
          </label>

          {error && (
            <p className="text-xs text-[var(--status-risk)]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
            >
              Save target
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
