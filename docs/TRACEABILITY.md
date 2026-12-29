# SDD 双向追溯矩阵

> 本矩阵连接 [SPEC.md](./SPEC.md) 的需求/决策、[ADR/](./ADR/) 的决策记录、源码锚点与测试。
> **正向**：需求 → 测试 → 代码锚点；**反向**：改动任意代码 → 锚点 → 本矩阵 → 规格与 ADR。
> 由 `node scripts/check-traceability.mjs`（或 `npm run trace`）自动校验完整性，禁止手工增删编号后跳过校验。

## 1. 功能需求追溯（FR → 测试 → 代码）

| ID | 需求摘要 | 守护测试 | 代码锚点 |
|---|---|---|---|
| `FR-01` | Markdown 驱动静态页面输出 | `tests/site-output.test.mjs` | `src/verify-site.mjs` |
| `FR-02` | 全文 RSS、sitemap 与 canonical | `tests/site-output.test.mjs` | `src/verify-site.mjs` |
| `FR-03` | 展示合规自动校验 | `tests/compliance.test.mjs` | `src/verify-site.mjs` |
| `FR-04` | GitHub Pages 部署工作流 | `tests/deploy-workflow.test.mjs` | `src/verify-workflow.mjs` |
| `FR-05` | ima 白名单增量同步筛选 | `tests/ima-whitelist.test.mjs` | `src/ima-whitelist.mjs` |
| `FR-06` | 增量生成 Hugo Markdown 文章 | `tests/ima-sync.test.mjs` | `src/ima-sync.mjs` |

## 2. 架构决策追溯（DEC → ADR → 测试 → 代码）

| ID | 决策摘要 | 守护测试 | 代码锚点与 ADR |
|---|---|---|---|
| `DEC-01` | Hugo 而非 Hexo，内置 RSS/sitemap | `tests/site-output.test.mjs` | `src/verify-site.mjs`、`docs/ADR/DEC-01.md` |
| `DEC-02` | Markdown 与图片分离、评论统计外接 | `tests/compliance.test.mjs` | `src/verify-site.mjs`、`docs/ADR/DEC-02.md` |
| `DEC-03` | 阶段一用平台域名，baseURL 单一事实源 | `tests/domain-config.test.mjs` | `src/verify-site.mjs`、`docs/ADR/DEC-03.md` |
| `DEC-04` | ima 白名单默认拒绝、拒绝优先、文件夹/单篇双轨 | `tests/ima-whitelist.test.mjs` | `src/ima-whitelist.mjs`、`docs/ADR/DEC-04.md` |

## 3. 反向溯源方法

1. 在源码中找到改动处的 `@spec` / `@decision` / `@guard` 注释。
2. 按编号查 `docs/SPEC.md` 与对应的 `docs/ADR/DEC-xx.md`，确认是「扩展」还是「修订」。
3. 按 `docs/PLAN.md` 与本节矩阵找到守护测试，先写失败用例（RED），再改实现。
4. 提交备注附 `[FR-xx][DEC-xx]`，让 `git log` 也能反查决策出处。
