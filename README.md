# ShiftRelay

A handover board for shift leads. At the end of a shift, leave the next team concrete actions, then filter, resolve and share only the notes that still need attention.

![ShiftRelay board showing a priority-sorted queue of fictional handover notes](shiftrelay-preview.webp)

## Try it

No dependencies, build step or service account. Serve the repository directory, then open [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000
```

1. Add a high-priority note such as **Check the spare scanner** with a short next action.
2. Filter by priority, mark it done, then find and reopen it under **Done**.
3. Use **View brief** to copy the open actions as plain text.

The workspace starts with fictional notes. Updates are stored in the current browser only. There is no shared workspace, server, login, or sync. Treat this as a portfolio demo and avoid entering staff or customer details.

## Implementation notes

- Semantic HTML, responsive CSS, and ES modules. No libraries.
- The status/priority filters, counting, storage validation and plain-text brief are separate from DOM rendering in `board.mjs`.
- Filter controls and note actions work with a keyboard. After closing a note, focus moves to the next available action; a status region announces changes.
- Clipboard access is optional: if blocked, the brief is selected for manual copying.

Run the model tests with Node.js 20+:

```sh
node --test board.test.mjs
```

A smoke test also exercised the real page: adding a note, filtering, completion and reopening, persistence after reload, copying a brief, keyboard dismissal, and layout at 390 px.
