# legacy/: retired features, kept (never deleted)

The project never deletes a feature, a lesson or a translation (CLAUDE.md). What the app no longer uses moves here. Nothing in this
folder is built into a copy of the app or run by `./check.sh`.

| What | Files | Retired | Replaced by |
|---|---|---|---|
| The Cessna 172 3D-only dialog and its separate «Cessna 172» button (`#c7Btn`): a small procedural model with its own renderer, opened over the page | `src/js/191-x_c172_dialog.js`, `src/c172_dialog.css`, `tests/c172_dialog_test.js` | A8, 2026-12 | The Cessna 172 as the fourth aircraft of the app: the «172» button of the selector, the v2 model with its 100 named parts in the app's own viewer (`src/js/186g`-`186j`), tested by `tests/c172_test.js` and `tests/c172_app_test.js` |

## Restoring the Cessna dialog

1. Copy `legacy/src/js/191-x_c172_dialog.js` to `src/js/` and add `js/191-x_c172_dialog.js` after `js/191-x_c172.js` in `src/manifest.txt`
   (`c7Where()` stays in `src/js/191-x_c172.js`).
2. Put the rules of `legacy/src/c172_dialog.css` back at the end of the `<style>` block of `src/app.html`.
3. `./build.sh && node legacy/tests/c172_dialog_test.js`.

The dialog's caption shows a span and a length typed by hand («11.00 م · 8.28 م»), with no `content/facts` key behind them. Do not bring
those figures back into a page: numbers come only from `content/facts`.
