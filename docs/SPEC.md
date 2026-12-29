# 规格说明书（SDD 唯一事实源）

> **SDD 约定**：本文件是项目需求的唯一事实源。
> `FR-xx` 为功能需求，`OUT-xx` 为非目标，`DEC-xx` 为架构决策（详见 `docs/ADR/`）。
> **ID 一旦分配永久不复用、不重排**；需求变更时以 `SUPERSEDED` 标注旧条目并新增新 ID，
> 禁止原地改写语义后沿用旧 ID（否则代码锚点与追溯矩阵会失真）。
> 任何代码改造前必须按 `AGENTS.md` §2.5 完成需求溯源。

## 1. 功能需求（FR）

| ID | 需求描述 | 验收要点 |
|---|---|---|
| `FR-01` | Markdown 源文件驱动静态站点生成 | 构建产出首页、文章页、关于页、归档页与 404 页；每篇含标题、日期、摘要、栏目、标签与正文 |
| `FR-02` | 输出全文 RSS、sitemap 与 canonical | 存在 `index.xml`（含全文内容）、`sitemap.xml`（含页面 URL），文章页含指向主域的 canonical |
| `FR-03` | 展示合规可自动校验 | 检出二维码、外部联系方式、第三方水印与站外引流；商业内容须显式标注「含商业合作」 |
| `FR-04` | GitHub Pages 自动部署工作流 | 推送 main 触发 Hugo 构建并发布 `public` 至 `gh-pages`，使用内置 token，不硬编码密钥 |
| `FR-05` | 按白名单从 ima 学习目录增量同步文章 | 默认拒绝；支持按文件夹与单篇放行、显式排除优先；过滤占位草稿与过短正文 |
| `FR-06` | 增量生成 Hugo Markdown 文章 | 补 front matter 与 `ima_media_id` 追溯字段、内容哈希去重；仅新增或实质变更时落盘 |

## 2. 非目标（OUT）

| ID | 非目标 |
|---|---|
| `OUT-01` | 本阶段不部署数据库、服务器后台与付费订阅系统 |
| `OUT-02` | 不代购域名、不代注册 GitHub 账号、不代提交 ICP 备案 |

## 3. 架构决策索引（DEC）

每个「反直觉但有意为之」的专门写法都有独立 ADR，禁止在未修订决策的情况下「顺手优化」。

| ID | 决策标题 | 守护测试 |
|---|---|---|
| `DEC-01` | 选用 Hugo 而非 Hexo：单二进制、构建快、RSS/sitemap 内置 | `tests/site-output.test.mjs` |
| `DEC-02` | Markdown 与图片分离、源文件进 Git；评论与统计默认外接 | `tests/compliance.test.mjs` |
| `DEC-03` | 阶段一使用 GitHub Pages 平台域名 `linyuang.github.io` 零成本上线，保留后续切换自有域名的能力 | `tests/domain-config.test.mjs` |
| `DEC-04` | ima 白名单采用「默认拒绝 + 拒绝优先 + 文件夹/单篇双轨」配置化策略 | `tests/ima-whitelist.test.mjs` |

## 4. 追溯关系

`FR-xx` / `DEC-xx` → `docs/TRACEABILITY.md`（双向矩阵）→ 测试文件与源码中的 `@spec` / `@decision` 锚点 → 中英双语提交备注中的 `[FR-xx][DEC-xx]` 标记。自动化校验命令：`node scripts/check-traceability.mjs`（或 `npm run trace`）。

## 5. 新增第一个需求时的操作清单

1. 按 `AGENTS.md` §2.6 完成头脑风暴（除非用户明确跳过）。
2. 在本文件新增 `FR-01`（以及必要的 `OUT-xx` / `DEC-xx`）并创建对应 `docs/ADR/DEC-xx.md`。
3. 在 `docs/TRACEABILITY.md` 补矩阵行，在源码注释补 `@spec` / `@decision` / `@guard` 锚点。
4. 先写失败测试（RED，用例名或文件头带 `FR-01`），再实现（GREEN），最后提交（附 `[FR-01]`）。
5. 运行 `node scripts/check-traceability.mjs` 确认全链一致。
