"use strict";

const vscode = require("vscode");

const FEATURE_HEADER = /^\s*(Feature|Background|Rule|Scenario Outline|Scenario|Examples)\s*:/i;
const STEP_KEYWORD = /^\s*(Given|When|Then|And|But)\b/i;
const TAG = /(^|\s)(@\S+)/g;
const DOCSTRING = /^\s*(""")/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const COMMENT = /^\s*#/;

function createDecorationTypes() {
  return {
    featureHeader: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("terminal.ansiYellow"),
      fontWeight: "700"
    }),
    sectionName: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("editor.foreground"),
      fontWeight: "600"
    }),
    stepKeyword: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("terminal.ansiGreen"),
      fontWeight: "700"
    }),
    stepText: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("editor.foreground")
    }),
    tag: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("terminal.ansiMagenta"),
      fontWeight: "700"
    }),
    comment: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("descriptionForeground"),
      fontStyle: "italic"
    }),
    docstring: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("terminal.ansiCyan")
    }),
    tablePipe: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("terminal.ansiBlue"),
      fontWeight: "700"
    }),
    tableText: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor("editor.foreground")
    })
  };
}

function disposeDecorationTypes(decorationTypes) {
  Object.values(decorationTypes).forEach((decorationType) => decorationType.dispose());
}

function isFeatureDocument(document) {
  return document.languageId === "gherkin" || document.fileName.endsWith(".feature");
}

function refreshEditor(editor, decorationTypes, enabled) {
  if (!editor || !isFeatureDocument(editor.document)) {
    return;
  }

  if (!enabled) {
    Object.values(decorationTypes).forEach((decorationType) => {
      editor.setDecorations(decorationType, []);
    });
    return;
  }

  const ranges = {
    featureHeader: [],
    sectionName: [],
    stepKeyword: [],
    stepText: [],
    tag: [],
    comment: [],
    docstring: [],
    tablePipe: [],
    tableText: []
  };

  let inDocstring = false;

  for (let lineIndex = 0; lineIndex < editor.document.lineCount; lineIndex += 1) {
    const line = editor.document.lineAt(lineIndex);
    const text = line.text;

    if (DOCSTRING.test(text)) {
      inDocstring = !inDocstring;
      ranges.docstring.push(line.range);
      continue;
    }

    if (inDocstring) {
      ranges.docstring.push(line.range);
      continue;
    }

    if (COMMENT.test(text)) {
      ranges.comment.push(line.range);
      continue;
    }

    let tagMatch;
    while ((tagMatch = TAG.exec(text)) !== null) {
      const start = line.range.start.translate(0, tagMatch.index + tagMatch[1].length);
      const end = start.translate(0, tagMatch[2].length);
      ranges.tag.push(new vscode.Range(start, end));
    }
    TAG.lastIndex = 0;

    const headerMatch = text.match(FEATURE_HEADER);
    if (headerMatch) {
      const colonIndex = text.indexOf(":");
      const keywordStart = text.indexOf(headerMatch[1]);
      const keywordEnd = keywordStart + headerMatch[1].length + 1;
      const keywordRange = new vscode.Range(lineIndex, keywordStart, lineIndex, keywordEnd);
      ranges.featureHeader.push(keywordRange);

      if (colonIndex + 1 < text.length) {
        ranges.sectionName.push(
          new vscode.Range(lineIndex, colonIndex + 1, lineIndex, text.length)
        );
      }
      continue;
    }

    const stepMatch = text.match(STEP_KEYWORD);
    if (stepMatch) {
      const start = text.indexOf(stepMatch[1]);
      const end = start + stepMatch[1].length;
      ranges.stepKeyword.push(new vscode.Range(lineIndex, start, lineIndex, end));

      if (end < text.length) {
        ranges.stepText.push(new vscode.Range(lineIndex, end, lineIndex, text.length));
      }
      continue;
    }

    if (TABLE_ROW.test(text)) {
      for (let column = 0; column < text.length; column += 1) {
        if (text[column] === "|") {
          ranges.tablePipe.push(new vscode.Range(lineIndex, column, lineIndex, column + 1));
        }
      }
      ranges.tableText.push(line.range);
    }
  }

  Object.entries(ranges).forEach(([key, value]) => {
    editor.setDecorations(decorationTypes[key], value);
  });
}

function refreshVisibleEditors(decorationTypes) {
  const enabled = vscode.workspace.getConfiguration("gherkinGlow").get("enabled", true);
  vscode.window.visibleTextEditors.forEach((editor) => refreshEditor(editor, decorationTypes, enabled));
}

function activate(context) {
  const decorationTypes = createDecorationTypes();

  const refresh = (editor) => refreshEditor(
    editor,
    decorationTypes,
    vscode.workspace.getConfiguration("gherkinGlow").get("enabled", true)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("gherkinGlow.refresh", () => {
      refreshVisibleEditors(decorationTypes);
    })
  );

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => refresh(editor)),
    vscode.window.onDidChangeVisibleTextEditors(() => refreshVisibleEditors(decorationTypes)),
    vscode.workspace.onDidChangeTextDocument((event) => {
      const editor = vscode.window.visibleTextEditors.find(
        (visibleEditor) => visibleEditor.document === event.document
      );
      refresh(editor);
    }),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("gherkinGlow")) {
        refreshVisibleEditors(decorationTypes);
      }
    }),
    {
      dispose: () => disposeDecorationTypes(decorationTypes)
    }
  );

  refreshVisibleEditors(decorationTypes);
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};
