import React, { useEffect, useRef, useState } from 'react';
import { GripHorizontal, Maximize2, Pause, Play, PictureInPicture2, RotateCcw, X } from 'lucide-react';
import type { PomodoroPhase } from '../types/tracker';
import { formatTimer } from '../utils/trackerLogic';

interface FloatingWidgetProps {
  visible: boolean;
  examLabel: string;
  daysRemaining: number;
  overallPercent: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  phase: PomodoroPhase;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  activeTopicLabel: string;
  onToggleRun: () => void;
  onReset: () => void;
  onOpenFocusView: () => void;
  onPopOutWindow: () => void;
  onClose: () => void;
}

export const FloatingWidget: React.FC<FloatingWidgetProps> = ({
  visible,
  examLabel,
  daysRemaining,
  overallPercent,
  todayMinutes,
  dailyGoalMinutes,
  phase,
  secondsLeft,
  totalSeconds,
  isRunning,
  activeTopicLabel,
  onToggleRun,
  onReset,
  onOpenFocusView,
  onPopOutWindow,
  onClose,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const w = cardRef.current?.offsetWidth ?? 288;
      const h = cardRef.current?.offsetHeight ?? 176;
      const nextX = Math.max(12, Math.min(window.innerWidth - w - 12, e.clientX - offset.current.x));
      const nextY = Math.max(12, Math.min(window.innerHeight - h - 12, e.clientY - offset.current.y));
      setPos({ x: nextX, y: nextY });
    };
    const handleUp = () => {
      dragging.current = false;
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, []);

  if (!visible) return null;

  const progress = totalSeconds > 0 ? Math.min(100, ((totalSeconds - secondsLeft) / totalSeconds) * 100) : 0;
  const phaseLabel =
    phase === 'focus' ? 'Focus session' : phase === 'shortBreak' ? 'Short break' : 'Long break';
  const dailyPct = dailyGoalMinutes > 0 ? Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100)) : 0;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    dragging.current = true;
    offset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  return (
    <aside
      ref={cardRef}
      aria-label="Floating study widget"
      className="fixed z-40 w-[292px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-md shadow-2xl select-none"
      style={
        pos
          ? { left: `${pos.x}px`, top: `${pos.y}px` }
          : { right: '20px', bottom: '20px' }
      }
    >
      <div
        onPointerDown={startDrag}
        className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-subtle)] cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
          <GripHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <span className="truncate max-w-[140px]">{examLabel} Widget</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onPopOutWindow}
            aria-label="Pop out widget window"
            title="Pop out desktop window (Windows Edge / Chrome)"
            className="h-6 w-6 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenFocusView}
            aria-label="Expand focus timer"
            className="h-6 w-6 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close floating widget"
            className="h-6 w-6 inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--text-muted)]">{phaseLabel}</div>
            <div className="font-mono-num text-2xl font-semibold text-[var(--text-primary)] leading-tight mt-0.5">
              {formatTimer(secondsLeft)}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleRun}
              aria-label={isRunning ? 'Pause widget timer' : 'Start widget timer'}
              className="h-9 w-9 rounded-lg bg-[var(--accent)] text-white inline-flex items-center justify-center hover:bg-[var(--accent-hover)] transition-colors"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset widget timer"
              className="h-9 w-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] inline-flex items-center justify-center hover:text-[var(--text-primary)] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="h-1 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="text-[11px] text-[var(--text-secondary)] truncate">
          {activeTopicLabel || 'General study block'}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] font-mono-num">
          <span>{daysRemaining}d left</span>
          <span aria-hidden="true">·</span>
          <span>{overallPercent}% done</span>
          <span aria-hidden="true">·</span>
          <span>Goal {dailyPct}%</span>
        </div>
      </div>
    </aside>
  );
};
