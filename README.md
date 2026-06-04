# Gherkin Glow

Small VS Code extension that makes `.feature` files easier to scan by applying editor decorations to:

- section headers like `Feature:` and `Scenario:`
- step keywords like `Given`, `When`, and `Then`
- tags like `@smoke`
- comments, doc strings, and tables

## Run locally

1. Open this folder in VS Code.
2. Press `F5` to launch the extension host.
3. Open any `.feature` file in the new window.

## Notes

- This version uses runtime editor decorations, not a TextMate grammar.
- Highlighting can be toggled with `gherkinGlow.enabled`.
- Manual refresh command: `Gherkin Glow: Refresh Highlighting`
