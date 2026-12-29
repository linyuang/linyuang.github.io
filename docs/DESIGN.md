# 立意与立案：2026-12-27-10-01-43

> 唯一事实源见 [SPEC.md](./docs/SPEC.md)；本文件只记录立意、架构与由来，不重复定义需求 ID。

## 1. 立意（Why）

个人博客：Hugo + GitHub Pages，阶段一平台域名（DEC-03，后续可切自有域名），Markdown 源文件与 Git 备份，离线可迁移

## 2. 工程纪律

本项目采用 SDD（规格驱动开发）+ TDD（测试驱动开发）双轮模式：
- 所有需求以 `FR-xx` / `OUT-xx` / `DEC-xx` 稳定编号沉淀在 `docs/SPEC.md`；
- 专门写法以 ADR 记录，防止后续重构时无意回退；
- 每次实现先 RED 后 GREEN，提交前执行追溯校验与全量验证。

## 3. 公共 API 契约（立项后补充）

- `verifySite(publicDir, { baseURL })` → `{ ok, errors, pages }`：校验构建产物的页面、全文 RSS、sitemap、canonical 与展示合规（FR-01 / FR-02 / FR-03）。
- `readBaseURLFromHugoConfig(configPath)` → `string`：从 `hugo.toml` 读取主域，避免校验脚本与站点配置两处不一致（DEC-03）。
- `filterByWhitelist(items, whitelist)` / `isPublishable(doc, whitelist)` / `selectDocuments(items, whitelist)`：按 `config/ima-whitelist.json` 做默认拒绝、拒绝优先的文件夹/单篇筛选与占位草稿过滤（FR-05 / DEC-04）。
- `planSync(docs, whitelist, postsDir, date)` / `applySync(plan, postsDir)`：基于 `ima_media_id` 与正文 SHA-256 生成增量计划并落盘 Hugo 文章（FR-06）。
- `verifyWorkflow(workflowPath)` → `{ ok, errors }`：校验部署工作流的触发、构建、发布与密钥安全（FR-04）。

## 4. 架构（立项后补充）

```
src/site (Markdown + 自建模板)
        │ hugo --minify --source ./src/site --destination "$GITHUB_WORKSPACE/public"
        ▼
public/ ──► scripts/verify.mjs ──► peaceiris/actions-gh-pages ──► gh-pages ──► GitHub Pages
```

文章与图片分离，无数据库；评论与统计默认外接并遵循审核与告知约束（DEC-02）。

## 5. 迭代路线（绑定 SPEC ID）

| 循环 | 目标 | 守护测试 |
|---|---|---|
| 1 | FR-01 / FR-02 / DEC-01：静态页面与订阅输出 | `tests/site-output.test.mjs` |
| 2 | FR-03 / DEC-02：展示合规与商业标注 | `tests/compliance.test.mjs` |
| 3 | FR-04：GitHub Pages 部署工作流 | `tests/deploy-workflow.test.mjs` |
| 4 | FR-02 / DEC-03：baseURL 单一事实源与平台域名 | `tests/domain-config.test.mjs` |
| 5 | FR-05 / DEC-04：ima 文件夹与单篇白名单筛选 | `tests/ima-whitelist.test.mjs` |
| 6 | FR-06：ima 文章增量生成与哈希去重 | `tests/ima-sync.test.mjs` |

## 6. 已知限制

- 境外托管不承诺国内访问速度；自定义域名与 HTTPS 证书签发需用户自行完成。
- 首次恢复演练与线上流量数据须上线后实测填报，不在方案中虚构。
