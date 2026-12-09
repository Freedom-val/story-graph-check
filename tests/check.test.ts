import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { checkGraph } from "../src/check.js";
import { parseInput } from "../src/parse.js";

const ex = (name: string) =>
  JSON.parse(
    readFileSync(resolve("examples", name), "utf8"),
  ) as unknown;

describe("simple graph", () => {
  it("flags unreachable, dangling, and dead-end orphan", () => {
    const graph = parseInput(ex("sample-simple.json"));
    const result = checkGraph(graph);
    expect(result.format).toBe("simple");
    expect(result.ok).toBe(false);
    const codes = result.issues.map((i) => i.code);
    expect(codes).toContain("UNREACHABLE");
    expect(codes).toContain("DANGLING_EDGE");
    expect(codes).toContain("DEAD_END");
    expect(result.issues.some((i) => i.nodeId === "orphan")).toBe(true);
    expect(
      result.issues.some(
        (i) => i.code === "DANGLING_EDGE" && i.edge?.to === "missing_room",
      ),
    ).toBe(true);
  });

  it("passes a clean linear ending graph", () => {
    const graph = parseInput({
      start: "a",
      nodes: [
        { id: "a" },
        { id: "b", ending: true },
      ],
      edges: [{ from: "a", to: "b" }],
    });
    const result = checkGraph(graph);
    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
  });
});

describe("storycut project", () => {
  it("reads entry/scenes and finds dangling + unreachable", () => {
    const graph = parseInput(ex("sample-storycut.json"));
    expect(graph.format).toBe("storycut");
    expect(graph.start).toBe("scn_door");
    const result = checkGraph(graph);
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.code === "DANGLING_EDGE")).toBe(true);
    expect(
      result.issues.some(
        (i) => i.code === "UNREACHABLE" && i.nodeId === "scn_attic",
      ),
    ).toBe(true);
    expect(result.endingCount).toBeGreaterThan(0);
  });

  it("treats stay branches as non-edges", () => {
    const graph = parseInput({
      format: "storycut-prototype/1",
      entry: "s1",
      scenes: [
        {
          id: "s1",
          name: "一",
          choices: [
            {
              id: "c1",
              atMs: 0,
              prompt: "?",
              branches: [
                {
                  id: "b1",
                  text: "留下",
                  target: null,
                  stay: true,
                  condition: null,
                  actions: [],
                },
              ],
            },
          ],
          completion: { type: "ending", text: "完" },
        },
      ],
    });
    expect(graph.edges).toHaveLength(0);
    const result = checkGraph(graph);
    expect(result.ok).toBe(true);
  });
});
