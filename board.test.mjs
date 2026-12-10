import test from 'node:test';
import assert from 'node:assert/strict';
import { briefFor, editNote, initialNotes, isNote, readNotes, summarize, toggleNote, visibleNotes } from './board.mjs';

test('example board: 3 open, including 1 high priority, and 1 done', () => {
  assert.deepEqual(summarize(initialNotes), {open: 3, high: 1, done: 1});
});
test('filtering is stable and does not mutate the original board', () => {
  assert.deepEqual(visibleNotes(initialNotes, 'open', 'high').map(note => note.id), ['demo-1']);
  assert.deepEqual(visibleNotes(initialNotes, 'done').map(note => note.id), ['demo-4']);
  assert.equal(initialNotes.length, 4);
});
test('completion and reopening are immutable and update the open count', () => {
  const done = toggleNote(initialNotes, 'demo-1');
  assert.equal(initialNotes[0].done, false);
  assert.deepEqual(summarize(done), {open: 2, high: 0, done: 2});
  assert.deepEqual(toggleNote(done, 'demo-1'), initialNotes);
});
test('empty and malformed storage are distinguished', () => {
  assert.deepEqual(readNotes(null), initialNotes);
  assert.deepEqual(readNotes('[]'), []);
  assert.equal(readNotes('{broken'), null);
  assert.equal(readNotes(JSON.stringify([initialNotes[0], initialNotes[0]])), null);
});
test('note validation rejects blank strings, unknown priorities and invalid dates', () => {
  assert.equal(isNote({...initialNotes[0], title: '  '}), false);
  assert.equal(isNote({...initialNotes[0], priority: '__proto__'}), false);
  assert.equal(isNote({...initialNotes[0], created: 'not a date'}), false);
});
test('the brief excludes completed items and puts high priority first', () => {
  const brief = briefFor(initialNotes);
  assert.ok(brief.indexOf('[HIGH]') < brief.indexOf('[NORMAL]'));
  assert.doesNotMatch(brief, /Print checklist/);
  assert.match(briefFor([]), /No open follow-ups/);
});

test('editing only updates the title, next action and priority', () => {
  const original = initialNotes[3];
  const updated = editNote(initialNotes, original.id,
    {title: ' New checklist ', details: ' Print two copies ', priority: 'high'});
  assert.deepEqual(updated[3], {...original, title: 'New checklist', details: 'Print two copies', priority: 'high'});
  assert.equal(initialNotes[3], original);
  assert.equal(updated[0], initialNotes[0]);
  assert.deepEqual(readNotes(JSON.stringify(updated)), updated);
});

test('editing rejects missing notes, blank text and invalid priorities', () => {
  const draft = {title: 'New title', details: 'New action', priority: 'high'};
  assert.equal(editNote(initialNotes, 'missing', draft), null);
  assert.equal(editNote(initialNotes, 'demo-1', {...draft, details: '   '}), null);
  assert.equal(editNote(initialNotes, 'demo-1', {...draft, priority: 'urgent'}), null);
});
