// ─────────────────────────────────────────────
// schemaValidator.ts
// Validates FlowNode[] + FlowEdge[] state.
// Returns a ValidationErrorMap keyed by node id.
// "__global__" key holds flow-level messages.
//
// Pure function — no store imports, no React.
// ─────────────────────────────────────────────

import type {
  FlowNode,
  FlowEdge,
  ValidationErrorMap,
  ValidationMessage,
  ValidationResult,
} from "./types";

import {
  findDisconnectedNodes,
  findDanglingEdgeTargets,
  findDuplicateIds,
} from "./graphUtils";

// ── Main Validator ────────────────────────────

export function validateFlow(
  nodes: FlowNode[],
  edges: FlowEdge[],
  startNodeId: string | null,
): ValidationResult {
  const errors: ValidationErrorMap = {};

  function addNodeError(
    nodeId: string,
    message: string,
    field: ValidationMessage["field"],
    severity: ValidationMessage["severity"] = "error",
  ) {
    if (!errors[nodeId]) errors[nodeId] = [];
    errors[nodeId].push({ severity, message, field });
  }

  function addGlobalError(
    message: string,
    field: ValidationMessage["field"],
    severity: ValidationMessage["severity"] = "error",
  ) {
    addNodeError("__global__", message, field, severity);
  }

  const nodeIds = nodes.map((n) => n.id);
  const graphEdges = edges.map((e) => ({ source: e.source, target: e.target }));

  // ── 1. Empty canvas ──────────────────────────
  if (nodes.length === 0) {
    addGlobalError("Add at least one node to build a flow.", "graph");
    return { isValid: false, errors };
  }

  // ── 2. Start node ────────────────────────────
  if (!startNodeId) {
    addGlobalError("A start node must be set.", "startNode");
  } else if (!nodeIds.includes(startNodeId)) {
    addGlobalError(
      `Start node "${startNodeId}" does not exist in the flow.`,
      "startNode",
    );
  }

  // ── 3. Duplicate node IDs ────────────────────
  const duplicates = findDuplicateIds(nodeIds);
  for (const dupId of duplicates) {
    addNodeError(dupId, `Node ID "${dupId}" is used more than once.`, "id");
  }

  // ── 4. Per-node field validation ─────────────
  for (const node of nodes) {
    const { id, data } = node;

    // 4a. ID must not be empty
    if (!id || id.trim() === "") {
      addNodeError(id, "Node ID cannot be empty.", "id");
    }

    // 4b. ID must not contain spaces or special chars
    if (id && !/^[a-zA-Z0-9_-]+$/.test(id)) {
      addNodeError(
        id,
        "Node ID may only contain letters, numbers, underscores, and hyphens.",
        "id",
      );
    }

    // 4c. Description is required
    if (!data.description || data.description.trim() === "") {
      addNodeError(id, "Description is required.", "description");
    }

    // 4d. Prompt is required
    if (!data.prompt || data.prompt.trim() === "") {
      addNodeError(id, "Prompt is required.", "prompt");
    }
  }

  // ── 5. Edge validation ───────────────────────
  const edgeConditionsSeen = new Set<string>();

  for (const edge of edges) {
    const { source, data } = edge;
    const dedupKey = `${source}::${data.condition}`;

    // 5a. Condition text is required
    if (!data.condition || data.condition.trim() === "") {
      addNodeError(
        source,
        `An outgoing edge from "${source}" has no condition text.`,
        "edges",
      );
    }

    // 5b. Duplicate condition text from the same source node
    if (data.condition && edgeConditionsSeen.has(dedupKey)) {
      addNodeError(
        source,
        `Duplicate condition "${data.condition}" on node "${source}".`,
        "edges",
      );
    }
    edgeConditionsSeen.add(dedupKey);
  }

  // ── 6. Dangling edge targets ─────────────────
  const dangling = findDanglingEdgeTargets(nodeIds, graphEdges);
  for (const { edgeSource, missingTarget } of dangling) {
    addNodeError(
      edgeSource,
      `Edge points to "${missingTarget}" which does not exist.`,
      "edges",
    );
  }

  // ── 7. Disconnected nodes (warning) ──────────
  if (startNodeId && nodeIds.includes(startNodeId)) {
    const disconnected = findDisconnectedNodes(
      nodeIds,
      graphEdges,
      startNodeId,
    );
    for (const nodeId of disconnected) {
      addNodeError(
        nodeId,
        `Node "${nodeId}" is not reachable from the start node.`,
        "graph",
        "warning",
      );
    }
  }

  // ── Result ────────────────────────────────────
  const hasErrors = Object.values(errors).some((msgs) =>
    msgs.some((m) => m.severity === "error"),
  );

  // Write hasErrors flag back onto node data shape
  // (store should consume this to mark nodes visually)
  const nodeErrorFlags: Record<string, boolean> = {};
  for (const node of nodes) {
    const msgs = errors[node.id] ?? [];
    nodeErrorFlags[node.id] = msgs.some((m) => m.severity === "error");
  }

  return {
    isValid: !hasErrors,
    errors,
  };
}

// ── Field-level helper ────────────────────────

/**
 * Returns error messages for a specific node and field.
 * Used by sidebar inputs to show inline errors.
 */
export function getFieldErrors(
  errors: ValidationErrorMap,
  nodeId: string,
  field: ValidationMessage["field"],
): string[] {
  return (errors[nodeId] ?? [])
    .filter((m) => m.field === field)
    .map((m) => m.message);
}

/**
 * Returns true if a specific node + field has any errors.
 */
export function hasFieldError(
  errors: ValidationErrorMap,
  nodeId: string,
  field: ValidationMessage["field"],
): boolean {
  return getFieldErrors(errors, nodeId, field).length > 0;
}
