/** Normalized graph used by the checker. */
export type GraphNode = {
  id: string;
  name?: string;
  /** True when this node is a valid ending / terminal. */
  ending: boolean;
};

export type GraphEdge = {
  from: string;
  to: string;
  label?: string;
};

export type StoryGraph = {
  start: string | null;
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Detected input format label for reports. */
  format: "simple" | "storycut";
};

export type IssueCode =
  | "START_MISSING"
  | "UNREACHABLE"
  | "DEAD_END"
  | "NO_ENDING"
  | "DANGLING_EDGE"
  | "EMPTY_GRAPH";

export type Issue = {
  code: IssueCode;
  severity: "error" | "warning";
  message: string;
  nodeId?: string;
  edge?: { from: string; to: string };
};

export type CheckResult = {
  format: StoryGraph["format"];
  start: string | null;
  nodeCount: number;
  edgeCount: number;
  endingCount: number;
  issues: Issue[];
  ok: boolean;
};
