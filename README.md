# story-graph-check · 剧情图检查器

检查互动影游 / 分支剧情 JSON：从起点不可达的节点、死胡同、缺少结局、悬空边。

**story-graph-check** validates interactive story graphs for unreachable nodes, dead ends, missing endings, and dangling edges.

## 安装 / Install

```bash
npm install
npm run build
npm link   # 可选，全局使用 story-graph-check
```

或直接：

```bash
npx tsx src/cli.ts examples/sample-simple.json
```

## 用法 / Usage

```bash
story-graph-check examples/sample-simple.json
story-graph-check --json examples/sample-storycut.json
```

退出码：`0` 无 error；`1` 有 error；`2` 用法或解析失败。

## 支持的输入 / Input formats

### 1. 简单图

```json
{
  "start": "intro",
  "nodes": [
    { "id": "intro" },
    { "id": "end", "ending": true }
  ],
  "edges": [{ "from": "intro", "to": "end" }]
}
```

### 2. StoryCut 工程 JSON

兼容公开项目 [Freedom-val/storycut](https://github.com/Freedom-val/storycut) 导出的工程形状（`format: "storycut-prototype/1"`）：

- 起点：`entry`
- 节点：`scenes[].id`；`completion.type === "ending"` 视为结局
- 边：选项分支 `choices[].branches[].target`（`stay: true` 不计入跳转），以及 `completion` 的 `jump` / `switch` 目标

本仓库不拷贝 StoryCut 应用代码，只读取上述字段做图论检查。

## 检查项

| 代码 | 含义 |
| --- | --- |
| `UNREACHABLE` | 从起点走不到 |
| `DEAD_END` | 无出路且未标结局 |
| `NO_ENDING` | 全图没有结局节点 |
| `DANGLING_EDGE` | 边指向未知 id 或空目标 |
| `START_MISSING` | 缺少有效起点 |
| `EMPTY_GRAPH` | 没有节点 |

## 开发

```bash
npm test
npm run build
```

## License

MIT © 2026 lihua
