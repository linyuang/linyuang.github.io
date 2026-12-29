# DEC-03：阶段一使用 GitHub Pages 平台域名零成本上线

- 状态：已采纳（2026-12-29，用户明确放宽「自有域名」约束）
- 守护测试：`tests/domain-config.test.mjs`

## 背景

原《个人博客建站方案》把「域名注册在本人实名账号下、不拿平台二级域名当主站」列为硬规则（`docs/个人博客建站方案.md` 保留该目标规范）。用户确认先用 GitHub 提供的平台域名零成本上线，把「ima 学习目录 → 每日自动更新 → Pages 发布」链路跑通，后续再决定是否购买自有域名。GitHub Pages 对免费公共仓库提供默认域名并自动签发 HTTPS，用户站 `<用户名>.github.io` 无需注册域名、无需 DNS 与备案。

## 决策

1. 阶段一使用用户站 `https://linyuang.github.io/`，仓库名 `linyuang.github.io`，托管费 0 元/年。
2. `src/site/hugo.toml` 的 `baseURL` 是主域唯一事实源；`scripts/verify.mjs` 通过 `readBaseURLFromHugoConfig` 读取它，不再在校验脚本中写死域名。
3. 平台域名阶段不创建 `src/site/static/CNAME`，不配置 DNS。
4. `docs/个人博客建站方案.md` 作为「自有域名终态」规范文档保留，其自检结果仍为 ERROR 0 / WARN 0；本 ADR 记录阶段一的显式偏离，不篡改规范文档来绕过自检。

## 取舍

- 得：0 元成本、免实名域名与 DNS、免备案、可立即上线并验证整条自动化链路。
- 失：地址归属平台；日后更换托管或切自有域名时，RSS 订阅地址与外链会变化，需保留旧路径 301 映射与旧站过渡期。
- 迁移成本可控：正文为 `src/site/content/` 下的 Markdown 源文件并进 Git，切换域名只需改 `baseURL`、新增 `static/CNAME` 与 DNS 解析，不涉及内容迁移。

## 禁止回退提示

不得在 `scripts/verify.mjs` 或校验器中重新写死校验域名；任何域名变更必须先改 `hugo.toml` 并同步跑 `node scripts/verify.mjs` 与 `node --test tests/*.test.mjs`，保证 canonical、全文 RSS 与 sitemap 指向同一主域。若后续接入自有域名，应新增决策记录并保留本 ADR 作为阶段历史。
