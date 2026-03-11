// ─────────────────────────────────────────────
// App.tsx
// Root component. Owns the 3-column layout,
// toolbar, and all global CSS variables.
// ─────────────────────────────────────────────

import { ReactFlowProvider } from "@xyflow/react";
import FlowCanvas from "./components/canvas/FlowCanvas";
import NodeSidebar from "./components/sidebar/NodeSidebar";
import JSONPreview from "./components/preview/JSONPreview";
import { useFlowStore } from "./store/flowstore";
import { useSchemaPreview } from "./hooks/useSchemaPreview";
import "./App.css";

function Toolbar() {
  const addNode = useFlowStore((s) => s.addNode);
  const selectedNodeId = useFlowStore((s) => s.selectedNodeId);
  const deleteNode = useFlowStore((s) => s.deleteNode);

  return (
    <header className="toolbar">
      <div className="toolbar__brand">
        <span className="toolbar__logo">⬡</span>
        <span className="toolbar__name">FlowBuilder</span>
      </div>
      <div className="toolbar__actions">
        <button className="btn btn--accent btn--sm" onClick={() => addNode()}>
          + Add Node
        </button>
        {selectedNodeId && (
          <button
            className="btn btn--danger btn--sm"
            onClick={() => deleteNode(selectedNodeId)}
          >
            Delete Node
          </button>
        )}
      </div>
    </header>
  );
}

function AppInner() {
  // Kick off the schema preview + validation write-back
  useSchemaPreview();

  return (
    <div className="app">
      <Toolbar />
      <div className="app__body">
        <FlowCanvas />
        <NodeSidebar />
        <JSONPreview />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <AppInner />
    </ReactFlowProvider>
  );
}
