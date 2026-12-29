# 实施计划（SDD + TDD）

> **SDD 约束**：任务编号 `T01`… 稳定不复用；每个任务标注对应的 `FR-xx` / `DEC-xx`（见 [SPEC.md](./SPEC.md)），
> 代码改造前按 `AGENTS.md` §2.5 完成需求溯源。

## 阶段 1：立项

### T01：立意、规格与计划
- 文件：`docs/SPEC.md`、`docs/DESIGN.md`、`docs/PLAN.md`、`AGENTS.md`、`README.md`
- 对应：按需填写
- 验证：需求 ID 唯一、每项有追溯矩阵行与守护测试

## 阶段 2：TDD 实现循环

### T02：循环 1 — 静态页面、全文 RSS、sitemap 与 canonical
- 文件：`tests/site-output.test.mjs`、`src/verify-site.mjs`、`src/site/`
- 对应：`FR-01`、`FR-02`、`DEC-01`
- 验证：测试先 RED，实现后 GREEN；追溯校验通过；提交 `feat(site): ... | ... [FR-01][FR-02][DEC-01]`

### T03：循环 2 — 展示合规自动校验
- 文件：`tests/compliance.test.mjs`、`src/verify-site.mjs`
- 对应：`FR-03`、`DEC-02`
- 验证：测试先 RED，实现后 GREEN；提交 `feat(compliance): ... | ... [FR-03][DEC-02]`

### T04：循环 3 — GitHub Pages 部署工作流
- 文件：`tests/deploy-workflow.test.mjs`、`src/verify-workflow.mjs`、`.github/workflows/deploy.yml`
- 对应：`FR-04`
- 验证：测试先 RED，实现后 GREEN；提交 `feat(ci): ... | ... [FR-04]`

### T06：循环 4 — ima 白名单筛选器
- 文件：`tests/ima-whitelist.test.mjs`、`src/ima-whitelist.mjs`、`config/ima-whitelist.json`
- 对应：`FR-05`、`DEC-04`
- 验证：测试先 RED，实现后 GREEN；提交 `feat(ima): ... | ... [FR-05][DEC-04]`

### T07：循环 5 — ima 文章增量生成与自动推送
- 文件：`tests/ima-sync.test.mjs`、`src/ima-sync.mjs`、`scripts/run-ima-sync.mjs`
- 对应：`FR-06`、`FR-05`、`DEC-04`
- 验证：测试先 RED，实现后 GREEN；提交 `feat(ima): ... | ... [FR-06][FR-05][DEC-04]`

## 阶段 3：评审与收尾

### T05：三段式评审与合并
- 对应：全部 FR / DEC
- 验证：规格符合度 / 决策守护 / 代码质量三段式评审；`node --test tests/*.test.mjs`、`node scripts/check-traceability.mjs`、`node scripts/verify.mjs`、建站方案自检全部通过
