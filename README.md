# 个人博客：Hugo + GitHub Pages

零托管费、Markdown 源文件进 Git、可随时搬走的个人博客工程。阶段一使用 GitHub Pages 平台域名 `https://linyuang.github.io/`（DEC-03），后续可平滑切换自有域名。项目采用 SDD + TDD 纪律，规格见 `docs/SPEC.md`，完整建站方案见 `docs/个人博客建站方案.md`。

## 目录结构

```
src/site/                    # Hugo 站点源码（Markdown 正文与图片分离）
  hugo.toml                  # 站点配置，baseURL 为主域唯一事实源（DEC-03）
  content/posts/             # 文章 Markdown 源文件
  static/images/             # 图片与附件独立目录
  static/css/style.css       # 自建开源样式，无外链资源
  layouts/                   # 自建模板：首页/文章/归档/关于/404/全文 RSS
.github/workflows/deploy.yml # push main 自动构建并发布到 gh-pages
src/verify-site.mjs          # 产物完整性与展示合规校验器
src/verify-workflow.mjs      # 部署工作流校验器
tests/                       # 绑定 FR-xx 的 TDD 测试
scripts/verify.mjs           # 本地与 CI 共用的产物校验入口
src/ima-whitelist.mjs        # ima 白名单筛选器（FR-05 / DEC-04）
config/ima-whitelist.json    # ima 同步白名单，默认拒绝
docs/                        # SPEC / ADR / 追溯矩阵 / 设计 / 计划 / 建站方案
```

## 一、本地写作与预览

已准备好 Hugo Extended 0.152.2 二进制：`.tools/hugo/hugo.exe`（未纳入 Git，CI 会自动安装）。

```bash
# 新建文章（草稿），填好 description、categories、tags 后将 draft 改为 false
.tools/hugo/hugo.exe new posts/my-post.md --source ./src/site

# 本地预览（默认 1313 端口）
.tools/hugo/hugo.exe server --source ./src/site

# 构建到仓库根目录 public 并校验
.tools/hugo/hugo.exe --minify --source ./src/site --destination "$(pwd)/public"
node scripts/verify.mjs
```

PowerShell 中把 `"$(pwd)/public"` 换成 `$PWD\public`。

## 二、上线与后续切换自有域名

阶段一（当前，DEC-03）：仓库 `linyuang.github.io`，站点地址 `https://linyuang.github.io/`，0 元/年，免域名注册、免 DNS、免备案。

```bash
gh repo create linyuang.github.io --public --source=. --remote=origin
git push -u origin main
```

推送后 GitHub Actions 自动构建 Hugo、运行 `node scripts/verify.mjs` 并发布到 `gh-pages` 分支；用户站通常自动开启 Pages，若未生效可在 Settings → Pages → Build and deployment 中把 Source 设为 `Deploy from a branch`、Branch 选 `gh-pages` / `(root)`。首次验收：访问 `https://linyuang.github.io/` 核对首页、文章页、归档、关于、404、`index.xml`、`sitemap.xml`。

后续切换自有域名时（`docs/个人博客建站方案.md` 为终态规范）：在本人实名账号下注册并开启自动续费，改 `src/site/hugo.toml` 的 `baseURL`、新增 `src/site/static/CNAME`、设置 DNS（主域 CNAME 指向 `<用户名>.github.io`，`www` 301 到主域）并勾选 Enforce HTTPS，同时保留旧路径 301 与旧站过渡期。

## 三、ima 自动同步（每日 23:00）

WorkBuddy 定时自动化每天 23:00 从 ima「yuang的知识库」的「学习」目录采集合白名单的笔记，写入 `.ima-sync/input.json` 后执行：

```bash
node scripts/run-ima-sync.mjs
```

流程：白名单二次校验 → 占位草稿过滤与正文清洗 → `ima_media_id` + SHA-256 增量比对 → Hugo 构建 → 产物/测试/追溯校验 → `git commit & push`；任一校验失败即回滚本次写入，不提交推送。白名单在 `config/ima-whitelist.json`（默认拒绝、拒绝优先、按文件夹递归放行），`idDirectory` 保存文件夹与文档的 ID 对照表；要增删放行范围直接告诉 WorkBuddy 即可。

## 四、常用校验命令

| 命令 | 作用 |
|---|---|
| `node --test tests/*.test.mjs` | 全量 TDD 测试（12 项，纯本地夹具） |
| `node scripts/check-traceability.mjs` | SDD 追溯校验（SPEC / ADR / 锚点 / 测试 / 矩阵） |
| `node scripts/verify.mjs` | 校验部署工作流与构建产物（ERROR 须为 0） |
| `python3 ../check_personal_blog_site.py docs/个人博客建站方案.md` | 个人博客建站方案自检（ERROR 0 / WARN 0） |

## 五、内容与运维约定

- 栏目不超过 6 个、标签不超过 30 个；每篇含标题、日期、摘要、正文，正文用 Markdown 源文件。
- 评论默认审核后展示，并配至少一层反垃圾；统计优先无 Cookie 方案并在隐私政策写明口径。
- 站内不放二维码、外部联系方式与第三方水印；订阅走站内全文 RSS。
- 备份三份：Markdown 源文件进 Git、站点快照、图片独立存放，至少一份异地；每季度做一次恢复演练。
- 阶段一托管与域名均 0 元/年；后续切自有域名约 30–100 元/年；境外托管不承诺国内访问速度。
- ima 同步默认拒绝，仅放行 `config/ima-whitelist.json` 中 `allowedFolderIds` / `allowedMediaIds` 命中的文档；`denied*` 优先级最高，占位草稿与过短正文自动跳过。

## 开发规范

本项目按 SDD（规格驱动开发）+ TDD（测试驱动开发）模式维护：

- 需求唯一事实源：[docs/SPEC.md](./docs/SPEC.md)（`FR-xx` / `OUT-xx` / `DEC-xx` 稳定编号）
- 专门写法决策依据：[docs/ADR/](./docs/ADR/)
- 双向追溯矩阵：[docs/TRACEABILITY.md](./docs/TRACEABILITY.md)
- AI Agent 与开发人员协作契约：[AGENTS.md](./AGENTS.md)
- 立意与计划：[docs/DESIGN.md](./docs/DESIGN.md)、[docs/PLAN.md](./docs/PLAN.md)
