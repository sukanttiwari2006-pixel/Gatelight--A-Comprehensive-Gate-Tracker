import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  FolderPlus,
  Minus,
  Plus,
  Search,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { ExamConfig, PriorityLevel, Subject, Topic } from '../types/tracker';
import {
  getSubjectStats,
  getTopicCompletion,
  isTopicFullyComplete,
  type ProgressWeights,
} from '../utils/trackerLogic';

interface SyllabusViewProps {
  exam: ExamConfig;
  subjects: Subject[];
  weights: ProgressWeights;
  density: 'comfortable' | 'compact';
  revisionCyclesTarget: number;
  onEditExam: () => void;
  onUpdateTopic: (subjectId: string, topicId: string, updater: (t: Topic) => Topic) => void;
  onAddSubject: (code: string, title: string, weightage: number) => void;
  onUpdateSubject: (subjectId: string, code: string, title: string, weightage: number) => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddTopic: (subjectId: string, title: string, priority: PriorityLevel, pyqsTotal: number, lecturesTotal: number) => void;
  onDeleteTopic: (subjectId: string, topicId: string) => void;
  onStartFocusForTopic: (subjectId: string, topicId: string) => void;
}

type StatusFilter = 'all' | 'pending' | 'in_progress' | 'done';

export const SyllabusView: React.FC<SyllabusViewProps> = ({
  exam,
  subjects,
  weights,
  density,
  revisionCyclesTarget,
  onEditExam,
  onUpdateTopic,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onAddTopic,
  onDeleteTopic,
  onStartFocusForTopic,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    subjects.slice(0, 2).forEach((s) => {
      initial[s.id] = true;
    });
    return initial;
  });
  const [openTopics, setOpenTopics] = useState<Record<string, boolean>>(() => {
    const firstTopic = subjects[0]?.topics[1]?.id ?? subjects[0]?.topics[0]?.id;
    return firstTopic ? { [firstTopic]: true } : {};
  });

  // Inline creation / editing modals
  const [addingSubject, setAddingSubject] = useState(false);
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubWeight, setNewSubWeight] = useState('8');

  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubCode, setEditSubCode] = useState('');
  const [editSubTitle, setEditSubTitle] = useState('');
  const [editSubWeight, setEditSubWeight] = useState('8');

  const [addingTopicFor, setAddingTopicFor] = useState<string | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicPriority, setNewTopicPriority] = useState<PriorityLevel>('high');
  const [newTopicPyqs, setNewTopicPyqs] = useState('30');
  const [newTopicLecs, setNewTopicLecs] = useState('4');

  const [subtopicInputs, setSubtopicInputs] = useState<Record<string, string>>({});
  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState<string | null>(null);
  const [confirmDeleteSubject, setConfirmDeleteSubject] = useState<string | null>(null);

  const toggleSubject = (id: string) => {
    setOpenSubjects((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleTopic = (id: string) => {
    setOpenTopics((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects
      .map((subject) => {
        const subjectMatches =
          !q || subject.title.toLowerCase().includes(q) || subject.code.toLowerCase().includes(q);
        const topics = subject.topics.filter((topic) => {
          const textMatches =
            subjectMatches ||
            topic.title.toLowerCase().includes(q) ||
            topic.notes.toLowerCase().includes(q) ||
            topic.subtopics.some((st) => st.title.toLowerCase().includes(q));
          if (!textMatches) return false;
          if (priorityFilter !== 'all' && topic.priority !== priorityFilter) return false;
          const pct = getTopicCompletion(topic, weights);
          if (statusFilter === 'done') return isTopicFullyComplete(topic);
          if (statusFilter === 'pending') return pct === 0;
          if (statusFilter === 'in_progress') return pct > 0 && !isTopicFullyComplete(topic);
          return true;
        });
        return { subject, topics };
      })
      .filter((entry) => entry.topics.length > 0 || (q && entry.subject.title.toLowerCase().includes(q)));
  }, [subjects, search, statusFilter, priorityFilter, weights]);

  const allExpanded =
    filteredSubjects.length > 0 && filteredSubjects.every((entry) => openSubjects[entry.subject.id]);

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenSubjects({});
      setOpenTopics({});
    } else {
      const next: Record<string, boolean> = {};
      filteredSubjects.forEach((entry) => {
        next[entry.subject.id] = true;
      });
      setOpenSubjects(next);
    }
  };

  const submitNewSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSubTitle.trim();
    if (!title) return;
    const code = (newSubCode.trim() || title.slice(0, 3)).toUpperCase();
    const weight = Math.max(1, Math.min(50, Number(newSubWeight) || 6));
    onAddSubject(code, title, weight);
    setNewSubCode('');
    setNewSubTitle('');
    setNewSubWeight('8');
    setAddingSubject(false);
  };

  const startEditSubject = (subject: Subject) => {
    setEditingSubjectId(subject.id);
    setEditSubCode(subject.code);
    setEditSubTitle(subject.title);
    setEditSubWeight(String(subject.weightage));
  };

  const submitEditSubject = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    if (!editSubTitle.trim()) return;
    onUpdateSubject(
      subjectId,
      (editSubCode.trim() || 'SUB').toUpperCase(),
      editSubTitle.trim(),
      Math.max(1, Math.min(50, Number(editSubWeight) || 5))
    );
    setEditingSubjectId(null);
  };

  const submitNewTopic = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const title = newTopicTitle.trim();
    if (!title) return;
    onAddTopic(
      subjectId,
      title,
      newTopicPriority,
      Math.max(1, Number(newTopicPyqs) || 20),
      Math.max(1, Number(newTopicLecs) || 4)
    );
    setNewTopicTitle('');
    setAddingTopicFor(null);
    setOpenSubjects((prev) => ({ ...prev, [subjectId]: true }));
  };

  const handleAddSubtopic = (subjectId: string, topicId: string) => {
    const val = (subtopicInputs[topicId] ?? '').trim();
    if (!val) return;
    onUpdateTopic(subjectId, topicId, (t) => ({
      ...t,
      subtopics: [
        ...t.subtopics,
        { id: `${topicId}-st-${Date.now().toString(36)}`, title: val, completed: false },
      ],
      lecturesTotal: Math.max(t.lecturesTotal, t.subtopics.length + 1),
    }));
    setSubtopicInputs((prev) => ({ ...prev, [topicId]: '' }));
  };

  const rowPad = density === 'compact' ? 'py-2.5 px-4' : 'py-3.5 px-5';

  return (
    <div className="animate-view-enter space-y-6 pb-20">
      {/* Editable Header Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {exam.examLabel} Syllabus
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {exam.branchName} · Expand any topic to track lectures, PYQs, revisions, subtopics, and notes.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onEditExam}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            Edit year & branch
          </button>
          <button
            type="button"
            onClick={() => setAddingSubject((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Add subject
          </button>
        </div>
      </div>

      {/* Inline Add Subject Form */}
      {addingSubject && (
        <form
          onSubmit={submitNewSubject}
          className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-5 space-y-4 animate-modal-enter"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">New subject section</h2>
            <button
              type="button"
              onClick={() => setAddingSubject(false)}
              aria-label="Cancel new subject"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              value={newSubCode}
              onChange={(e) => setNewSubCode(e.target.value)}
              placeholder="Code (e.g. ML)"
              maxLength={6}
              className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] uppercase"
            />
            <input
              type="text"
              value={newSubTitle}
              onChange={(e) => setNewSubTitle(e.target.value)}
              placeholder="Subject title (e.g. Machine Learning)"
              required
              className="sm:col-span-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              type="number"
              value={newSubWeight}
              onChange={(e) => setNewSubWeight(e.target.value)}
              min={1}
              max={50}
              placeholder="Marks"
              className="sm:col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm font-mono-num text-[var(--text-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingSubject(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
            >
              Create subject
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subjects, topics, or subtopics..."
            aria-label="Search syllabus"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            role="group"
            aria-label="Filter by completion status"
          >
            {(
              [
                ['all', 'All'],
                ['pending', 'Not started'],
                ['in_progress', 'In progress'],
                ['done', 'Completed'],
              ] as Array<[StatusFilter, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === val
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | PriorityLevel)}
            aria-label="Filter by priority"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]"
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          <button
            type="button"
            onClick={handleToggleAll}
            className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            {allExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>

      {/* Subject List */}
      {filteredSubjects.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">No matching topics found</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Try clearing your search or switching the status filter back to All.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setPriorityFilter('all');
            }}
            className="mt-4 px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSubjects.map(({ subject, topics }) => {
            const stats = getSubjectStats(subject, weights);
            const isOpen = Boolean(openSubjects[subject.id] || search.trim().length > 0);
            const isEditing = editingSubjectId === subject.id;

            return (
              <section
                key={subject.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden transition-colors"
              >
                {/* Subject Header */}
                {isEditing ? (
                  <form
                    onSubmit={(e) => submitEditSubject(e, subject.id)}
                    className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-[var(--bg-elevated)]"
                  >
                    <input
                      type="text"
                      value={editSubCode}
                      onChange={(e) => setEditSubCode(e.target.value)}
                      maxLength={6}
                      aria-label="Subject code"
                      className="sm:w-20 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs font-mono-num uppercase text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      value={editSubTitle}
                      onChange={(e) => setEditSubTitle(e.target.value)}
                      aria-label="Subject title"
                      className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={editSubWeight}
                      onChange={(e) => setEditSubWeight(e.target.value)}
                      aria-label="Subject weightage marks"
                      className="sm:w-20 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs font-mono-num text-[var(--text-primary)]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-xs font-medium"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSubjectId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[var(--bg-elevated)]/45 transition-colors">
                    <button
                      type="button"
                      onClick={() => toggleSubject(subject.id)}
                      aria-expanded={isOpen}
                      className="flex-1 min-w-0 flex items-center gap-3.5 text-left"
                    >
                      <span className="text-[var(--text-muted)] shrink-0">
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <span className="font-mono-num text-xs font-medium text-[var(--accent)]">
                            {subject.code}
                          </span>
                          <h2 className="text-[15px] font-semibold text-[var(--text-primary)] truncate">
                            {subject.title}
                          </h2>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mt-1 flex-wrap font-mono-num">
                          <span>~{subject.weightage} marks</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {stats.completedTopics}/{stats.totalTopics} topics done
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {stats.totalPyqsSolved}/{stats.totalPyqsTarget} PYQs
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="hidden sm:flex items-center gap-3 w-36">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${stats.overallPercent}%`,
                              backgroundColor:
                                stats.overallPercent === 100
                                  ? 'var(--status-done)'
                                  : 'var(--accent)',
                            }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-medium text-[var(--text-primary)] w-9 text-right">
                          {stats.overallPercent}%
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAddingTopicFor(subject.id);
                            setOpenSubjects((prev) => ({ ...prev, [subject.id]: true }));
                          }}
                          aria-label={`Add topic to ${subject.title}`}
                          title="Add topic"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditSubject(subject)}
                          aria-label={`Edit ${subject.title}`}
                          title="Edit subject"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteSubject === subject.id ? (
                          <div className="flex items-center gap-1 pl-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSubject(subject.id);
                                setConfirmDeleteSubject(null);
                              }}
                              className="px-2 py-1 rounded text-[11px] font-medium bg-[var(--status-risk)] text-white"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSubject(null)}
                              className="px-2 py-1 rounded text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSubject(subject.id)}
                            aria-label={`Delete ${subject.title}`}
                            title="Delete subject"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--status-risk)] hover:bg-[var(--status-risk-soft)] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Collapsible Subject Body */}
                <div className="disclosure-panel" data-open={isOpen}>
                  <div className="disclosure-inner">
                    <div className="border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                      {addingTopicFor === subject.id && (
                        <form
                          onSubmit={(e) => submitNewTopic(e, subject.id)}
                          className="p-4 bg-[var(--bg-elevated)]/60 flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
                        >
                          <input
                            type="text"
                            value={newTopicTitle}
                            onChange={(e) => setNewTopicTitle(e.target.value)}
                            placeholder="New topic name..."
                            required
                            autoFocus
                            className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
                          />
                          <select
                            value={newTopicPriority}
                            onChange={(e) => setNewTopicPriority(e.target.value as PriorityLevel)}
                            aria-label="New topic priority"
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
                          >
                            <option value="high">High priority</option>
                            <option value="medium">Medium priority</option>
                            <option value="low">Low priority</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={newTopicPyqs}
                            onChange={(e) => setNewTopicPyqs(e.target.value)}
                            aria-label="PYQ target count"
                            title="Target PYQs"
                            className="md:w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs font-mono-num text-[var(--text-primary)]"
                          />
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={newTopicLecs}
                            onChange={(e) => setNewTopicLecs(e.target.value)}
                            aria-label="Lectures target count"
                            title="Total lectures"
                            className="md:w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs font-mono-num text-[var(--text-primary)]"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="submit"
                              className="px-3.5 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-medium whitespace-nowrap"
                            >
                              Add topic
                            </button>
                            <button
                              type="button"
                              onClick={() => setAddingTopicFor(null)}
                              className="px-2.5 py-2 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {topics.map((topic) => {
                        const pct = getTopicCompletion(topic, weights);
                        const topicOpen = Boolean(openTopics[topic.id]);
                        const subDone = topic.subtopics.filter((st) => st.completed).length;

                        return (
                          <div key={topic.id} className="bg-[var(--bg-surface)]">
                            {/* Topic Accordion Trigger Row */}
                            <button
                              type="button"
                              onClick={() => toggleTopic(topic.id)}
                              aria-expanded={topicOpen}
                              className={`w-full flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-elevated)]/40 transition-colors ${rowPad}`}
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1 pl-2 sm:pl-6">
                                <span className="text-[var(--text-muted)] shrink-0">
                                  {topicOpen ? (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                                    {topic.title}
                                  </div>
                                  <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mt-0.5 flex-wrap">
                                    <span className="capitalize">{topic.priority} priority</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono-num">
                                      {subDone}/{topic.subtopics.length} subtopics
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className={
                                        topic.lecturesDone ? 'text-[var(--status-done)]' : ''
                                      }
                                    >
                                      Lectures {topic.lecturesDone ? '✓' : `${topic.lecturesCount}/${topic.lecturesTotal}`}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className={topic.pyqsDone ? 'text-[var(--status-done)]' : ''}
                                    >
                                      PYQs {topic.pyqsDone ? '✓' : `${topic.pyqsSolved}/${topic.pyqsTotal}`}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className={
                                        topic.revisionDone ? 'text-[var(--status-done)]' : ''
                                      }
                                    >
                                      Rev {topic.revisionDone ? `✓ R${topic.revisionCount}` : `R${topic.revisionCount}`}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <div className="hidden md:block w-20 h-1 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{
                                      width: `${pct}%`,
                                      backgroundColor:
                                        pct === 100
                                          ? 'var(--status-done)'
                                          : pct > 0
                                            ? 'var(--accent)'
                                            : 'transparent',
                                    }}
                                  />
                                </div>
                                <span
                                  className={`font-mono-num text-xs font-medium w-9 text-right ${
                                    pct === 100
                                      ? 'text-[var(--status-done)]'
                                      : 'text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {pct}%
                                </span>
                              </div>
                            </button>

                            {/* Smooth Expanded Topic Dropdown Drawer */}
                            <div className="disclosure-panel" data-open={topicOpen}>
                              <div className="disclosure-inner">
                                <div className="px-5 sm:pl-14 sm:pr-6 pb-5 pt-2 space-y-5 bg-[var(--bg-input)]/60 border-t border-[var(--border-subtle)]/70">
                                  {/* 3 Core Section Completion Controls: Lectures, PYQs, Revision */}
                                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
                                    {/* Lectures */}
                                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                                          Lectures
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdateTopic(subject.id, topic.id, (t) => {
                                              const nextDone = !t.lecturesDone;
                                              return {
                                                ...t,
                                                lecturesDone: nextDone,
                                                lecturesCount: nextDone ? t.lecturesTotal : t.lecturesCount,
                                                lastStudiedAt: new Date().toISOString(),
                                              };
                                            })
                                          }
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                            topic.lecturesDone
                                              ? 'bg-[var(--status-done-soft)] border-[var(--status-done)]/35 text-[var(--status-done)]'
                                              : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                          }`}
                                        >
                                          <Check className="w-3 h-3" />
                                          {topic.lecturesDone ? 'Completed' : 'Mark done'}
                                        </button>
                                      </div>

                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            aria-label={`Decrease lectures for ${topic.title}`}
                                            onClick={() =>
                                              onUpdateTopic(subject.id, topic.id, (t) => {
                                                const next = Math.max(0, t.lecturesCount - 1);
                                                return {
                                                  ...t,
                                                  lecturesCount: next,
                                                  lecturesDone: next >= t.lecturesTotal && t.lecturesTotal > 0,
                                                };
                                              })
                                            }
                                            className="h-7 w-7 rounded-md border border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                          >
                                            <Minus className="w-3 h-3" />
                                          </button>
                                          <span className="font-mono-num text-sm text-[var(--text-primary)] min-w-[52px] text-center">
                                            {topic.lecturesCount}/{topic.lecturesTotal}
                                          </span>
                                          <button
                                            type="button"
                                            aria-label={`Increase lectures for ${topic.title}`}
                                            onClick={() =>
                                              onUpdateTopic(subject.id, topic.id, (t) => {
                                                const next = Math.min(t.lecturesTotal, t.lecturesCount + 1);
                                                return {
                                                  ...t,
                                                  lecturesCount: next,
                                                  lecturesDone: next >= t.lecturesTotal && t.lecturesTotal > 0,
                                                  lastStudiedAt: new Date().toISOString(),
                                                };
                                              })
                                            }
                                            className="h-7 w-7 rounded-md border border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                          >
                                            <Plus className="w-3 h-3" />
                                          </button>
                                        </div>
                                        <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                                          <span>Total</span>
                                          <input
                                            type="number"
                                            min={1}
                                            max={100}
                                            value={topic.lecturesTotal}
                                            onChange={(e) =>
                                              onUpdateTopic(subject.id, topic.id, (t) => {
                                                const tot = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                                                return {
                                                  ...t,
                                                  lecturesTotal: tot,
                                                  lecturesCount: Math.min(t.lecturesCount, tot),
                                                };
                                              })
                                            }
                                            className="w-12 rounded border border-[var(--border-subtle)] bg-[var(--bg-input)] px-1.5 py-0.5 text-xs font-mono-num text-[var(--text-primary)]"
                                          />
                                        </label>
                                      </div>
                                    </div>

                                    {/* PYQs */}
                                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                                          PYQs
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdateTopic(subject.id, topic.id, (t) => {
                                              const nextDone = !t.pyqsDone;
                                              return {
                                                ...t,
                                                pyqsDone: nextDone,
                                                pyqsSolved: nextDone ? t.pyqsTotal : t.pyqsSolved,
                                                lastStudiedAt: new Date().toISOString(),
                                              };
                                            })
                                          }
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                            topic.pyqsDone
                                              ? 'bg-[var(--status-done-soft)] border-[var(--status-done)]/35 text-[var(--status-done)]'
                                              : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                          }`}
                                        >
                                          <Check className="w-3 h-3" />
                                          {topic.pyqsDone ? 'Completed' : 'Mark done'}
                                        </button>
                                      </div>

                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            aria-label={`Decrease PYQs solved for ${topic.title}`}
                                            onClick={() =>
                                              onUpdateTopic(subject.id, topic.id, (t) => {
                                                const next = Math.max(0, t.pyqsSolved - 1);
                                                return {
                                                  ...t,
                                                  pyqsSolved: next,
                                                  pyqsDone: next >= t.pyqsTotal && t.pyqsTotal > 0,
                                                };
                                              })
                                            }
                                            className="h-7 w-7 rounded-md border border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                          >
                                            <Minus className="w-3 h-3" />
                                          </button>
                                          <span className="font-mono-num text-sm text-[var(--text-primary)] min-w-[54px] text-center">
                                            {topic.pyqsSolved}/{topic.pyqsTotal}
                                          </span>
                                          <button
                                            type="button"
                                            aria-label={`Add 5 PYQs solved for ${topic.title}`}
                                            onClick={() =>
                                              onUpdateTopic(subject.id, topic.id, (t) => {
                                                const next = Math.min(t.pyqsTotal, t.pyqsSolved + 5);
                                                return {
                                                  ...t,
                                                  pyqsSolved: next,
                                                  pyqsDone: next >= t.pyqsTotal && t.pyqsTotal > 0,
                                                  lastStudiedAt: new Date().toISOString(),
                                                };
                                              })
                                            }
                                            className="h-7 px-2 rounded-md border border-[var(--border-subtle)] inline-flex items-center justify-center text-[11px] font-mono-num text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                          >
                                            +5
                                          </button>
                                        </div>
                                        <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                                          <span>Goal</span>
                                          <input
                                            type="number"
                                            min={1}
                                            max={500}
                                            value={topic.pyqsTotal}
                                            onChange={(e) =>
                                              onUpdateTopic(subject.id, topic.id, (t) => {
                                                const tot = Math.max(1, Math.min(500, Number(e.target.value) || 1));
                                                return {
                                                  ...t,
                                                  pyqsTotal: tot,
                                                  pyqsSolved: Math.min(t.pyqsSolved, tot),
                                                };
                                              })
                                            }
                                            className="w-12 rounded border border-[var(--border-subtle)] bg-[var(--bg-input)] px-1.5 py-0.5 text-xs font-mono-num text-[var(--text-primary)]"
                                          />
                                        </label>
                                      </div>
                                    </div>

                                    {/* Revision */}
                                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                                          Revision
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdateTopic(subject.id, topic.id, (t) => {
                                              const nextDone = !t.revisionDone;
                                              return {
                                                ...t,
                                                revisionDone: nextDone,
                                                revisionCount: nextDone
                                                  ? Math.max(1, t.revisionCount)
                                                  : t.revisionCount,
                                                lastStudiedAt: new Date().toISOString(),
                                              };
                                            })
                                          }
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                            topic.revisionDone
                                              ? 'bg-[var(--status-done-soft)] border-[var(--status-done)]/35 text-[var(--status-done)]'
                                              : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                          }`}
                                        >
                                          <Check className="w-3 h-3" />
                                          {topic.revisionDone ? 'Completed' : 'Mark done'}
                                        </button>
                                      </div>

                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                          {Array.from({ length: revisionCyclesTarget }).map((_, idx) => {
                                            const cycle = idx + 1;
                                            const active = topic.revisionCount >= cycle;
                                            return (
                                              <button
                                                key={cycle}
                                                type="button"
                                                onClick={() =>
                                                  onUpdateTopic(subject.id, topic.id, (t) => {
                                                    const nextCount = t.revisionCount === cycle ? cycle - 1 : cycle;
                                                    return {
                                                      ...t,
                                                      revisionCount: nextCount,
                                                      revisionDone: nextCount >= 1,
                                                      lastStudiedAt: new Date().toISOString(),
                                                    };
                                                  })
                                                }
                                                className={`px-2.5 py-1 rounded-md text-xs font-mono-num font-medium border transition-colors ${
                                                  active
                                                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                                                    : 'bg-[var(--bg-input)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                                }`}
                                              >
                                                R{cycle}
                                              </button>
                                            );
                                          })}
                                        </div>
                                        <span className="text-[11px] text-[var(--text-muted)] font-mono-num">
                                          {topic.revisionCount}/{revisionCyclesTarget} cycles
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Subtopics Checklist & Notes */}
                                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    <div className="lg:col-span-7 space-y-2.5">
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-[var(--text-secondary)]">
                                          Official subtopics ({subDone}/{topic.subtopics.length})
                                        </span>
                                      </div>
                                      <ul className="space-y-1.5">
                                        {topic.subtopics.map((st) => (
                                          <li
                                            key={st.id}
                                            className="flex items-center justify-between gap-2 group py-1"
                                          >
                                            <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                                              <input
                                                type="checkbox"
                                                checked={st.completed}
                                                onChange={() =>
                                                  onUpdateTopic(subject.id, topic.id, (t) => {
                                                    const nextSubs = t.subtopics.map((item) =>
                                                      item.id === st.id
                                                        ? { ...item, completed: !item.completed }
                                                        : item
                                                    );
                                                    const completedCount = nextSubs.filter(
                                                      (x) => x.completed
                                                    ).length;
                                                    return {
                                                      ...t,
                                                      subtopics: nextSubs,
                                                      lecturesCount: Math.max(
                                                        completedCount,
                                                        Math.min(t.lecturesCount, t.lecturesTotal)
                                                      ),
                                                      lastStudiedAt: new Date().toISOString(),
                                                    };
                                                  })
                                                }
                                                className="h-4 w-4 rounded accent-[var(--accent)] shrink-0"
                                              />
                                              <span
                                                className={`text-sm truncate ${
                                                  st.completed
                                                    ? 'text-[var(--text-muted)] line-through'
                                                    : 'text-[var(--text-primary)]'
                                                }`}
                                              >
                                                {st.title}
                                              </span>
                                            </label>
                                            <button
                                              type="button"
                                              aria-label={`Remove subtopic ${st.title}`}
                                              onClick={() =>
                                                onUpdateTopic(subject.id, topic.id, (t) => ({
                                                  ...t,
                                                  subtopics: t.subtopics.filter((item) => item.id !== st.id),
                                                }))
                                              }
                                              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 rounded text-[var(--text-muted)] hover:text-[var(--status-risk)] transition-opacity"
                                            >
                                              <X className="w-3.5 h-3.5" />
                                            </button>
                                          </li>
                                        ))}
                                      </ul>
                                      <div className="flex items-center gap-2 pt-1">
                                        <input
                                          type="text"
                                          value={subtopicInputs[topic.id] ?? ''}
                                          onChange={(e) =>
                                            setSubtopicInputs((prev) => ({
                                              ...prev,
                                              [topic.id]: e.target.value,
                                            }))
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              handleAddSubtopic(subject.id, topic.id);
                                            }
                                          }}
                                          placeholder="Add custom subtopic..."
                                          className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleAddSubtopic(subject.id, topic.id)}
                                          className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                                        >
                                          Add
                                        </button>
                                      </div>
                                    </div>

                                    <div className="lg:col-span-5 space-y-3">
                                      <label className="block">
                                        <span className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                          Study notes & key formulas
                                        </span>
                                        <textarea
                                          rows={3}
                                          value={topic.notes}
                                          onChange={(e) =>
                                            onUpdateTopic(subject.id, topic.id, (t) => ({
                                              ...t,
                                              notes: e.target.value,
                                            }))
                                          }
                                          placeholder="Write weak areas, formula reminders, or PYQ tricks..."
                                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-y"
                                        />
                                      </label>

                                      <div className="grid grid-cols-2 gap-3">
                                        <label className="block">
                                          <span className="block text-[11px] text-[var(--text-muted)] mb-1">
                                            Priority
                                          </span>
                                          <select
                                            value={topic.priority}
                                            onChange={(e) =>
                                              onUpdateTopic(subject.id, topic.id, (t) => ({
                                                ...t,
                                                priority: e.target.value as PriorityLevel,
                                              }))
                                            }
                                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                                          >
                                            <option value="high">High</option>
                                            <option value="medium">Medium</option>
                                            <option value="low">Low</option>
                                          </select>
                                        </label>

                                        <label className="block">
                                          <span className="block text-[11px] text-[var(--text-muted)] mb-1">
                                            Confidence (1–5)
                                          </span>
                                          <select
                                            value={topic.confidence}
                                            onChange={(e) =>
                                              onUpdateTopic(subject.id, topic.id, (t) => ({
                                                ...t,
                                                confidence: Number(e.target.value),
                                              }))
                                            }
                                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono-num text-[var(--text-primary)]"
                                          >
                                            <option value={1}>1 · Unfamiliar</option>
                                            <option value={2}>2 · Shaky</option>
                                            <option value={3}>3 · Moderate</option>
                                            <option value={4}>4 · Solid</option>
                                            <option value={5}>5 · Mastered</option>
                                          </select>
                                        </label>
                                      </div>

                                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                                        <button
                                          type="button"
                                          onClick={() => onStartFocusForTopic(subject.id, topic.id)}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-colors"
                                        >
                                          <Timer className="w-3.5 h-3.5" />
                                          Focus on topic
                                        </button>

                                        {confirmDeleteTopic === topic.id ? (
                                          <div className="flex items-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                onDeleteTopic(subject.id, topic.id);
                                                setConfirmDeleteTopic(null);
                                              }}
                                              className="px-2.5 py-1 rounded text-xs font-medium bg-[var(--status-risk)] text-white"
                                            >
                                              Confirm delete
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setConfirmDeleteTopic(null)}
                                              className="px-2 py-1 rounded text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                                            >
                                              Cancel
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteTopic(topic.id)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-muted)] hover:text-[var(--status-risk)] hover:bg-[var(--status-risk-soft)] transition-colors"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            Remove
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
