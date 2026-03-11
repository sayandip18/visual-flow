// ─────────────────────────────────────────────
// FlowCanvas.tsx
// React Flow canvas wrapper.
// Consumes useFlowBuilder for all interactions.
// ─────────────────────────────────────────────

import { useCallback } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  type NodeTypes,
  type EdgeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import CustomNode from "./CustomNode";
import CustomEdge from "./CustomEdge";
import { useFlowBuilder } from "../../hooks/useFlowBuilder";
import { useFlowStore } from "../../store/flowstore";

// Register custom types once — defined outside component to keep stable refs
const nodeTypes: NodeTypes = { customNode: CustomNode };
const edgeTypes: EdgeTypes = { customEdge: CustomEdge };

export default function FlowCanvas() {
  const { rfNodes, rfEdges, onNodesChange, onEdgesChange, onConnect } =
    useFlowBuilder();

  const selectNode = useFlowStore((s) => s.selectNode);

  // Deselect when clicking canvas background
  const onPaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  return (
    <div className="flow-canvas">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        deleteKeyCode={["Backspace", "Delete"]}
        multiSelectionKeyCode="Shift"
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="var(--canvas-dot-color)"
        />
        <Controls className="flow-controls" showInteractive={false} />
        <MiniMap
          className="flow-minimap"
          nodeColor={(node) => {
            const d = node.data;
            if (d?.hasErrors) return "var(--color-error)";
            if (d?.isStart) return "var(--color-accent)";
            return "var(--color-node-bg)";
          }}
          maskColor="rgba(0,0,0,0.4)"
        />
      </ReactFlow>
    </div>
  );
}
