// ─────────────────────────────────────────────
// JSONPreview.tsx
// Live JSON schema preview with syntax highlight,
// copy, download, and import functionality.
// ─────────────────────────────────────────────

import { useRef, useState } from "react";
import { useSchemaPreview } from "../../hooks/useSchemaPreview";
import { useFlowStore } from "../../store/flowstore";
import { parseSchema } from "../../schema/schemaGenerator";
import type { FlowSchema } from "../../schema/types";

export default function JSONPreview() {
  const {
    jsonString,
    validation,
    isExportable,
    copyToClipboard,
    downloadJson,
    copySuccess,
  } = useSchemaPreview();

  const importFlow = useFlowStore((s) => s.importFlow);
  const globalErrors = validation.errors["__global__"] ?? [];

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // ── Import handler ────────────────────────────
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const raw = ev.target?.result as string;
        const schema = JSON.parse(raw) as FlowSchema;

        if (!schema.nodes || !schema.start_node_id) {
          throw new Error("Invalid schema: missing nodes or start_node_id.");
        }

        const { nodes, edges, startNodeId } = parseSchema(schema);
        importFlow(nodes, edges, startNodeId);
      } catch (err) {
        setImportError(
          err instanceof Error ? err.message : "Failed to parse JSON.",
        );
      }
    };
    reader.readAsText(file);

    // Reset so the same file can be re-imported
    e.target.value = "";
  };

  // ── Syntax highlight (manual, no lib needed) ──
  const highlighted = highlightJson(jsonString);

  return (
    <aside className="json-panel">
      {/* ── Header ── */}
      <div className="json-panel__header">
        <span className="json-panel__title">JSON PREVIEW</span>
        <div className="json-panel__status">
          {isExportable ? (
            <span className="status-dot status-dot--ok">Valid</span>
          ) : (
            <span className="status-dot status-dot--err">
              {
                Object.values(validation.errors)
                  .flat()
                  .filter((e) => e.severity === "error").length
              }{" "}
              error
              {Object.values(validation.errors)
                .flat()
                .filter((e) => e.severity === "error").length !== 1
                ? "s"
                : ""}
            </span>
          )}
        </div>
      </div>

      {/* ── Global errors / warnings ── */}
      {globalErrors.length > 0 && (
        <div className="json-panel__alerts">
          {globalErrors.map((e, i) => (
            <div key={i} className={`alert alert--${e.severity}`}>
              {e.message}
            </div>
          ))}
        </div>
      )}

      {/* ── Code block ── */}
      <div className="json-panel__code-wrap">
        <pre
          className="json-panel__code"
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      </div>

      {/* ── Actions ── */}
      <div className="json-panel__actions">
        <button
          className="btn btn--ghost btn--sm"
          onClick={copyToClipboard}
          title="Copy JSON"
        >
          {copySuccess ? "✓ Copied" : "Copy"}
        </button>

        <button
          className={`btn btn--sm ${isExportable ? "btn--accent" : "btn--ghost"}`}
          onClick={downloadJson}
          disabled={!isExportable}
          title={
            isExportable
              ? "Download flow.json"
              : "Fix errors before downloading"
          }
        >
          Download
        </button>

        <button
          className="btn btn--ghost btn--sm"
          onClick={() => fileInputRef.current?.click()}
          title="Import JSON"
        >
          Import
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="visually-hidden"
          onChange={handleImport}
        />
      </div>

      {importError && (
        <div className="alert alert--error json-panel__import-error">
          {importError}
        </div>
      )}
    </aside>
  );
}

// ── Syntax highlighter ─────────────────────────
// Lightweight manual highlighter — no dependencies.
function highlightJson(json: string): string {
  return json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = "json-num";
        if (/^"/.test(match)) {
          cls = /:$/.test(match) ? "json-key" : "json-str";
        } else if (/true|false/.test(match)) {
          cls = "json-bool";
        } else if (/null/.test(match)) {
          cls = "json-null";
        }
        return `<span class="${cls}">${match}</span>`;
      },
    );
}
