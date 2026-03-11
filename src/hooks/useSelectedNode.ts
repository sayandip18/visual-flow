// ─────────────────────────────────────────────
// useSelectedNode.ts
// Reads the selected node from the store and
// exposes typed edit handlers for the sidebar.
// ─────────────────────────────────────────────

import { useCallback } from "react";
import {
  useFlowStore,
  selectSelectedNode,
  selectEdgesForNode,
  selectErrorsForNode,
  selectStartNodeId,
} from "../store/flowstore";
import type { NodeData } from "../schema/types";

export function useSelectedNode() {
  const selectedNode = useFlowStore(selectSelectedNode);
  const startNodeId = useFlowStore(selectStartNodeId);

  // Edges originating from the selected node
  const outgoingEdges = useFlowStore(
    selectedNode ? selectEdgesForNode(selectedNode.id) : () => [],
  );

  // Validation errors for the selected node
  const nodeErrors = useFlowStore(
    selectedNode ? selectErrorsForNode(selectedNode.id) : () => [],
  );

  const {
    updateNode,
    deleteNode,
    addEdge,
    updateEdge,
    deleteEdge,
    setStartNode,
    selectNode,
    nodes,
  } = useFlowStore();

  // ── Node field handlers ───────────────────────

  const handleUpdateField = useCallback(
    (field: keyof NodeData, value: string | boolean) => {
      if (!selectedNode) return;
      updateNode(selectedNode.id, { [field]: value });
    },
    [selectedNode, updateNode],
  );

  // Renaming a node id requires special care —
  // the store handles cascading the rename to edges.
  const handleRenameId = useCallback(
    (newId: string) => {
      if (!selectedNode) return;
      updateNode(selectedNode.id, { label: newId });
    },
    [selectedNode, updateNode],
  );

  const handleDeleteNode = useCallback(() => {
    if (!selectedNode) return;
    deleteNode(selectedNode.id);
    selectNode(null);
  }, [selectedNode, deleteNode, selectNode]);

  const handleSetAsStart = useCallback(() => {
    if (!selectedNode) return;
    setStartNode(selectedNode.id);
  }, [selectedNode, setStartNode]);

  // ── Edge handlers ─────────────────────────────

  const handleAddEdge = useCallback(
    (targetNodeId: string) => {
      if (!selectedNode) return;
      addEdge({
        source: selectedNode.id,
        target: targetNodeId,
        data: { condition: "", parameters: {} },
      });
    },
    [selectedNode, addEdge],
  );

  const handleUpdateEdgeCondition = useCallback(
    (edgeId: string, condition: string) => {
      updateEdge(edgeId, { condition });
    },
    [updateEdge],
  );

  const handleUpdateEdgeParameters = useCallback(
    (edgeId: string, parameters: Record<string, string>) => {
      updateEdge(edgeId, { parameters });
    },
    [updateEdge],
  );

  const handleAddEdgeParameter = useCallback(
    (edgeId: string, key: string, value: string) => {
      const edge = outgoingEdges.find((e) => e.id === edgeId);
      if (!edge) return;
      updateEdge(edgeId, {
        parameters: { ...edge.data.parameters, [key]: value },
      });
    },
    [outgoingEdges, updateEdge],
  );

  const handleRemoveEdgeParameter = useCallback(
    (edgeId: string, key: string) => {
      const edge = outgoingEdges.find((e) => e.id === edgeId);
      if (!edge) return;
      const updated = { ...edge.data.parameters };
      delete updated[key];
      updateEdge(edgeId, { parameters: updated });
    },
    [outgoingEdges, updateEdge],
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      deleteEdge(edgeId);
    },
    [deleteEdge],
  );

  // ── Derived ───────────────────────────────────

  const isStartNode = selectedNode?.id === startNodeId;

  // All other nodes — used to populate the target dropdown in edge manager
  const otherNodes = nodes.filter(
    (n) => selectedNode && n.id !== selectedNode.id,
  );

  return {
    selectedNode,
    outgoingEdges,
    nodeErrors,
    isStartNode,
    otherNodes,

    // Node handlers
    handleUpdateField,
    handleRenameId,
    handleDeleteNode,
    handleSetAsStart,

    // Edge handlers
    handleAddEdge,
    handleUpdateEdgeCondition,
    handleUpdateEdgeParameters,
    handleAddEdgeParameter,
    handleRemoveEdgeParameter,
    handleDeleteEdge,
  };
}
