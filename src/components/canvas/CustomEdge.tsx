// ─────────────────────────────────────────────
// CustomEdge.tsx
// Edge with an inline condition label.
// ─────────────────────────────────────────────

import { memo } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from "@xyflow/react";
import type { EdgeData } from "../../schema/types";

function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps) {
  const edgeData = data as unknown as EdgeData;
  const condition = edgeData?.condition ?? "";

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        className={`custom-edge ${selected ? "custom-edge--selected" : ""}`}
      />

      {/* Condition label rendered via portal so it's above the canvas */}
      <EdgeLabelRenderer>
        <div
          className={`
            custom-edge__label
            ${selected ? "custom-edge__label--selected" : ""}
            ${!condition ? "custom-edge__label--empty" : ""}
          `}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          }}
        >
          {condition || (
            <span className="custom-edge__label-placeholder">no condition</span>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export default memo(CustomEdge);
