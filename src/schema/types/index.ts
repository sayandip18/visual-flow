// ─────────────────────────────────────────────
// Flow Types
// Internal state — what lives in the Zustand store
// and gets passed to React Flow components
// ─────────────────────────────────────────────

// ── Edge ────────────────────────────────────

/** Business data stored on each edge */
export interface EdgeData {
  condition: string;
  parameters: Record<string, string>;
}

/** Full edge record kept in the store */
export interface FlowEdge {
  /** Matches React Flow's edge id */
  id: string;
  source: string; // source node id
  target: string; // target node id
  data: EdgeData;
}

// ── Node ────────────────────────────────────

/** Business data stored on each node */
export interface NodeData {
  label: string; // display name / id shown on canvas
  description: string;
  prompt: string;
  isStart: boolean;
  hasErrors: boolean;
}

/** Full node record kept in the store */
export interface FlowNode {
  /** Matches React Flow's node id */
  id: string;
  position: { x: number; y: number };
  data: NodeData;
}

// ── Store State ──────────────────────────────

export interface FlowState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  selectedNodeId: string | null;
  startNodeId: string | null;
  validationErrors: ValidationErrorMap;
}

// ── Store Actions ────────────────────────────

export interface FlowActions {
  // Node actions
  addNode: (position?: { x: number; y: number }) => void;
  updateNode: (id: string, patch: Partial<NodeData>) => void;
  deleteNode: (id: string) => void;

  // Edge actions
  addEdge: (edge: Omit<FlowEdge, "id">) => void;
  updateEdge: (id: string, patch: Partial<EdgeData>) => void;
  deleteEdge: (id: string) => void;

  // Selection
  selectNode: (id: string | null) => void;

  // Start node
  setStartNode: (id: string) => void;

  // Bulk — used by import
  importFlow: (
    nodes: FlowNode[],
    edges: FlowEdge[],
    startNodeId: string,
  ) => void;

  // Sync React Flow position changes back into store
  syncNodePositions: (
    positions: Array<{ id: string; position: { x: number; y: number } }>,
  ) => void;
}

export type FlowStore = FlowState & FlowActions;

// ─────────────────────────────────────────────
// Validation Types
// ─────────────────────────────────────────────

export type ValidationSeverity = "error" | "warning";

export interface ValidationMessage {
  severity: ValidationSeverity;
  message: string;
  /** Which field the error is attached to, for inline display in the sidebar */
  field?: "id" | "description" | "prompt" | "edges" | "startNode" | "graph";
}

/**
 * Maps node id → list of validation messages for that node.
 * The special key "__global__" is used for flow-level messages
 * (e.g. "no start node set", "disconnected nodes exist").
 */
export type ValidationErrorMap = Record<string, ValidationMessage[]>;

/** The full result returned by schemaValidator */
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationErrorMap;
}

// ─────────────────────────────────────────────
// Schema Types
// The exported JSON shape — what users download
// ─────────────────────────────────────────────

export interface SchemaEdge {
  to_node_id: string;
  condition: string;
  parameters?: Record<string, string>;
}

export interface SchemaNode {
  id: string;
  description: string;
  prompt: string;
  edges: SchemaEdge[];
}

export interface FlowSchema {
  start_node_id: string;
  nodes: SchemaNode[];
}
