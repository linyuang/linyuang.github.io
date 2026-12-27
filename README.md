# 个人博客：Hugo + GitHub Pages

零托管费、自有域名、Markdown 源文件进 Git、可随时搬走的个人博客工程。项目采用 SDD + TDD 纪律，规格见 `docs/SPEC.md`，完整建站方案见 `docs/个人博客建站方案.md`。

## 目录结构

```
src/site/                    # Hugo 站点源码（Markdown 正文与图片分离）
  hugo.toml                  # 站点配置，上线前替换 baseURL
  content/posts/             # 文章 Markdown 源文件
  static/images/             # 图片与附件独立目录
  static/css/style.css       # 自建开源样式，无外链资源
  layouts/                   # 自建模板：首页/文章/归档/关于/404/全文 RSS
.github/workflows/deploy.yml # push main 自动构建并发布到 gh-pages
src/verify-site.mjs          # 产物完整性与展示合规校验器
src/verify-workflow.mjs      # 部署工作流校验器
tests/                       # 绑定 FR-xx 的 TDD 测试
scripts/verify.mjs           # 本地与 CI 共用的产物校验入口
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

## 二、上线步骤

1. **建仓库**：在 GitHub 新建仓库，默认分支设为 `main`。仓库名可用 `<用户名>.github.io`（用户站）或任意名称（项目站）。
2. **推代码**：
   ```bash
   git init
   git add .
   git commit -m "feat(blog): initial Hugo site with GitHub Pages workflow | 初始化 Hugo 博客与部署工作流 [FR-01][FR-02][FR-03][FR-04]"
   git branch -M main
   git remote add origin <你的仓库地址>
   git push -u origin main
   ```
3. **开启 Pages**：GitHub 仓库 → Settings → Pages → Build and deployment → Source 选 `Deploy from a branch`，Branch 选 `gh-pages` / `(root)`，保存。
4. **配自定义域名**（域名须注册在本人实名账号下，并开启自动续费）：
   - 修改 `src/site/hugo.toml` 的 `baseURL` 为你的自有域名；
   - 在 `src/site/static/CNAME` 写入同一个域名（或在 Settings → Pages → Custom domain 填写）；
   - DNS 把主域 CNAME 指向 `<用户名>.github.io`，`www` 301 到主域；勾选 Enforce HTTPS。
5. **首次验收**：推送后约 1–3 分钟查看 Actions 是否成功，访问自有域名核对首页、文章页、归档、关于、404、`index.xml`、`sitemap.xml`。

## 三、常用校验命令

| 命令 | 作用 |
|---|---|
| `node --test tests/*.test.mjs` | 全量 TDD 测试（12 项，纯本地夹具） |
| `node scripts/check-traceability.mjs` | SDD 追溯校验（SPEC / ADR / 锚点 / 测试 / 矩阵） |
| `node scripts/verify.mjs` | 校验部署工作流与构建产物（ERROR 须为 0） |
| `python3 ../check_personal_blog_site.py docs/个人博客建站方案.md` | 个人博客建站方案自检（ERROR 0 / WARN 0） |

## 四、内容与运维约定

- 栏目不超过 6 个、标签不超过 30 个；每篇含标题、日期、摘要、正文，正文用 Markdown 源文件。
- 评论默认审核后展示，并配至少一层反垃圾；统计优先无 Cookie 方案并在隐私政策写明口径。
- 站内不放二维码、外部联系方式与第三方水印；订阅走站内全文 RSS。
- 备份三份：Markdown 源文件进 Git、站点快照、图片独立存放，至少一份异地；每季度做一次恢复演练。
- 托管 0 元/年，域名 30–100 元/年；境外托管不承诺国内访问速度。

## 开发规范

本项目按 SDD（规格驱动开发）+ TDD（测试驱动开发）模式维护：

- 需求唯一事实源：[docs/SPEC.md](./docs/SPEC.md)（`FR-xx` / `OUT-xx` / `DEC-xx` 稳定编号）
- 专门写法决策依据：[docs/ADR/](./docs/ADR/)
- 双向追溯矩阵：[docs/TRACEABILITY.md](./docs/TRACEABILITY.md)
- AI Agent 与开发人员协作契约：[AGENTS.md](./AGENTS.md)
- 立意与计划：[docs/DESIGN.md](./docs/DESIGN.md)、[docs/PLAN.md](./docs/PLAN.md)
