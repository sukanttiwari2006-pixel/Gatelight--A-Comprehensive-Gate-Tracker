import type { TrackerState } from '../types/tracker';
import { buildSyllabusCsv, formatDuration, getOverallStats, getSubjectStats, getTotalMinutes } from './trackerLogic';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'gatelight';
}

export function exportJsonBackup(state: TrackerState): void {
  const datePart = new Date().toISOString().slice(0, 10);
  const filename = `${slugify(state.exam.examLabel)}-backup-${datePart}.json`;
  triggerDownload(filename, JSON.stringify(state, null, 2), 'application/json');
}

export function exportSyllabusCsv(state: TrackerState): void {
  const datePart = new Date().toISOString().slice(0, 10);
  const filename = `${slugify(state.exam.examLabel)}-syllabus-${datePart}.csv`;
  triggerDownload(filename, buildSyllabusCsv(state), 'text/csv;charset=utf-8;');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportOfflineHtmlSnapshot(state: TrackerState): void {
  const stats = getOverallStats(state.subjects, state.preferences.progressWeights);
  const totalMins = getTotalMinutes(state.sessions);
  const datePart = new Date().toISOString().slice(0, 10);

  const subjectRows = state.subjects
    .map((subj) => {
      const s = getSubjectStats(subj, state.preferences.progressWeights);
      const topicItems = subj.topics
        .map(
          (t) => `
          <tr>
            <td>${escapeHtml(t.title)}</td>
            <td>${t.lecturesDone ? 'Done' : `${t.lecturesCount}/${t.lecturesTotal}`}</td>
            <td>${t.pyqsDone ? 'Done' : `${t.pyqsSolved}/${t.pyqsTotal}`}</td>
            <td>${t.revisionDone ? `Done (R${t.revisionCount})` : `R${t.revisionCount}`}</td>
            <td style="color:#94a3b8">${escapeHtml(t.notes || '—')}</td>
          </tr>`
        )
        .join('');
      return `
        <section style="margin-bottom:28px;border:1px solid #1f2837;border-radius:12px;padding:18px;background:#11161f">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
            <h2 style="margin:0;font-size:17px">${escapeHtml(subj.code)} · ${escapeHtml(subj.title)}</h2>
            <span style="font-family:monospace;color:#4e8df5">${s.overallPercent}% complete · ~${subj.weightage} marks</span>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead>
              <tr style="text-align:left;color:#8a96a8;border-bottom:1px solid #1f2837">
                <th style="padding:8px 6px">Topic</th>
                <th style="padding:8px 6px">Lectures</th>
                <th style="padding:8px 6px">PYQs</th>
                <th style="padding:8px 6px">Revision</th>
                <th style="padding:8px 6px">Notes</th>
              </tr>
            </thead>
            <tbody>${topicItems}</tbody>
          </table>
        </section>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(state.exam.examLabel)} — Offline Syllabus Snapshot</title>
  <style>
    body{margin:0;padding:36px;background:#0a0d12;color:#eef2f7;font-family:"Segoe UI",system-ui,sans-serif;line-height:1.5}
    .wrap{max-width:1080px;margin:0 auto}
    td{padding:8px 6px;border-bottom:1px solid #1a2230;vertical-align:top}
  </style>
</head>
<body>
  <div class="wrap">
    <header style="margin-bottom:28px;border-bottom:1px solid #1f2837;padding-bottom:18px">
      <h1 style="margin:0 0 6px">${escapeHtml(state.exam.examLabel)} · ${escapeHtml(state.exam.branchName)}</h1>
      <p style="margin:0;color:#9eaab9">Snapshot saved ${datePart} · Overall ${stats.overallPercent}% · Weighted ${stats.weightedPercent}% · Study time ${formatDuration(totalMins)} · Target ${escapeHtml(state.exam.targetDate)}</p>
    </header>
    ${subjectRows}
  </div>
</body>
</html>`;

  triggerDownload(`${slugify(state.exam.examLabel)}-snapshot-${datePart}.html`, html, 'text/html;charset=utf-8;');
}
