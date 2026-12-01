# Swipe File: keeping the two copies in step

There are two copies of Swipe File:

- **claude.ai copy** (Billy's private tool, stores real clips): https://claude.ai/artifact/AeTCz2svz2wRb547CLi343
  Its source is `claude-artifact.html` in this folder.
- **Website demo**: `tools/swipe-file/index.html`. Don't edit it by hand: it is built from `claude-artifact.html` + `demo.js`.

## Files

- `claude-artifact.html`: the page published to claude.ai. Has `tools/tools.css` pasted in between the `TOOLS.CSS START/END` markers.
- `demo.js`: the demo's local storage (localStorage + IndexedDB, same API as claude.ai's `db`/`assets`) and the sample clips for fictional brands.
- `build.py`: makes the website demo. Wraps the tool in the site shell, links `../tools.css` instead of the pasted copy, prefixes class names that clash with `site.css` (`sf-`), swaps in `demo.js`.
- `sync_tools_css.py`: pastes the current `tools/tools.css` into `claude-artifact.html`.

## Making a change (run from the repo root)

1. If the claude.ai copy was changed in claude.ai, save its latest version over `claude-artifact.html` first.
2. Edit `claude-artifact.html` (tool changes) or `tools/tools.css` (shared control changes).
3. `python3 dev/swipe-file/sync_tools_css.py`, then publish `claude-artifact.html` to the claude.ai artifact.
4. `python3 dev/swipe-file/build.py` to rebuild `tools/swipe-file/index.html`, then check it at http://localhost:8000/tools/swipe-file/

`build.py` stops with an error if something it expects to replace has changed. Update the matching line in `build.py` when that happens.
