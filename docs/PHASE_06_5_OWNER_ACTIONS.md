# Phase 06.5 · 负责人授权与发布顺序

1. **开源与品牌。** 审阅 MIT 草稿，核定权利人、应用代码范围和 GitHub/BscScan 的发布许可。确认网站小创与 Logo 的展示及分发范围。 [MIT 草稿](MIT_LICENSE_DRAFT.md)
2. **GitHub 授权。** 用拥有 `259906573-ship-it/bnb-guardian` 写入权限的账号登录。优先用 [GitHub 官方 CLI](https://cli.github.com/) 的浏览器 OAuth，或连接仅授权该仓库的 GitHub App。最小为该仓库的 Contents 读写及 Metadata 读取，并满足目标开发分支规则。保持凭据在 GitHub/系统钥匙串。查看下方命令。
3. **Cloudflare 独立资源。** 授权在 Account `7f65a6a47b0fc5bdce2cf02f2e1205b9` 创建独立 Pages `agent-guardian-rc`、D1 `agent-guardian-rc-db` 和 Cron Worker `agent-guardian-rc-cron`。需要该账户 Pages、Workers Scripts、D1 写入权限。只有决定接入自有域名时才需要对应 Zone DNS 权限。新库及域名与现有 `bnb-guardian`、`bnb-guardian-monitor` 隔离。回退到新项目上一部署，或暂停新 Cron 并移除预览域名绑定。 [隔离部署与回滚](MAINNET_RELEASE_CANDIDATE.md#cloudflare-独立预览及回滚)
4. **主网授权。** 确认 Chain 56 管理多签、部署账户公开地址、实际预算上限和初始无签发者或指定签发者。重新生成最新未签名草稿并核对冻结产物。仅经明确授权后在负责人控制的硬件钱包执行。取得回执、核验合约、在 BscScan 公开验证源码。
5. **交互与提交。** 将核验 Registry 及 HTTPS origin 配置到候选站，复验公网 API、Cron 和 Passport 二维码。负责人以真实 .ai 钱包完成一次本人同意的交互，再核对回执、读回和计数。提交正式站点和合约，并邀请真实用户按产品用途操作。 [钱包验收](AGENT_ID_INTEGRATION.md#phase-065-主网验收清单)

## GitHub 仅同步开发分支

在仓库目录执行，授权后读取 viewer 权限和分支规则。若因仓库规则而拒绝，等待仓库管理者确认允许的推送路径。

```sh
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git --hostname github.com
gh repo view 259906573-ship-it/bnb-guardian --json viewerPermission,visibility
gh api repos/259906573-ship-it/bnb-guardian/rules/branches/agent-guardian-v1
git push --dry-run origin agent-guardian-v1:agent-guardian-v1
git push origin agent-guardian-v1:agent-guardian-v1
git ls-remote origin refs/heads/agent-guardian-v1 refs/heads/main refs/tags/baseline-v0.0.3
```

同步前核对当前工作树、秘密扫描和许可。正式部署另行授权。
