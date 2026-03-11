// ─────────────────────────────────────────────
// useSchemaPreview.ts
// Generates the live JSON schema and validation
// results from the current store state.
//
// Runs on every store change. Writes validation
// errors back to the store so components can
// react to error state without calling the
// validator themselves.
// ─────────────────────────────────────────────

import { useEffect, useMemo, useCallback } from "react";
import { useFlowStore } from "../store/flowstore";
import { generateSchema } from "../schema/schemaGenerator";
import { validateFlow } from "../schema/schemaValidator";
import type { FlowSchema, ValidationResult } from "../schema/types";

// ── Types ─────────────────────────────────────

export interface SchemaPreview {
  /** The generated schema object, or null if preconditions aren't met */
  schema: FlowSchema | null;

  /** Pretty-printed JSON string for display */
  jsonString: string;

  /** Full validation result */
  validation: ValidationResult;

  /** True if schema is valid and ready to export */
  isExportable: boolean;

  /** Copy JSON to clipboard */
  copyToClipboard: () => Promise<void>;

  /** Trigger a JSON file download */
  downloadJson: () => void;

  /** Whether the clipboard copy just succeeded (for UI feedback) */
  copySuccess: boolean;
}

// ── Hook ──────────────────────────────────────

export function useSchemaPreview(): SchemaPreview {
  const nodes = useFlowStore((s) => s.nodes);
  const edges = useFlowStore((s) => s.edges);
  const startNodeId = useFlowStore((s) => s.startNodeId);

  const [copySuccess, setCopySuccess] = useStateShim(false);

  // ── Schema generation ─────────────────────────
  const schema = useMemo(
    () => generateSchema(nodes, edges, startNodeId),
    [nodes, edges, startNodeId],
  );

  // ── Validation ────────────────────────────────
  const validation = useMemo(
    () => validateFlow(nodes, edges, startNodeId),
    [nodes, edges, startNodeId],
  );

  // ── Write errors back to store ────────────────
  // This is the only place validation errors enter the store.
  // Components read them via selectErrorsForNode / selectGlobalErrors.
  useEffect(() => {
    useFlowStore.setState({ validationErrors: validation.errors });
  }, [validation.errors]);

  // ── JSON string ───────────────────────────────
  const jsonString = useMemo(() => {
    if (!schema) {
      // Show a partial preview even when schema can't be exported yet
      return JSON.stringify(
        {
          start_node_id: startNodeId ?? "(not set)",
          nodes: nodes.map((n) => ({
            id: n.id,
            description: n.data.description || "(empty)",
            prompt: n.data.prompt || "(empty)",
            edges: edges
              .filter((e) => e.source === n.id)
              .map((e) => ({
                to_node_id: e.target,
                condition: e.data.condition || "(empty)",
              })),
          })),
        },
        null,
        2,
      );
    }
    return JSON.stringify(schema, null, 2);
  }, [schema, nodes, edges, startNodeId]);

  // ── Clipboard ─────────────────────────────────
  const copyToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      // Fallback for environments without clipboard API
      const textarea = document.createElement("textarea");
      textarea.value = jsonString;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  }, [jsonString, setCopySuccess]);

  // ── Download ──────────────────────────────────
  const downloadJson = useCallback(() => {
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "flow.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }, [jsonString]);

  return {
    schema,
    jsonString,
    validation,
    isExportable: validation.isValid && schema !== null,
    copyToClipboard,
    downloadJson,
    copySuccess,
  };
}

// ── Minimal useState shim ─────────────────────
// Avoids importing React directly so this file
// stays compatible if moved to a non-JSX context.
import { useState } from "react";
function useStateShim<T>(initial: T): [T, (v: T) => void] {
  return useState<T>(initial);
}
