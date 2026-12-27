# DEC-01：选用 Hugo 而非 Hexo 作为静态站生成器

- 状态：已采纳
- 守护测试：`tests/site-output.test.mjs`

## 背景

个人博客以 Markdown 写作为主，目标是零托管成本、构建快、五年后可迁移。候选为 Hugo 与 Hexo。

## 决策

采用 Hugo Extended：
1. 单二进制分发，本地与 GitHub Actions 均无需安装 Node 依赖树；
2. 全站构建秒级完成（远超 60 秒验收线）；
3. 内置全文 RSS（`index.xml`）与 `sitemap.xml`，无需插件拼装；
4. 文章以 Markdown 源文件存放在 `src/site/content/`，无数据库锁定。

## 取舍

Hexo 主题生态更大、Node 开发者更熟悉，但每次部署需安装 npm 依赖且构建慢于 Hugo；本项目的核心诉求是长期可搬与低维护，因此选 Hugo。

## 禁止回退提示

不得在未修订本 ADR 与 `docs/SPEC.md` 的情况下将生成器替换为依赖数据库或私有 Closed-source 托管脚本；替换生成器必须保持 `FR-01` / `FR-02` 全部输出契约与 `tests/site-output.test.mjs` 全绿。
