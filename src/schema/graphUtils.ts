// ─────────────────────────────────────────────
// graphUtils.ts
// Pure graph logic — no React, no store.
// Operates on plain node id strings and edge pairs.
// ─────────────────────────────────────────────

export interface GraphEdge {
  source: string;
  target: string;
}

// ── Adjacency ─────────────────────────────────

/**
 * Builds an adjacency list from a list of edges.
 * { nodeId → Set of reachable node ids }
 */
export function buildAdjacencyList(
  nodeIds: string[],
  edges: GraphEdge[],
): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();

  for (const id of nodeIds) {
    map.set(id, new Set());
  }

  for (const { source, target } of edges) {
    if (map.has(source)) {
      map.get(source)!.add(target);
    }
  }

  return map;
}

// ── BFS Traversal ─────────────────────────────

/**
 * BFS from startNodeId.
 * Returns the set of all node ids reachable from start.
 */
export function reachableNodes(
  startNodeId: string,
  adjacency: Map<string, Set<string>>,
): Set<string> {
  const visited = new Set<string>();
  const queue: string[] = [startNodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);

    const neighbours = adjacency.get(current) ?? new Set();
    for (const neighbour of neighbours) {
      if (!visited.has(neighbour)) {
        queue.push(neighbour);
      }
    }
  }

  return visited;
}

// ── Disconnected Nodes ────────────────────────

/**
 * Returns node ids that are unreachable from the start node.
 * A node is "disconnected" if no path leads to it from start.
 */
export function findDisconnectedNodes(
  nodeIds: string[],
  edges: GraphEdge[],
  startNodeId: string | null,
): string[] {
  if (!startNodeId || nodeIds.length === 0) return [];

  const adjacency = buildAdjacencyList(nodeIds, edges);
  const reached = reachableNodes(startNodeId, adjacency);

  return nodeIds.filter((id) => !reached.has(id));
}

// ── Cycle Detection ───────────────────────────

/**
 * Returns true if the graph contains at least one cycle.
 * Uses DFS with a "currently in stack" colour set.
 */
export function hasCycle(nodeIds: string[], edges: GraphEdge[]): boolean {
  const adjacency = buildAdjacencyList(nodeIds, edges);

  const WHITE = 0; // unvisited
  const GREY = 1; // in current DFS path
  const BLACK = 2; // fully processed

  const colour = new Map<string, number>();
  for (const id of nodeIds) colour.set(id, WHITE);

  function dfs(id: string): boolean {
    colour.set(id, GREY);
    for (const neighbour of adjacency.get(id) ?? []) {
      if (colour.get(neighbour) === GREY) return true; // back-edge → cycle
      if (colour.get(neighbour) === WHITE && dfs(neighbour)) return true;
    }
    colour.set(id, BLACK);
    return false;
  }

  for (const id of nodeIds) {
    if (colour.get(id) === WHITE && dfs(id)) return true;
  }

  return false;
}

// ── Duplicate ID Check ────────────────────────

/**
 * Returns any ids that appear more than once in the list.
 */
export function findDuplicateIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }

  return [...duplicates];
}

// ── Dangling Edge Targets ─────────────────────

/**
 * Returns edge targets that reference node ids which don't exist.
 */
export function findDanglingEdgeTargets(
  nodeIds: string[],
  edges: GraphEdge[],
): Array<{ edgeSource: string; missingTarget: string }> {
  const nodeSet = new Set(nodeIds);
  const dangling: Array<{ edgeSource: string; missingTarget: string }> = [];

  for (const { source, target } of edges) {
    if (!nodeSet.has(target)) {
      dangling.push({ edgeSource: source, missingTarget: target });
    }
  }

  return dangling;
}
