import type { GraphEdge, GraphNode, StoryGraph } from "./types.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Detect StoryCut project JSON: format + scenes + entry. */
export function looksLikeStoryCut(raw: unknown): boolean {
  if (!isRecord(raw)) return false;
  if (!Array.isArray(raw.scenes)) return false;
  return (
    raw.format === "storycut-prototype/1" ||
    ("entry" in raw && Array.isArray(raw.scenes))
  );
}

/** Detect simple { start, nodes, edges } graph. */
export function looksLikeSimple(raw: unknown): boolean {
  if (!isRecord(raw)) return false;
  return Array.isArray(raw.nodes);
}

function parseSimple(raw: Record<string, unknown>): StoryGraph {
  const nodesRaw = Array.isArray(raw.nodes) ? raw.nodes : [];
  const edgesRaw = Array.isArray(raw.edges) ? raw.edges : [];

  const nodes: GraphNode[] = nodesRaw.flatMap((item) => {
    if (!isRecord(item)) return [];
    const id = asString(item.id);
    if (!id) return [];
    const ending =
      item.ending === true ||
      item.isEnding === true ||
      item.type === "ending";
    return [
      {
        id,
        name: asString(item.name) ?? undefined,
        ending,
      },
    ];
  });

  const edges: GraphEdge[] = edgesRaw.flatMap((item) => {
    if (!isRecord(item)) return [];
    const from = asString(item.from) ?? asString(item.source);
    const to = asString(item.to) ?? asString(item.target);
    if (!from || !to) return [];
    return [
      {
        from,
        to,
        label: asString(item.label) ?? asString(item.text) ?? undefined,
      },
    ];
  });

  const start =
    asString(raw.start) ??
    asString(raw.entry) ??
    asString(raw.startNode) ??
    null;

  return { start, nodes, edges, format: "simple" };
}

/**
 * Map a StoryCut project into a story graph.
 * Edges come from choice branches (non-stay) and completion jump/switch targets.
 * Nodes with completion.type === "ending" are endings.
 */
function parseStoryCut(raw: Record<string, unknown>): StoryGraph {
  const scenes = Array.isArray(raw.scenes) ? raw.scenes : [];
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  for (const scene of scenes) {
    if (!isRecord(scene)) continue;
    const id = asString(scene.id);
    if (!id) continue;
    const completion = isRecord(scene.completion) ? scene.completion : null;
    const ending = completion?.type === "ending";
    nodes.push({
      id,
      name: asString(scene.name) ?? undefined,
      ending,
    });

    const choices = Array.isArray(scene.choices) ? scene.choices : [];
    for (const choice of choices) {
      if (!isRecord(choice)) continue;
      const branches = Array.isArray(choice.branches) ? choice.branches : [];
      for (const branch of branches) {
        if (!isRecord(branch)) continue;
        if (branch.stay === true) continue;
        const target = asString(branch.target);
        if (!target) {
          // Explicit null / empty target is treated as a dangling edge to "".
          edges.push({
            from: id,
            to: "",
            label: asString(branch.text) ?? undefined,
          });
          continue;
        }
        edges.push({
          from: id,
          to: target,
          label: asString(branch.text) ?? undefined,
        });
      }
    }

    if (!completion) continue;
    if (completion.type === "jump") {
      const target = asString(completion.target);
      edges.push({
        from: id,
        to: target ?? "",
        label: "completion:jump",
      });
    } else if (completion.type === "switch") {
      const cases = Array.isArray(completion.cases) ? completion.cases : [];
      for (const item of cases) {
        if (!isRecord(item)) continue;
        const target = asString(item.target);
        edges.push({
          from: id,
          to: target ?? "",
          label: "completion:case",
        });
      }
      const elseTarget = asString(completion.elseTarget);
      edges.push({
        from: id,
        to: elseTarget ?? "",
        label: "completion:else",
      });
    }
  }

  return {
    start: asString(raw.entry),
    nodes,
    edges,
    format: "storycut",
  };
}

export function parseInput(raw: unknown): StoryGraph {
  if (!isRecord(raw)) {
    throw new Error("输入必须是 JSON 对象。");
  }
  if (looksLikeStoryCut(raw)) return parseStoryCut(raw);
  if (looksLikeSimple(raw)) return parseSimple(raw);
  throw new Error(
    "无法识别输入格式。请使用简单图 { start, nodes, edges }，或 StoryCut 工程 JSON（含 entry / scenes）。",
  );
}
