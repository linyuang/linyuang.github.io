/**
 * GitHub Pages 部署工作流校验器（FR-04）
 * 主流程：读取 workflow YAML → 核对触发分支、Hugo 构建、gh-pages 发布与密钥安全。
 * 设计约束：只做文本级静态检查，不调用 GitHub API。
 */
import { existsSync, readFileSync } from 'node:fs';

// @spec FR-04 @guard tests/deploy-workflow.test.mjs
/**
 * 校验部署工作流文件。
 * @param {string} workflowPath .github/workflows/deploy.yml 路径
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function verifyWorkflow(workflowPath) {
  if (!existsSync(workflowPath)) return { ok: false, errors: ['缺少部署工作流文件'] };
  const text = readFileSync(workflowPath, 'utf8');
  const errors = [];

  if (!/push:\s*\n\s*branches:\s*\[[^\]]*\bmain\b[^\]]*\]/.test(text)
    && !/push:[\s\S]*?branches:\s*\n\s*-\s*main\b/.test(text)) {
    errors.push('工作流须在 push 到 main 时触发');
  }
  if (!/peaceiris\/actions-hugo@/.test(text)) errors.push('缺少 Hugo 构建 action');
  if (!/hugo\s+--minify/.test(text)
    || !/--source\s+\.\/src\/site/.test(text)
    || !/--destination\s+["']?(?:\.\/public|\$GITHUB_WORKSPACE\/public|\$\(pwd\)\/public)/.test(text)) {
    errors.push('缺少从 ./src/site 构建 Hugo 并输出到仓库根 public 的命令');
  }
  if (!/peaceiris\/actions-gh-pages@/.test(text)) errors.push('缺少 gh-pages 发布 action');
  if (!/publish_dir:\s*\.\/public/.test(text)) errors.push('发布目录须为 ./public');
  if (!/publish_branch:\s*gh-pages/.test(text)) errors.push('发布分支须为 gh-pages');
  if (!/secrets\.GITHUB_TOKEN/.test(text)) errors.push('须使用内置 GITHUB_TOKEN');
  if (/\b(?:ghp_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{20,})/.test(text)) {
    errors.push('不得硬编码个人访问密钥');
  }

  return { ok: errors.length === 0, errors };
}
