import { briefFor, editNote, initialNotes, isNote, readNotes, summarize, toggleNote, visibleNotes } from './board.mjs';

const key = 'shiftrelay.notes.v1';
const byId = id => document.getElementById(id);
const feedback = byId('status');
const notesList = byId('notes');
const priorityFilter = byId('priority-filter');
const editDialog = byId('edit-dialog');
const editForm = byId('edit-form');
const editFeedback = byId('edit-status');
let editingId = null;
const pills = [...document.querySelectorAll('[data-filter]')];
const timeLabel = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
let statusFilter = 'open';
let storageWarning = '';
let notes;
try {
  notes = readNotes(localStorage.getItem(key));
  if (notes === null) {
    notes = initialNotes.map(note => ({...note}));
    storageWarning = 'Saved notes could not be read. Showing the sample board until you make a change.';
  }
} catch {
  notes = initialNotes.map(note => ({...note}));
  storageWarning = 'Browser storage is unavailable. Changes may be lost when you leave this page.';
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(notes));
    storageWarning = '';
  } catch {
    storageWarning = 'Browser storage is unavailable. Changes may be lost when you leave this page.';
  }
}

function message(text) {
  feedback.textContent = [text, storageWarning].filter(Boolean).join(' ');
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function render() {
  const stats = summarize(notes);
  for (const [name, value] of Object.entries(stats)) byId(name + '-count').textContent = value;
  for (const button of pills) button.setAttribute('aria-pressed', String(button.dataset.filter === statusFilter));
  const shown = visibleNotes(notes, statusFilter, priorityFilter.value);
  byId('empty').hidden = shown.length > 0;
  notesList.replaceChildren(...shown.map(note => {
    const card = element('li', 'note');
    const head = element('div', 'note-head');
    const priority = element('span', 'priority priority-' + note.priority, note.priority);
    const time = element('time', 'time', timeLabel.format(new Date(note.created)));
    time.dateTime = note.created;
    head.append(priority, time);
    const title = element('h3', '', note.title);
    const details = element('p', 'note-detail', note.details);
    const button = element('button', 'note-button', note.done ? '↶ Reopen' : '✓ Mark done');
    button.type = 'button';
    button.dataset.noteId = note.id;
    button.setAttribute('aria-label', (note.done ? 'Reopen ' : 'Mark done: ') + note.title);
    button.dataset.action = 'toggle';
    const edit = element('button', 'note-button', 'Edit');
    edit.type = 'button';
    edit.dataset.noteId = note.id;
    edit.dataset.action = 'edit';
    edit.setAttribute('aria-label', 'Edit: ' + note.title);
    const actions = element('div', 'note-actions');
    actions.append(button, edit);
    note.done && card.classList.add('completed');
    card.append(head, title, details, actions);
    return card;
  }));
}

pills.forEach(button => button.addEventListener('click', () => {
  statusFilter = button.dataset.filter;
  render();
  message(`Showing ${notesList.children.length} ${statusFilter === 'all' ? '' : statusFilter + ' '}notes.`);
}));
priorityFilter.addEventListener('change', () => { render(); message(`Showing ${notesList.children.length} notes.`); });

byId('note-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const note = {id: crypto.randomUUID(), title: data.get('title').trim(), details: data.get('details').trim(),
    priority: data.get('priority'), done: false, created: new Date().toISOString()};
  if (!isNote(note)) {
    message('Enter both a title and a next action using the available character limits.');
    byId(!note.title ? 'title' : 'details').focus();
    return;
  }
  notes = [note, ...notes];
  statusFilter = 'open';
  priorityFilter.value = 'all';
  save();
  form.reset();
  render();
  byId('title').focus();
  message('Added “' + note.title + '” to the open queue.');
});

notesList.addEventListener('click', event => {
  const button = event.target.closest('button[data-note-id]');
  if (!button) return;
  const note = notes.find(value => value.id === button.dataset.noteId);
  if (!note) return;
  if (button.dataset.action === 'edit') {
    editingId = note.id;
    byId('edit-title').value = note.title;
    byId('edit-details').value = note.details;
    byId('edit-priority').value = note.priority;
    editFeedback.textContent = '';
    editDialog.showModal();
    return;
  }
  const oldIndex = [...notesList.querySelectorAll('[data-action="toggle"]')].indexOf(button);
  notes = toggleNote(notes, note.id);
  save();
  render();
  const controls = [...notesList.querySelectorAll('[data-action="toggle"]')];
  const next = controls.find(value => value.dataset.noteId === note.id) ??
    controls[Math.min(oldIndex, controls.length - 1)] ?? pills.find(value => value.dataset.filter === statusFilter);
  next?.focus();
  message('“' + note.title + '” ' + (note.done ? 'reopened.' : 'marked done.'));
});

byId('cancel-edit').addEventListener('click', () => editDialog.close());
editDialog.addEventListener('close', () => {
  const editButtons = [...notesList.querySelectorAll('[data-action="edit"]')];
  const trigger = editButtons.find(button => button.dataset.noteId === editingId);
  // A new priority can move the note out of the current filter.
  (trigger ?? priorityFilter).focus();
  editingId = null;
});
editForm.addEventListener('submit', event => {
  event.preventDefault();
  const draft = Object.fromEntries(new FormData(editForm));
  const updated = editNote(notes, editingId, draft);
  if (!updated) {
    editFeedback.textContent = 'Enter both a title and a next action.';
    byId(!draft.title.trim() ? 'edit-title' : 'edit-details').focus();
    return;
  }
  notes = updated;
  save();
  render();
  editDialog.close();
  message('Saved changes to “' + draft.title.trim() + '”.');
});

const brief = byId('brief-dialog');
byId('brief-button').addEventListener('click', () => {
  byId('brief-text').value = briefFor(notes);
  byId('copy-status').textContent = '';
  brief.showModal();
});
byId('close-brief').addEventListener('click', () => brief.close());
brief.addEventListener('close', () => byId('brief-button').focus());
byId('copy-brief').addEventListener('click', async () => {
  const field = byId('brief-text');
  try {
    await navigator.clipboard.writeText(field.value);
    byId('copy-status').textContent = 'Copied to clipboard.';
  } catch {
    field.focus();
    field.select();
    byId('copy-status').textContent = 'Brief selected. Copy it using your clipboard shortcut.';
  }
});

render();
message('');
