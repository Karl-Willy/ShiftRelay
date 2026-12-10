const priorities = {high: 0, normal: 1, low: 2};

export const initialNotes = [
  {id: 'demo-1', title: 'Receiving bay sensor alert', details: 'Check the receiving bay sensor after opening. If it still reads offline, log a maintenance ticket.', priority: 'high', done: false, created: '2026-12-08T16:20:00Z'},
  {id: 'demo-2', title: 'Recount reserve labels', details: 'Recount the spare label rolls in aisle B and update the supply sheet before the next order.', priority: 'normal', done: false, created: '2026-12-08T15:10:00Z'},
  {id: 'demo-3', title: 'Return cart to storage', details: 'Move the spare stock cart from the loading area back to the equipment alcove.', priority: 'low', done: false, created: '2026-12-08T14:45:00Z'},
  {id: 'demo-4', title: 'Print checklist for opening', details: 'Opening checklist is on the noticeboard.', priority: 'normal', done: true, created: '2026-12-08T13:00:00Z'},
];

export function isNote(note) {
  return !!note && typeof note.id === 'string' && typeof note.title === 'string' &&
    note.title.trim().length > 0 && note.title.length <= 80 &&
    typeof note.details === 'string' && note.details.trim().length > 0 &&
    note.details.length <= 360 && Object.hasOwn(priorities, note.priority) &&
    typeof note.done === 'boolean' && typeof note.created === 'string' &&
    Number.isFinite(Date.parse(note.created));
}

export function readNotes(raw) {
  if (raw === null) return initialNotes.map(note => ({...note}));
  try {
    const notes = JSON.parse(raw);
    if (!Array.isArray(notes) || !notes.every(isNote) ||
        new Set(notes.map(note => note.id)).size !== notes.length) return null;
    return notes;
  } catch { return null; }
}

export function summarize(notes) {
  return notes.reduce((counts, note) => {
    if (note.done) counts.done++;
    else {
      counts.open++;
      if (note.priority === 'high') counts.high++;
    }
    return counts;
  }, {open: 0, high: 0, done: 0});
}

export function visibleNotes(notes, status = 'all', priority = 'all') {
  return notes.filter(note => (status === 'all' || note.done === (status === 'done')) &&
    (priority === 'all' || note.priority === priority))
    .sort((a, b) => Number(a.done) - Number(b.done) ||
       priorities[a.priority] - priorities[b.priority] || Date.parse(b.created) - Date.parse(a.created));
}

export function toggleNote(notes, id) {
  return notes.map(note => note.id === id ? {...note, done: !note.done} : note);
}

export function editNote(notes, id, {title, details, priority}) {
  const current = notes.find(note => note.id === id);
  if (!current) return null;
  // Editing the handover text shouldn't reopen the note or reset its place in the queue.
  const edited = {...current, title: title.trim(), details: details.trim(), priority};
  if (!isNote(edited)) return null;
  return notes.map(note => note.id === id ? edited : note);
}

export function briefFor(notes) {
  const open = visibleNotes(notes, 'open');
  if (!open.length) return 'Shift handover\n\nNo open follow-ups.';
  return ['Shift handover', open.map(note =>
    `[${note.priority.toUpperCase()}] ${note.title}\nNext: ${note.details}`
  ).join('\n\n')].join('\n\n');
}
