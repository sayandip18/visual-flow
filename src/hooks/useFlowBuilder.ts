// ─────────────────────────────────────────────
// useFlowBuilder.ts
// Bridges React Flow canvas events → store actions.
// Used exclusively by FlowCanvas.tsx.
// ─────────────────────────────────────────────

import { useCallback, useEffect } from "react";
import {
  useNodesState,
  useEdgesState,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  type Connection,
  type NodeChange,
  type EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
  type Node as RFNode,
  type Edge as RFEdge,
} from "@xyflow/react";

import { useFlowStore } from "../store/flowstore";
import type { FlowNode, FlowEdge } from "../schema/types";

// ── Converters ────────────────────────────────
// React Flow works with its own Node/Edge shape.
// We keep React Flow as the source of truth for
// position/layout and the store as source of truth
// for business data. These converters bridge the two.

export function toRFNode(node: FlowNode): RFNode {
  return {
    id: node.id,
    position: node.position,
    data: node.data as unknown as Record<string, unknown>,
    type: "customNode",
    selected: false,
  };
}

export function toRFEdge(edge: FlowEdge): RFEdge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    data: edge.data as unknown as Record<string, unknown>,
    type: "customEdge",
    label: edge.data.condition,
  };
}

// ── Hook ──────────────────────────────────────

export function useFlowBuilder() {
  const storeNodes = useFlowStore((s) => s.nodes);
  const storeEdges = useFlowStore((s) => s.edges);
  const selectedNodeId = useFlowStore((s) => s.selectedNodeId);

  const {
    addEdge: storeAddEdge,
    deleteNode,
    deleteEdge,
    selectNode,
    syncNodePositions,
  } = useFlowStore();

  // React Flow's internal state — drives canvas rendering.
  // Initialised from store and kept in sync below.
  const [rfNodes, setRfNodes] = useNodesState(storeNodes.map(toRFNode));
  const [rfEdges, setRfEdges] = useEdgesState(storeEdges.map(toRFEdge));

  // ── Sync store → React Flow ──────────────────
  // Whenever the store changes (e.g. node added, label renamed,
  // import), push the updated state into React Flow.
  useEffect(() => {
    setRfNodes(storeNodes.map(toRFNode));
  }, [storeNodes, setRfNodes]);

  useEffect(() => {
    setRfEdges(storeEdges.map(toRFEdge));
  }, [storeEdges, setRfEdges]);

  // ── onNodesChange ────────────────────────────
  // React Flow fires this for: position (drag), selection,
  // remove, dimension changes. We handle each type explicitly.
  const onNodesChange: OnNodesChange = useCallback(
    (changes: NodeChange[]) => {
      // Let React Flow update its own internal state first
      setRfNodes((nds) => applyNodeChanges(changes, nds));

      // Single pass — TypeScript narrows the union inside each branch
      for (const change of changes) {
        if (change.type === "position" && change.position) {
          syncNodePositions([{ id: change.id, position: change.position }]);
        } else if (change.type === "remove") {
          deleteNode(change.id);
        } else if (change.type === "select") {
          if (change.selected) {
            selectNode(change.id);
          } else if (change.id === selectedNodeId) {
            selectNode(null);
          }
        }
      }
    },
    [setRfNodes, syncNodePositions, deleteNode, selectNode, selectedNodeId],
  );

  // ── onEdgesChange ────────────────────────────
  const onEdgesChange: OnEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setRfEdges((eds) => applyEdgeChanges(changes, eds));

      // Handle edge removal triggered from React Flow
      const removeChanges = changes.filter((c) => c.type === "remove");
      for (const change of removeChanges) {
        if (change.type === "remove") {
          deleteEdge(change.id);
        }
      }
    },
    [setRfEdges, deleteEdge],
  );

  // ── onConnect ────────────────────────────────
  // Fired when the user draws a connection between two nodes.
  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;

      storeAddEdge({
        source: connection.source,
        target: connection.target,
        data: {
          condition: "",
          parameters: {},
        },
      });
    },
    [storeAddEdge],
  );

  // ── Keyboard: Delete / Backspace ─────────────
  // React Flow handles delete natively when a node/edge is
  // selected and the delete key is pressed — the remove change
  // is caught in onNodesChange / onEdgesChange above.
  // We expose a manual handler for the Toolbar "Delete" button.
  const deleteSelectedNode = useCallback(() => {
    if (selectedNodeId) deleteNode(selectedNodeId);
  }, [selectedNodeId, deleteNode]);

  return {
    // Pass directly to <ReactFlow>
    rfNodes,
    rfEdges,
    onNodesChange,
    onEdgesChange,
    onConnect,

    // Toolbar actions
    deleteSelectedNode,
  };
}
