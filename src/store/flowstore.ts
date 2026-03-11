// ─────────────────────────────────────────────
// flowStore.ts
// Global application state — Zustand store
// All components read and write through here.
// ─────────────────────────────────────────────

import { create } from "zustand";
import { nanoid } from "nanoid";
import type { FlowStore, FlowNode, FlowEdge } from "../schema/types";

// ── Helpers ──────────────────────────────────

const DEFAULT_NODE_POSITION = { x: 100, y: 100 };
const POSITION_OFFSET = 40; // stagger when multiple nodes added

function makeNodeId(existingIds: string[]): string {
  let candidate = `node_${existingIds.length + 1}`;
  while (existingIds.includes(candidate)) {
    candidate = `node_${nanoid(4)}`;
  }
  return candidate;
}

function makeEdgeId(sourceId: string, targetId: string): string {
  return `edge_${sourceId}_${targetId}_${nanoid(4)}`;
}

// ── Store ─────────────────────────────────────

export const useFlowStore = create<FlowStore>((set, get) => ({
  // ── Initial State ──────────────────────────

  nodes: [],
  edges: [],
  selectedNodeId: null,
  startNodeId: null,
  validationErrors: {},

  // ── Node Actions ───────────────────────────

  addNode: (position) => {
    const { nodes } = get();
    const existingIds = nodes.map((n) => n.id);
    const id = makeNodeId(existingIds);

    // Stagger position so nodes don't stack on top of each other
    const stagger = nodes.length * POSITION_OFFSET;
    const resolvedPosition = position ?? {
      x: DEFAULT_NODE_POSITION.x + stagger,
      y: DEFAULT_NODE_POSITION.y + stagger,
    };

    const newNode: FlowNode = {
      id,
      position: resolvedPosition,
      data: {
        label: id,
        description: "",
        prompt: "",
        isStart: nodes.length === 0, // first node auto-becomes start
        hasErrors: false,
      },
    };

    set((state) => ({
      nodes: [...state.nodes, newNode],
      // Auto-assign start node if this is the first one
      startNodeId: nodes.length === 0 ? id : state.startNodeId,
    }));
  },

  updateNode: (id, patch) => {
    set((state) => {
      const updatedNodes = state.nodes.map((node) => {
        if (node.id !== id) return node;
        return {
          ...node,
          // If the id field (label) is being renamed, update the node's id too
          id: patch.label !== undefined ? patch.label : node.id,
          data: { ...node.data, ...patch },
        };
      });

      // If node id changed (via label rename), update all edges referencing the old id
      // and update selectedNodeId / startNodeId
      const oldId = id;
      const newId = patch.label ?? id;
      const idChanged = newId !== oldId;

      const updatedEdges = idChanged
        ? state.edges.map((edge) => ({
            ...edge,
            source: edge.source === oldId ? newId : edge.source,
            target: edge.target === oldId ? newId : edge.target,
          }))
        : state.edges;

      return {
        nodes: updatedNodes,
        edges: updatedEdges,
        selectedNodeId:
          idChanged && state.selectedNodeId === oldId
            ? newId
            : state.selectedNodeId,
        startNodeId:
          idChanged && state.startNodeId === oldId ? newId : state.startNodeId,
      };
    });
  },

  deleteNode: (id) => {
    set((state) => {
      const remainingNodes = state.nodes.filter((n) => n.id !== id);

      // Remove all edges connected to this node
      const remainingEdges = state.edges.filter(
        (e) => e.source !== id && e.target !== id,
      );

      // If we deleted the start node, auto-assign a new one (first remaining)
      const newStartNodeId =
        state.startNodeId === id
          ? (remainingNodes[0]?.id ?? null)
          : state.startNodeId;

      // If deleted node was selected, deselect
      const newSelectedNodeId =
        state.selectedNodeId === id ? null : state.selectedNodeId;

      return {
        nodes: remainingNodes,
        edges: remainingEdges,
        startNodeId: newStartNodeId,
        selectedNodeId: newSelectedNodeId,
      };
    });
  },

  // ── Edge Actions ───────────────────────────

  addEdge: (edgeWithoutId) => {
    const { source, target } = edgeWithoutId;

    // Prevent duplicate edges between same source → target
    const { edges } = get();
    const duplicate = edges.some(
      (e) => e.source === source && e.target === target,
    );
    if (duplicate) return;

    // Prevent self-loops
    if (source === target) return;

    const newEdge: FlowEdge = {
      ...edgeWithoutId,
      id: makeEdgeId(source, target),
    };

    set((state) => ({
      edges: [...state.edges, newEdge],
    }));
  },

  updateEdge: (id, patch) => {
    set((state) => ({
      edges: state.edges.map((edge) =>
        edge.id !== id ? edge : { ...edge, data: { ...edge.data, ...patch } },
      ),
    }));
  },

  deleteEdge: (id) => {
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== id),
    }));
  },

  // ── Selection ──────────────────────────────

  selectNode: (id) => {
    set({ selectedNodeId: id });
  },

  // ── Start Node ─────────────────────────────

  setStartNode: (id) => {
    set((state) => ({
      startNodeId: id,
      nodes: state.nodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          isStart: node.id === id,
        },
      })),
    }));
  },

  // ── Bulk Import ────────────────────────────

  importFlow: (nodes, edges, startNodeId) => {
    set({
      nodes,
      edges,
      startNodeId,
      selectedNodeId: null,
      validationErrors: {},
    });
  },

  // ── React Flow Position Sync ───────────────
  // Called by FlowCanvas whenever React Flow fires onNodesChange
  // for position updates — keeps our store in sync with drag state.

  syncNodePositions: (positions) => {
    set((state) => ({
      nodes: state.nodes.map((node) => {
        const update = positions.find((p) => p.id === node.id);
        return update ? { ...node, position: update.position } : node;
      }),
    }));
  },
}));

// ── Selectors ─────────────────────────────────
// Derived reads — import these in components instead of
// selecting deeply nested state inline, to avoid unnecessary re-renders.

export const selectNodes = (s: FlowStore) => s.nodes;
export const selectEdges = (s: FlowStore) => s.edges;
export const selectSelectedNodeId = (s: FlowStore) => s.selectedNodeId;
export const selectStartNodeId = (s: FlowStore) => s.startNodeId;
export const selectValidationErrors = (s: FlowStore) => s.validationErrors;

export const selectSelectedNode = (s: FlowStore) =>
  s.nodes.find((n) => n.id === s.selectedNodeId) ?? null;

export const selectNodeById = (id: string) => (s: FlowStore) =>
  s.nodes.find((n) => n.id === id) ?? null;

export const selectEdgesForNode = (nodeId: string) => (s: FlowStore) =>
  s.edges.filter((e) => e.source === nodeId);

export const selectErrorsForNode = (nodeId: string) => (s: FlowStore) =>
  s.validationErrors[nodeId] ?? [];

export const selectGlobalErrors = (s: FlowStore) =>
  s.validationErrors["__global__"] ?? [];
