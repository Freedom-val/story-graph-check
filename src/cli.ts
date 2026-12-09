#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { checkGraph, formatReport } from "./check.js";
import { parseInput } from "./parse.js";

function printHelp(): void {
  console.log(`story-graph-check — 剧情图检查器

用法:
  story-graph-check <file.json>
  story-graph-check --json <file.json>

检查项:
  - 从起点不可达的节点
  - 没有出路且未标为结局的死胡同
  - 缺少结局节点
  - 指向未知节点的悬空边

支持格式:
  1) 简单图: { "start", "nodes": [{ "id", "ending?" }], "edges": [{ "from", "to" }] }
  2) StoryCut 工程 JSON: { "entry", "scenes": [...] }（format: storycut-prototype/1）

退出码: 0 = 无 error；1 = 有 error；2 = 用法 / 解析错误
`);
}

function main(argv: string[]): number {
  const args = argv.slice(2);
  if (args.includes("-h") || args.includes("--help") || args.length === 0) {
    printHelp();
    return args.length === 0 ? 2 : 0;
  }

  const asJson = args.includes("--json");
  const file = args.find((a) => !a.startsWith("-"));
  if (!file) {
    console.error("请提供 JSON 文件路径。");
    return 2;
  }

  let raw: unknown;
  try {
    const text = readFileSync(resolve(file), "utf8");
    raw = JSON.parse(text);
  } catch (err) {
    console.error(`无法读取或解析 ${file}: ${(err as Error).message}`);
    return 2;
  }

  try {
    const graph = parseInput(raw);
    const result = checkGraph(graph);
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(formatReport(result));
    }
    return result.ok ? 0 : 1;
  } catch (err) {
    console.error((err as Error).message);
    return 2;
  }
}

process.exit(main(process.argv));
