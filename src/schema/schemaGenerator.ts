// ─────────────────────────────────────────────
// schemaGenerator.ts
// Converts FlowNode[] + FlowEdge[] → FlowSchema
// Pure function — no side effects, no store imports.
// ─────────────────────────────────────────────

import type {
  FlowNode,
  FlowEdge,
  FlowSchema,
  SchemaNode,
  SchemaEdge,
} from "./types";

/**
 * Transforms the internal canvas state into the exported FlowSchema.
 *
 * Returns null if a start node hasn't been assigned yet
 * (prevents generating an invalid schema).
 */
export function generateSchema(
  nodes: FlowNode[],
  edges: FlowEdge[],
  startNodeId: string | null,
): FlowSchema | null {
  if (!startNodeId) return null;
  if (nodes.length === 0) return null;

  // Index edges by source node id for O(1) lookup
  const edgesBySource = indexEdgesBySource(edges);

  const schemaNodes: SchemaNode[] = nodes.map((node) => {
    const outgoing = edgesBySource.get(node.id) ?? [];

    const schemaEdges: SchemaEdge[] = outgoing.map((edge) => {
      const schemaEdge: SchemaEdge = {
        to_node_id: edge.target,
        condition: edge.data.condition,
      };

      // Only include parameters if the map is non-empty
      if (Object.keys(edge.data.parameters).length > 0) {
        schemaEdge.parameters = { ...edge.data.parameters };
      }

      return schemaEdge;
    });

    return {
      id: node.id,
      description: node.data.description,
      prompt: node.data.prompt,
      edges: schemaEdges,
    };
  });

  return {
    start_node_id: startNodeId,
    nodes: schemaNodes,
  };
}

// ── Helpers ───────────────────────────────────

function indexEdgesBySource(edges: FlowEdge[]): Map<string, FlowEdge[]> {
  const map = new Map<string, FlowEdge[]>();

  for (const edge of edges) {
    if (!map.has(edge.source)) {
      map.set(edge.source, []);
    }
    map.get(edge.source)!.push(edge);
  }

  return map;
}

// ── Schema → Store (for import) ───────────────

/**
 * Parses an imported FlowSchema back into FlowNode[] and FlowEdge[].
 * Positions are laid out in a simple grid since the schema has no coordinates.
 * Used by jsonImporter / importFlow store action.
 */
export function parseSchema(
  schema: FlowSchema,
  gridColumns = 3,
  nodeSpacingX = 220,
  nodeSpacingY = 160,
): { nodes: FlowNode[]; edges: FlowEdge[]; startNodeId: string } {
  const nodes: FlowNode[] = schema.nodes.map((sNode, index) => {
    const col = index % gridColumns;
    const row = Math.floor(index / gridColumns);

    return {
      id: sNode.id,
      position: {
        x: 60 + col * nodeSpacingX,
        y: 60 + row * nodeSpacingY,
      },
      data: {
        label: sNode.id,
        description: sNode.description ?? "",
        prompt: sNode.prompt ?? "",
        isStart: sNode.id === schema.start_node_id,
        hasErrors: false,
      },
    };
  });

  const edges: FlowEdge[] = schema.nodes.flatMap((sNode) =>
    sNode.edges.map((sEdge, edgeIndex) => ({
      id: `edge_${sNode.id}_${sEdge.to_node_id}_${edgeIndex}`,
      source: sNode.id,
      target: sEdge.to_node_id,
      data: {
        condition: sEdge.condition ?? "",
        parameters: sEdge.parameters ?? {},
      },
    })),
  );

  return { nodes, edges, startNodeId: schema.start_node_id };
}
