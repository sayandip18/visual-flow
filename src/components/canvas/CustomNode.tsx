// ─────────────────────────────────────────────
// CustomNode.tsx
// Visual representation of a flow node on the canvas.
// ─────────────────────────────────────────────

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { NodeData } from "../../schema/types";

function CustomNode({ data, selected }: NodeProps) {
  const nodeData = data as unknown as NodeData;
  const { label, description, isStart, hasErrors } = nodeData;

  return (
    <div
      className={`
        custom-node
        ${selected ? "custom-node--selected" : ""}
        ${isStart ? "custom-node--start" : ""}
        ${hasErrors ? "custom-node--error" : ""}
      `}
    >
      {/* Start badge */}
      {isStart && <div className="custom-node__start-badge">START</div>}

      {/* Error indicator */}
      {hasErrors && (
        <div
          className="custom-node__error-dot"
          title="This node has validation errors"
        />
      )}

      {/* Node body */}
      <div className="custom-node__id">{label}</div>
      {description && (
        <div className="custom-node__description">{description}</div>
      )}

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="custom-node__handle custom-node__handle--target"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="custom-node__handle custom-node__handle--source"
      />
    </div>
  );
}

export default memo(CustomNode);
