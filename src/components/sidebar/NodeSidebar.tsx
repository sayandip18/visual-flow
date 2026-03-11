// ─────────────────────────────────────────────
// NodeSidebar.tsx
// Editing panel for the selected node.
// Shows when a node is clicked on the canvas.
// ─────────────────────────────────────────────

import { useState } from "react";
import { useSelectedNode } from "../../hooks/useSelectedNode";
import { getFieldErrors } from "../../schema/schemaValidator";
import { useFlowStore as useStore } from "../../store/flowstore";

export default function NodeSidebar() {
  const {
    selectedNode,
    outgoingEdges,
    nodeErrors,
    isStartNode,
    otherNodes,
    handleUpdateField,
    handleRenameId,
    handleDeleteNode,
    handleSetAsStart,
    handleAddEdge,
    handleUpdateEdgeCondition,
    handleAddEdgeParameter,
    handleRemoveEdgeParameter,
    handleDeleteEdge,
  } = useSelectedNode();

  const validationErrors = useStore((s) => s.validationErrors);

  const [newParamKey, setNewParamKey] = useState<Record<string, string>>({});
  const [newParamVal, setNewParamVal] = useState<Record<string, string>>({});
  const [targetNodeId, setTargetNodeId] = useState("");

  if (!selectedNode) {
    return (
      <aside className="sidebar sidebar--empty">
        <div className="sidebar__empty-state">
          <div className="sidebar__empty-icon">⬡</div>
          <p>Select a node to edit</p>
        </div>
      </aside>
    );
  }

  const { id, data } = selectedNode;

  const fieldError = (field: Parameters<typeof getFieldErrors>[2]) =>
    getFieldErrors(validationErrors, id, field);

  const handleAddEdgeClick = () => {
    if (!targetNodeId) return;
    handleAddEdge(targetNodeId);
    setTargetNodeId("");
  };

  const handleAddParam = (edgeId: string) => {
    const key = newParamKey[edgeId]?.trim();
    const val = newParamVal[edgeId]?.trim() ?? "";
    if (!key) return;
    handleAddEdgeParameter(edgeId, key, val);
    setNewParamKey((prev) => ({ ...prev, [edgeId]: "" }));
    setNewParamVal((prev) => ({ ...prev, [edgeId]: "" }));
  };

  return (
    <aside className="sidebar">
      {/* ── Header ── */}
      <div className="sidebar__header">
        <span className="sidebar__header-label">NODE</span>
        <div className="sidebar__header-actions">
          {!isStartNode && (
            <button
              className="btn btn--ghost btn--sm"
              onClick={handleSetAsStart}
              title="Set as start node"
            >
              Set Start
            </button>
          )}
          {isStartNode && <span className="sidebar__start-badge">START</span>}
          <button
            className="btn btn--danger btn--sm"
            onClick={handleDeleteNode}
            title="Delete node"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="sidebar__body">
        {/* ── Node ID ── */}
        <div className="field">
          <label className="field__label">Node ID</label>
          <input
            className={`field__input ${fieldError("id").length ? "field__input--error" : ""}`}
            value={data.label}
            onChange={(e) => handleRenameId(e.target.value)}
            placeholder="node_id"
            spellCheck={false}
          />
          {fieldError("id").map((msg, i) => (
            <span key={i} className="field__error">
              {msg}
            </span>
          ))}
        </div>

        {/* ── Description ── */}
        <div className="field">
          <label className="field__label">
            Description <span className="field__required">*</span>
          </label>
          <textarea
            className={`field__textarea ${fieldError("description").length ? "field__input--error" : ""}`}
            value={data.description}
            onChange={(e) => handleUpdateField("description", e.target.value)}
            placeholder="What does this node do?"
            rows={2}
          />
          {fieldError("description").map((msg, i) => (
            <span key={i} className="field__error">
              {msg}
            </span>
          ))}
        </div>

        {/* ── Prompt ── */}
        <div className="field">
          <label className="field__label">
            Prompt <span className="field__required">*</span>
          </label>
          <textarea
            className={`field__textarea ${fieldError("prompt").length ? "field__input--error" : ""}`}
            value={data.prompt}
            onChange={(e) => handleUpdateField("prompt", e.target.value)}
            placeholder="System or user prompt for this step…"
            rows={3}
          />
          {fieldError("prompt").map((msg, i) => (
            <span key={i} className="field__error">
              {msg}
            </span>
          ))}
        </div>

        {/* ── Outgoing Edges ── */}
        <div className="field">
          <label className="field__label">Outgoing Edges</label>

          {outgoingEdges.length === 0 && (
            <p className="sidebar__hint">No outgoing edges yet.</p>
          )}

          {outgoingEdges.map((edge) => {
            return (
              <div key={edge.id} className="edge-card">
                <div className="edge-card__header">
                  <span className="edge-card__target">→ {edge.target}</span>
                  <button
                    className="btn btn--danger btn--xs"
                    onClick={() => handleDeleteEdge(edge.id)}
                  >
                    ✕
                  </button>
                </div>

                {/* Condition */}
                <div className="edge-card__field">
                  <label className="field__label">Condition</label>
                  <input
                    className="field__input"
                    value={edge.data.condition}
                    onChange={(e) =>
                      handleUpdateEdgeCondition(edge.id, e.target.value)
                    }
                    placeholder="e.g. user says yes"
                  />
                </div>

                {/* Parameters */}
                <div className="edge-card__params">
                  <label className="field__label">Parameters</label>
                  {Object.entries(edge.data.parameters).map(([k, v]) => (
                    <div key={k} className="param-row">
                      <span className="param-row__key">{k}</span>
                      <span className="param-row__eq">=</span>
                      <span className="param-row__val">{v}</span>
                      <button
                        className="btn btn--ghost btn--xs"
                        onClick={() => handleRemoveEdgeParameter(edge.id, k)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <div className="param-add">
                    <input
                      className="field__input field__input--sm"
                      placeholder="key"
                      value={newParamKey[edge.id] ?? ""}
                      onChange={(e) =>
                        setNewParamKey((p) => ({
                          ...p,
                          [edge.id]: e.target.value,
                        }))
                      }
                    />
                    <input
                      className="field__input field__input--sm"
                      placeholder="value"
                      value={newParamVal[edge.id] ?? ""}
                      onChange={(e) =>
                        setNewParamVal((p) => ({
                          ...p,
                          [edge.id]: e.target.value,
                        }))
                      }
                    />
                    <button
                      className="btn btn--ghost btn--xs"
                      onClick={() => handleAddParam(edge.id)}
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Add edge */}
          {otherNodes.length > 0 && (
            <div className="edge-add">
              <select
                className="field__select"
                value={targetNodeId}
                onChange={(e) => setTargetNodeId(e.target.value)}
              >
                <option value="">Select target node…</option>
                {otherNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id}
                  </option>
                ))}
              </select>
              <button
                className="btn btn--accent btn--sm"
                onClick={handleAddEdgeClick}
                disabled={!targetNodeId}
              >
                + Add Edge
              </button>
            </div>
          )}

          {fieldError("edges").map((msg, i) => (
            <span key={i} className="field__error">
              {msg}
            </span>
          ))}
        </div>

        {/* ── Graph-level warnings ── */}
        {nodeErrors
          .filter((e) => e.field === "graph")
          .map((e, i) => (
            <div key={i} className={`alert alert--${e.severity}`}>
              {e.message}
            </div>
          ))}
      </div>
    </aside>
  );
}
