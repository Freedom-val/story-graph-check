import type { CheckResult, Issue, StoryGraph } from "./types.js";

export function checkGraph(graph: StoryGraph): CheckResult {
  const issues: Issue[] = [];
  const nodeIds = new Set(graph.nodes.map((n) => n.id));
  const endings = graph.nodes.filter((n) => n.ending);

  if (graph.nodes.length === 0) {
    issues.push({
      code: "EMPTY_GRAPH",
      severity: "error",
      message: "图中没有任何节点。",
    });
  }

  if (!graph.start) {
    issues.push({
      code: "START_MISSING",
      severity: "error",
      message: "缺少起点（start / entry）。",
    });
  } else if (!nodeIds.has(graph.start)) {
    issues.push({
      code: "START_MISSING",
      severity: "error",
      message: `起点「${graph.start}」不在节点列表中。`,
      nodeId: graph.start,
    });
  }

  for (const edge of graph.edges) {
    if (!edge.to || !nodeIds.has(edge.to)) {
      issues.push({
        code: "DANGLING_EDGE",
        severity: "error",
        message: edge.to
          ? `边 ${edge.from} → ${edge.to} 指向未知节点。`
          : `边从 ${edge.from} 出发，但目标为空。`,
        nodeId: edge.from,
        edge: { from: edge.from, to: edge.to || "(empty)" },
      });
    }
    if (edge.from && !nodeIds.has(edge.from)) {
      issues.push({
        code: "DANGLING_EDGE",
        severity: "error",
        message: `边 ${edge.from} → ${edge.to || "(empty)"} 的起点未知。`,
        edge: { from: edge.from, to: edge.to || "(empty)" },
      });
    }
  }

  const reachable = new Set<string>();
  if (graph.start && nodeIds.has(graph.start)) {
    const queue: string[] = [graph.start];
    reachable.add(graph.start);
    const outs = new Map<string, string[]>();
    for (const edge of graph.edges) {
      if (!edge.to || !nodeIds.has(edge.to)) continue;
      if (!nodeIds.has(edge.from)) continue;
      const list = outs.get(edge.from) ?? [];
      list.push(edge.to);
      outs.set(edge.from, list);
    }
    while (queue.length) {
      const cur = queue.shift()!;
      for (const next of outs.get(cur) ?? []) {
        if (reachable.has(next)) continue;
        reachable.add(next);
        queue.push(next);
      }
    }
  }

  for (const node of graph.nodes) {
    if (graph.start && nodeIds.has(graph.start) && !reachable.has(node.id)) {
      issues.push({
        code: "UNREACHABLE",
        severity: "warning",
        message: `节点「${node.name ?? node.id}」从起点不可达。`,
        nodeId: node.id,
      });
    }
  }

  const outDegree = new Map<string, number>();
  for (const node of graph.nodes) outDegree.set(node.id, 0);
  for (const edge of graph.edges) {
    if (!nodeIds.has(edge.from)) continue;
    // Count only edges that at least declare a target string (dangling still counts as "has outgoing").
    if (edge.to === undefined || edge.to === null) continue;
    outDegree.set(edge.from, (outDegree.get(edge.from) ?? 0) + 1);
  }

  for (const node of graph.nodes) {
    const outs = outDegree.get(node.id) ?? 0;
    if (outs === 0 && !node.ending) {
      issues.push({
        code: "DEAD_END",
        severity: "error",
        message: `节点「${node.name ?? node.id}」没有出路，也未标记为结局。`,
        nodeId: node.id,
      });
    }
  }

  if (endings.length === 0 && graph.nodes.length > 0) {
    issues.push({
      code: "NO_ENDING",
      severity: "error",
      message: "图中没有任何结局节点。",
    });
  }

  const ok = issues.every((i) => i.severity !== "error");
  return {
    format: graph.format,
    start: graph.start,
    nodeCount: graph.nodes.length,
    edgeCount: graph.edges.length,
    endingCount: endings.length,
    issues,
    ok,
  };
}

export function formatReport(result: CheckResult): string {
  const lines: string[] = [];
  lines.push(`格式: ${result.format}`);
  lines.push(`起点: ${result.start ?? "(无)"}`);
  lines.push(
    `节点: ${result.nodeCount} · 边: ${result.edgeCount} · 结局: ${result.endingCount}`,
  );
  lines.push(`结果: ${result.ok ? "通过" : "未通过"}`);
  if (!result.issues.length) {
    lines.push("问题: 无");
    return lines.join("\n");
  }
  lines.push(`问题 (${result.issues.length}):`);
  for (const issue of result.issues) {
    const where = issue.nodeId ? ` [${issue.nodeId}]` : "";
    lines.push(`- [${issue.severity}] ${issue.code}${where}: ${issue.message}`);
  }
  return lines.join("\n");
}
