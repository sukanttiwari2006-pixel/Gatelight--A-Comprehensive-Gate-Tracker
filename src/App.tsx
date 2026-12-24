import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  Menu,
  MonitorDown,
  Pause,
  Pin,
  Play,
  Settings,
  Timer,
  X,
} from 'lucide-react';
import type {
  BranchCode,
  ExamConfig,
  NavTab,
  PomodoroConfig,
  PomodoroPhase,
  Preferences,
  PriorityLevel,
  StudySession,
  Subject,
  Topic,
  TrackerState,
  WidgetVisibility,
} from './types/tracker';
import { createInitialState, getSyllabusForBranch } from './data/syllabusPresets';
import {
  formatTimer,
  generateId,
  getDailyMinutes,
  getDaysRemaining,
  getOverallStats,
  getTodayDateKey,
} from './utils/trackerLogic';
import { playCompletionChime, triggerStudyNotification } from './utils/sound';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { OverviewView } from './components/OverviewView';
import { SyllabusView } from './components/SyllabusView';
import { FocusView } from './components/FocusView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { ExamTargetModal } from './components/ExamTargetModal';
import { FloatingWidget } from './components/FloatingWidget';

const STORAGE_KEY = 'gatelight_state_v1';

function loadSavedState(): TrackerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as TrackerState;
    if (!parsed || !parsed.exam || !Array.isArray(parsed.subjects) || !parsed.preferences) {
      return createInitialState();
    }
    return {
      ...createInitialState(),
      ...parsed,
      preferences: {
        ...createInitialState().preferences,
        ...parsed.preferences,
        widgets: {
          ...createInitialState().preferences.widgets,
          ...(parsed.preferences.widgets ?? {}),
        },
        progressWeights: {
          ...createInitialState().preferences.progressWeights,
          ...(parsed.preferences.progressWeights ?? {}),
        },
      },
      pomodoro: {
        ...createInitialState().pomodoro,
        ...(parsed.pomodoro ?? {}),
      },
    };
  } catch {
    return createInitialState();
  }
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
  { id: 'focus', label: 'Focus Timer', icon: Timer },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [state, setState] = useState<TrackerState>(() => loadSavedState());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [pipStatusMessage, setPipStatusMessage] = useState('');

  // Pomodoro runtime state (persists seamlessly across tab switches)
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState(() => state.pomodoro.focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedCycles, setCompletedCycles] = useState(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => state.subjects[0]?.id ?? ''
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [sessionNote, setSessionNote] = useState('');

  const pipWindowRef = useRef<Window | null>(null);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const getPhaseSeconds = useCallback(
    (targetPhase: PomodoroPhase, cfg: PomodoroConfig = state.pomodoro) => {
      if (targetPhase === 'focus') return Math.max(60, cfg.focusMinutes * 60);
      if (targetPhase === 'shortBreak') return Math.max(60, cfg.shortBreakMinutes * 60);
      return Math.max(60, cfg.longBreakMinutes * 60);
    },
    [state.pomodoro]
  );

  // Persist locally on every change (100% offline-first)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Apply color mode, accent theme, and dynamic document title
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', state.preferences.colorMode === 'dark');
    html.setAttribute('data-accent', state.preferences.accent);
    document.title = `GateLight — ${state.exam.examLabel} Syllabus Tracker`;
  }, [state.preferences.colorMode, state.preferences.accent, state.exam.examLabel]);

  // Keep selected subject valid if syllabus is replaced
  useEffect(() => {
    if (!state.subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(state.subjects[0]?.id ?? '');
      setSelectedTopicId('');
    }
  }, [state.subjects, selectedSubjectId]);

  const recordFocusSession = useCallback(
    (durationMinutes: number) => {
      const safeMins = Math.max(1, Math.round(durationMinutes));
      const todayKey = getTodayDateKey();
      const subjId = selectedSubjectId || state.subjects[0]?.id || '';
      const topicObj = state.subjects
        .find((s) => s.id === subjId)
        ?.topics.find((t) => t.id === selectedTopicId);

      const newSession: StudySession = {
        id: generateId('sess'),
        date: todayKey,
        startedAt: new Date().toISOString(),
        durationMinutes: safeMins,
        mode: 'focus',
        subjectId: subjId,
        topicId: selectedTopicId || null,
        note: sessionNote.trim() || (topicObj ? topicObj.title : 'Pomodoro focus block'),
      };

      setState((prev) => ({
        ...prev,
        sessions: [newSession, ...prev.sessions],
        updatedAt: new Date().toISOString(),
      }));
    },
    [selectedSubjectId, selectedTopicId, sessionNote, state.subjects]
  );

  const advancePhase = useCallback(
    (logCompletedFocus: boolean) => {
      if (phase === 'focus') {
        if (logCompletedFocus) {
          recordFocusSession(state.pomodoro.focusMinutes);
          setCompletedCycles((c) => c + 1);
          if (state.pomodoro.soundEnabled) playCompletionChime('focus');
          if (state.pomodoro.notificationsEnabled) {
            triggerStudyNotification(
              'Focus session complete',
              `Logged ${state.pomodoro.focusMinutes}m to ${state.exam.examLabel}. Take a break.`
            );
          }
        }
        const nextCount = completedCycles + (logCompletedFocus ? 1 : 0);
        const nextPhase: PomodoroPhase =
          nextCount > 0 && nextCount % Math.max(1, state.pomodoro.sessionsBeforeLongBreak) === 0
            ? 'longBreak'
            : 'shortBreak';
        setPhase(nextPhase);
        setSecondsLeft(getPhaseSeconds(nextPhase));
        setIsRunning(logCompletedFocus && state.pomodoro.autoStartBreaks);
      } else {
        if (logCompletedFocus && state.pomodoro.soundEnabled) playCompletionChime('break');
        setPhase('focus');
        setSecondsLeft(getPhaseSeconds('focus'));
        setIsRunning(logCompletedFocus && state.pomodoro.autoStartFocus);
      }
    },
    [phase, completedCycles, state.pomodoro, state.exam.examLabel, getPhaseSeconds, recordFocusSession]
  );

  // Tick interval for Pomodoro
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => advancePhase(true), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, advancePhase]);

  // Sync Document Picture-in-Picture mini window when open
  const activeTopicLabel = useMemo(() => {
    const subj = state.subjects.find((s) => s.id === selectedSubjectId);
    const topic = subj?.topics.find((t) => t.id === selectedTopicId);
    if (topic) return `${subj?.code ?? ''} · ${topic.title}`;
    return subj ? `${subj.code} · ${subj.title}` : state.exam.examLabel;
  }, [state.subjects, state.exam.examLabel, selectedSubjectId, selectedTopicId]);

  useEffect(() => {
    const pip = pipWindowRef.current;
    if (!pip || pip.closed) return;
    const clock = pip.document.getElementById('gl-pip-clock');
    const topicEl = pip.document.getElementById('gl-pip-topic');
    const phaseEl = pip.document.getElementById('gl-pip-phase');
    if (clock) clock.textContent = formatTimer(secondsLeft);
    if (topicEl) topicEl.textContent = activeTopicLabel;
    if (phaseEl) {
      phaseEl.textContent =
        phase === 'focus' ? 'Focus session' : phase === 'shortBreak' ? 'Short break' : 'Long break';
    }
  }, [secondsLeft, activeTopicLabel, phase]);

  const handlePopOutWindow = async () => {
    const docPip = (window as unknown as {
      documentPictureInPicture?: {
        requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
      };
    }).documentPictureInPicture;

    if (!docPip) {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, showFloatingWidget: true },
      }));
      setPipStatusMessage(
        'Always-on-top pop-out requires Edge or Chrome desktop. Opened the draggable mini widget instead.'
      );
      window.setTimeout(() => setPipStatusMessage(''), 4500);
      return;
    }

    try {
      const pipWin = await docPip.requestWindow({ width: 310, height: 185 });
      pipWindowRef.current = pipWin;
      pipWin.document.body.style.cssText =
        'margin:0;padding:18px;background:#0D1118;color:#EEF2F7;font-family:"Segoe UI",system-ui,sans-serif;display:flex;flex-direction:column;justify-content:space-between;height:100vh;box-sizing:border-box;';
      pipWin.document.body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#9EAAB9;">
          <span id="gl-pip-phase">${phase === 'focus' ? 'Focus session' : 'Break'}</span>
          <span>${state.exam.examLabel}</span>
        </div>
        <div id="gl-pip-clock" style="font-family:Consolas,monospace;font-size:44px;font-weight:700;letter-spacing:-0.02em;line-height:1;">
          ${formatTimer(secondsLeft)}
        </div>
        <div id="gl-pip-topic" style="font-size:12px;color:#9EAAB9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${activeTopicLabel}
        </div>
      `;
      pipWin.addEventListener('pagehide', () => {
        pipWindowRef.current = null;
      });
      setPipStatusMessage('Desktop mini window opened.');
      window.setTimeout(() => setPipStatusMessage(''), 3000);
    } catch {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, showFloatingWidget: true },
      }));
      setPipStatusMessage('Opened the in-app draggable mini widget.');
      window.setTimeout(() => setPipStatusMessage(''), 3500);
    }
  };

  // Handlers
  const handleSaveExam = (nextExam: ExamConfig, replaceSyllabusBranch?: BranchCode) => {
    setState((prev) => ({
      ...prev,
      exam: nextExam,
      subjects: replaceSyllabusBranch ? getSyllabusForBranch(replaceSyllabusBranch, false) : prev.subjects,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSwitchBranch = (branch: BranchCode) => {
    const names: Record<BranchCode, string> = {
      CS: 'Computer Science & Information Technology',
      DA: 'Data Science & Artificial Intelligence',
      EC: 'Electronics & Communication Engineering',
      EE: 'Electrical Engineering',
      ME: 'Mechanical Engineering',
    };
    setState((prev) => ({
      ...prev,
      exam: {
        ...prev.exam,
        branchCode: branch,
        branchName: names[branch],
      },
      subjects: getSyllabusForBranch(branch, false),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateTopic = (subjectId: string, topicId: string, updater: (t: Topic) => Topic) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((subj) =>
        subj.id !== subjectId
          ? subj
          : {
              ...subj,
              topics: subj.topics.map((t) => (t.id === topicId ? updater(t) : t)),
            }
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAddSubject = (code: string, title: string, weightage: number) => {
    const newSubject: Subject = {
      id: generateId('subj'),
      code,
      title,
      weightage,
      targetDate: null,
      topics: [],
    };
    setState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newSubject],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateSubject = (subjectId: string, code: string, title: string, weightage: number) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, code, title, weightage } : s
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteSubject = (subjectId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAddTopic = (
    subjectId: string,
    title: string,
    priority: PriorityLevel,
    pyqsTotal: number,
    lecturesTotal: number
  ) => {
    const topic: Topic = {
      id: generateId('topic'),
      title,
      subtopics: [],
      lecturesDone: false,
      lecturesCount: 0,
      lecturesTotal,
      pyqsDone: false,
      pyqsSolved: 0,
      pyqsTotal,
      revisionDone: false,
      revisionCount: 0,
      targetHours: 4,
      priority,
      confidence: 3,
      notes: '',
      lastStudiedAt: null,
    };
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, topics: [...s.topics, topic] } : s
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteTopic = (subjectId: string, topicId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) } : s
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleStartFocusForTopic = (subjectId: string, topicId: string) => {
    setSelectedSubjectId(subjectId);
    setSelectedTopicId(topicId);
    setPhase('focus');
    setSecondsLeft(getPhaseSeconds('focus'));
    setActiveTab('focus');
  };

  const handleUpdatePomodoro = (patch: Partial<PomodoroConfig>) => {
    setState((prev) => {
      const next = { ...prev.pomodoro, ...patch };
      if (!isRunning) {
        if (phase === 'focus' && patch.focusMinutes !== undefined) {
          setSecondsLeft(Math.max(60, next.focusMinutes * 60));
        } else if (phase === 'shortBreak' && patch.shortBreakMinutes !== undefined) {
          setSecondsLeft(Math.max(60, next.shortBreakMinutes * 60));
        } else if (phase === 'longBreak' && patch.longBreakMinutes !== undefined) {
          setSecondsLeft(Math.max(60, next.longBreakMinutes * 60));
        }
      }
      return { ...prev, pomodoro: next, updatedAt: new Date().toISOString() };
    });
  };

  const handleApplyPreset = (focus: number, shortBreak: number, longBreak: number) => {
    setIsRunning(false);
    setState((prev) => ({
      ...prev,
      pomodoro: {
        ...prev.pomodoro,
        focusMinutes: focus,
        shortBreakMinutes: shortBreak,
        longBreakMinutes: longBreak,
      },
      updatedAt: new Date().toISOString(),
    }));
    setPhase('focus');
    setSecondsLeft(focus * 60);
  };

  const handleUpdatePreferences = (patch: Partial<Preferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleWidget = (key: keyof WidgetVisibility) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        widgets: {
          ...prev.preferences.widgets,
          [key]: !prev.preferences.widgets[key],
        },
      },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAddManualSession = (entry: Omit<StudySession, 'id' | 'startedAt'>) => {
    const sess: StudySession = {
      ...entry,
      id: generateId('sess'),
      startedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      sessions: [sess, ...prev.sessions],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleResetProgressOnly = () => {
    setState((prev) => ({
      ...prev,
      sessions: [],
      subjects: prev.subjects.map((s) => ({
        ...s,
        topics: s.topics.map((t) => ({
          ...t,
          lecturesDone: false,
          lecturesCount: 0,
          pyqsDone: false,
          pyqsSolved: 0,
          revisionDone: false,
          revisionCount: 0,
          confidence: 3,
          notes: '',
          lastStudiedAt: null,
          subtopics: t.subtopics.map((st) => ({ ...st, completed: false })),
        })),
      })),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleRestoreDemoData = () => {
    const fresh = createInitialState();
    setState(fresh);
    setSelectedSubjectId(fresh.subjects[0]?.id ?? '');
    setSelectedTopicId('');
    setSecondsLeft(fresh.pomodoro.focusMinutes * 60);
    setIsRunning(false);
  };

  const overallStats = useMemo(
    () => getOverallStats(state.subjects, state.preferences.progressWeights),
    [state.subjects, state.preferences.progressWeights]
  );
  const daysRemaining = getDaysRemaining(state.exam.targetDate);
  const todayMinutes = getDailyMinutes(state.sessions, getTodayDateKey());
  const currentTotalSeconds = getPhaseSeconds(phase);

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar (Windows Fluent Matte Shell) */}
      <aside className="hidden lg:flex lg:flex-col w-[244px] shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-shell)] sticky top-0 h-screen justify-between">
        <div className="p-4 space-y-6">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <img
              src="./icon.svg"
              alt=""
              className="w-7 h-7 rounded-lg shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-[17px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              GateLight
            </span>
          </div>

          {/* Editable Exam Target Shortcut */}
          <button
            type="button"
            onClick={() => setExamModalOpen(true)}
            className="w-full text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
                {state.exam.examLabel}
              </span>
              <span className="font-mono-num text-[11px] text-[var(--accent)] shrink-0">
                {state.exam.branchCode}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mt-1.5 font-mono-num">
              <span>{daysRemaining}d left</span>
              <span>{overallStats.weightedPercent}% done</span>
            </div>
            <div className="h-1 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden mt-2">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${overallStats.weightedPercent}%` }}
              />
            </div>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Dock: Live Mini Timer + Widget + Install */}
        <div className="p-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('focus')}
              className="text-left min-w-0 flex-1"
            >
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                {phase === 'focus' ? 'Pomodoro' : 'Break'}
              </div>
              <div className="font-mono-num text-base font-semibold text-[var(--text-primary)] leading-tight">
                {formatTimer(secondsLeft)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              aria-label={isRunning ? 'Pause sidebar timer' : 'Start sidebar timer'}
              className="h-8 w-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] inline-flex items-center justify-center hover:bg-[var(--accent)] hover:text-white transition-colors shrink-0"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              handleUpdatePreferences({
                showFloatingWidget: !state.preferences.showFloatingWidget,
              })
            }
            className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              state.preferences.showFloatingWidget
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
            {state.preferences.showFloatingWidget ? 'Hide floating widget' : 'Open floating widget'}
          </button>

          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={install}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors"
            >
              <MonitorDown className="w-3.5 h-3.5" />
              Install on Windows
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside className="w-64 bg-[var(--bg-shell)] border-r border-[var(--border-subtle)] p-4 flex flex-col justify-between h-full">
            <div className="space-y-6">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <img src="./icon.svg" alt="" className="w-7 h-7 rounded-lg" />
                  <span className="font-display text-base font-bold text-[var(--text-primary)]">
                    GateLight
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav aria-label="Mobile navigation" className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                setExamModalOpen(true);
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-left"
            >
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {state.exam.examLabel}
              </div>
              <div className="text-xs text-[var(--text-muted)] font-mono-num mt-0.5">
                {daysRemaining}d left · {overallStats.weightedPercent}%
              </div>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Bar (<15% viewport height) */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-shell)]/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-base font-bold text-[var(--text-primary)] whitespace-nowrap truncate">
              GateLight
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('focus')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-num text-xs text-[var(--text-primary)] shrink-0"
          >
            {isRunning ? <Pause className="w-3 h-3 text-[var(--accent)]" /> : <Play className="w-3 h-3 text-[var(--accent)]" />}
            {formatTimer(secondsLeft)}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-7 lg:px-9 py-6 lg:py-8">
          {activeTab === 'overview' && (
            <OverviewView
              exam={state.exam}
              subjects={state.subjects}
              sessions={state.sessions}
              weights={state.preferences.progressWeights}
              widgets={state.preferences.widgets}
              phase={phase}
              secondsLeft={secondsLeft}
              isRunning={isRunning}
              showFloatingWidget={state.preferences.showFloatingWidget}
              onEditExam={() => setExamModalOpen(true)}
              onOpenSyllabus={() => setActiveTab('syllabus')}
              onOpenFocus={() => setActiveTab('focus')}
              onOpenAnalytics={() => setActiveTab('analytics')}
              onOpenSettings={() => setActiveTab('settings')}
              onToggleRun={() => setIsRunning((r) => !r)}
              onToggleFloatingWidget={() =>
                handleUpdatePreferences({
                  showFloatingWidget: !state.preferences.showFloatingWidget,
                })
              }
              onStartFocusForTopic={handleStartFocusForTopic}
            />
          )}

          {activeTab === 'syllabus' && (
            <SyllabusView
              exam={state.exam}
              subjects={state.subjects}
              weights={state.preferences.progressWeights}
              density={state.preferences.density}
              revisionCyclesTarget={state.preferences.revisionCyclesTarget}
              onEditExam={() => setExamModalOpen(true)}
              onUpdateTopic={handleUpdateTopic}
              onAddSubject={handleAddSubject}
              onUpdateSubject={handleUpdateSubject}
              onDeleteSubject={handleDeleteSubject}
              onAddTopic={handleAddTopic}
              onDeleteTopic={handleDeleteTopic}
              onStartFocusForTopic={handleStartFocusForTopic}
            />
          )}

          {activeTab === 'focus' && (
            <FocusView
              phase={phase}
              secondsLeft={secondsLeft}
              totalSeconds={currentTotalSeconds}
              isRunning={isRunning}
              completedCycles={completedCycles}
              pomodoro={state.pomodoro}
              subjects={state.subjects}
              selectedSubjectId={selectedSubjectId}
              selectedTopicId={selectedTopicId}
              sessionNote={sessionNote}
              todayMinutes={todayMinutes}
              dailyGoalMinutes={state.exam.dailyGoalMinutes}
              showFloatingWidget={state.preferences.showFloatingWidget}
              pipStatusMessage={pipStatusMessage}
              onSelectPhase={(p) => {
                setIsRunning(false);
                setPhase(p);
                setSecondsLeft(getPhaseSeconds(p));
              }}
              onToggleRun={() => setIsRunning((r) => !r)}
              onReset={() => {
                setIsRunning(false);
                setSecondsLeft(getPhaseSeconds(phase));
              }}
              onSkipPhase={() => advancePhase(false)}
              onLogCompleteNow={() => {
                const elapsedMins = Math.max(
                  1,
                  Math.round((currentTotalSeconds - secondsLeft) / 60) || state.pomodoro.focusMinutes
                );
                recordFocusSession(elapsedMins);
                setCompletedCycles((c) => c + 1);
                if (state.pomodoro.soundEnabled) playCompletionChime('focus');
                setIsRunning(false);
                setSecondsLeft(getPhaseSeconds('focus'));
              }}
              onApplyPreset={handleApplyPreset}
              onUpdatePomodoro={handleUpdatePomodoro}
              onSelectSubject={(id) => {
                setSelectedSubjectId(id);
                setSelectedTopicId('');
              }}
              onSelectTopic={setSelectedTopicId}
              onChangeNote={setSessionNote}
              onToggleFloatingWidget={() =>
                handleUpdatePreferences({
                  showFloatingWidget: !state.preferences.showFloatingWidget,
                })
              }
              onPopOutWindow={handlePopOutWindow}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              exam={state.exam}
              subjects={state.subjects}
              sessions={state.sessions}
              weights={state.preferences.progressWeights}
              onAddManualSession={handleAddManualSession}
              onDeleteSession={handleDeleteSession}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              state={state}
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              onInstallApp={install}
              onEditExam={() => setExamModalOpen(true)}
              onSwitchBranch={handleSwitchBranch}
              onUpdatePreferences={handleUpdatePreferences}
              onToggleWidget={handleToggleWidget}
              onImportState={(imported) => setState(imported)}
              onResetProgressOnly={handleResetProgressOnly}
              onRestoreDemoData={handleRestoreDemoData}
            />
          )}
        </main>
      </div>

      {/* Edit Exam Target Modal */}
      <ExamTargetModal
        open={examModalOpen}
        exam={state.exam}
        onClose={() => setExamModalOpen(false)}
        onSave={handleSaveExam}
      />

      {/* Draggable Floating Study Widget */}
      <FloatingWidget
        visible={state.preferences.showFloatingWidget}
        examLabel={state.exam.examLabel}
        daysRemaining={daysRemaining}
        overallPercent={overallStats.weightedPercent}
        todayMinutes={todayMinutes}
        dailyGoalMinutes={state.exam.dailyGoalMinutes}
        phase={phase}
        secondsLeft={secondsLeft}
        totalSeconds={currentTotalSeconds}
        isRunning={isRunning}
        activeTopicLabel={activeTopicLabel}
        onToggleRun={() => setIsRunning((r) => !r)}
        onReset={() => {
          setIsRunning(false);
          setSecondsLeft(getPhaseSeconds(phase));
        }}
        onOpenFocusView={() => setActiveTab('focus')}
        onPopOutWindow={handlePopOutWindow}
        onClose={() => handleUpdatePreferences({ showFloatingWidget: false })}
      />

      {/* Subtle Offline Connectivity Notice (only shown when actually offline) */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 rounded-lg border border-[var(--status-warn)]/40 bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--status-warn)] shadow-lg"
        >
          Offline mode — all changes save locally on your device.
        </div>
      )}
    </div>
  );
}
