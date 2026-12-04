# AGENT GUARDIAN — PHASE 07 REPORT

2026 年 12 月 4 日，北京时间。**V1.0.4 公网只读网站已发布，正式主网验收仍未完成。** Chain 56 Registry 为 NOT_DEPLOYED。源码同步等待 GitHub 写入认证。部署与主网业务交易等待负责人逐笔确认。

## 公网网站与环境

- [正式 HTTPS 只读站点](https://agent-guardian-rc.pages.dev/) 已验证 TLS、CSP 和 10 条前端路径。公网 Chrome 实际渲染了首页及 Passport 未部署状态。Cloudflare Pages 项目为 agent-guardian-rc，生产部署为 0330ae96-543d-4ec3-a8f7-3dce4654260b，部署代码提交为 54722e7072ced45a81accc52b05193c345b82566。
- 独立 D1 agent-guardian-rc-db 为 79e28666-e727-4a77-a0ba-01b6f0bcd5ae，3 个迁移通过。Cron Worker agent-guardian-rc-cron 已发布，版本 ee2853b8-38c3-4ea7-90ca-94f75ea741d2，每分钟触发。公网健康读取已核实 Cron 写入的成功心跳。
- Cloudflare 资源使用现有账号，未办理付费订阅或域名购买。现有 BNB Guardian V0.0.3 的正式项目及数据库保持独立，/healthz 实测返回 Chain 97 和新鲜心跳。 [旧站健康检查](https://bnb-guardian.pages.dev/healthz)
- 公网 Verify 核验了公开样本的真实 Agent ID。Scan 在 BSC 读取 4 项资产并生成报告哈希。HTTP 和 MCP 用 Chain 97 输入验证 WRONG_CHAIN 拒绝，均返回 DENY 和 broadcast=false。已部署 Policy 禁止无限授权的场景在 Chain 31337 实测，Chain 56 对应场景待合约与策略登记。 [公开运行配置](https://agent-guardian-rc.pages.dev/v1/ui/config) · [API 文档](API_REFERENCE.md)
- 公网 Passport、Policy 和 Stats 均返回 NOT_DEPLOYED。用户统计计数为 null。正式二维码路径已通过 HTTPS 路由验证，实时链上二维码分享等待已核验 Registry 和真实护照。 [统计接口](https://agent-guardian-rc.pages.dev/v1/agent/stats)

## GitHub、许可和测试

原创软件及技术文档采用 MIT，采用 Agent Guardian contributors 作为版权署名。小创 IP、Logo、图标和品牌资产保留独立权利，并按负责人授权用于网站与推广。Git 历史秘密扫描覆盖项目引用，7 项命中逐一核对为公开示例代币地址。GitHub HTTPS dry-run 缺少写入认证，开发分支提交保存在本地。远端 main 仍为 88b6736684781bcc277a4e963fe60edb7d446701。 [MIT 许可](../LICENSE) · [品牌告知](../NOTICE.md)

通过 **77 项 Node 与合约测试、13 项 Chrome 端到端测试，共 90 项**。包括 89 项基线及新增的本地 Registry 运行时代码检查。复核修改后的非 immutable 位置及无代码地址能被拒绝。完整 npm 审计 0 项。独立 solc 0.8.34 再编译，ABI、创建字节码、运行时模板和 immutable 位置均匹配。实际主网运行时代码、构造参数及 receipt 待部署后核验。 [冻结验证脚本](../scripts/deploy/verify-frozen-build.js) · [部署后只读校验](../scripts/deploy/check-mainnet.js)

## 主网授权与验收

| 项目 | 状态 |
| --- | --- |
| 初始签发者 | 负责人已批准无授权签发者，以 Self-reported Passport 为首发方式 |
| 正式构造参数 | 官方 Agent ID 为 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F。部署钱包与初始管理员地址待负责人确认 |
| 费用 | 预算上限为 **0.001 BNB**。12:37 北京时间使用公开占位地址只读估算 2,258,947 Gas × 0.05 gwei，约 0.00011294735 BNB，20% Gas 缓冲约 0.00013553685 BNB。正式地址确定后重新估算并交负责人审阅未签名草稿 |
| 发布与源码验证 | 阻塞于正式地址和逐笔授权。没有实际合约地址、BscScan 验证结果或主网部署回执 |
| 首次真实钱包写入 | 阻塞于 Registry 部署、本人官方钱包、预览及确认。Passport、Policy 主网哈希及扫码复核待完成 |
| 真实用户与赛事材料 | 公网统计入口可用，主网数据待部署与实际交互。提交材料草稿只记录已经取证的内容 |

负责人确认两个 Chain 56 公开地址后，生成精确费用和未签名部署稿。负责人核对 Chain ID 56、管理员、部署者、构造参数及最高费用后用自己控制的签名设备授权。完成后使用回执核验代码与角色，在 BscScan 验证源码，配置新站 Registry，再以自己持有 .ai 的钱包分别审阅 Passport 和 Policy 的交易参数。 [部署、回滚与签名步骤](MAINNET_RELEASE_CANDIDATE.md) · [真实钱包验收](AGENT_ID_INTEGRATION.md)

GitHub 使用具有该仓库写权限的账号运行官方 CLI 的浏览器登录。登录后核验分支规则、dry-run，再推送开发分支。 [GitHub 操作步骤](PHASE_06_5_OWNER_ACTIONS.md#github-仅同步开发分支)

## Cron 健康

首次公网健康检查返回 NO_SCHEDULED_RUN。触发器传播后首次调用记录了 MONITOR_OR_CHAIN_FAILED，随后北京时间 12:50:44 的排程调用成功写入心跳。公网 /healthz 复查返回 Chain 97、monitorFresh=true、transactionsSent=0。 [新站健康检查](https://agent-guardian-rc.pages.dev/healthz) [Cron 传播窗口](https://developers.cloudflare.com/workers/configuration/cron-triggers/#add-a-cron-trigger)

## 源码交付

GitHub 鉴权等待期间提供部署提交 54722e7072ced45a81accc52b05193c345b82566 的原始源码 ZIP。125 个文件逐项与 Git 对象比较。独立解包后秘密扫描 0 项，离线重装依赖并复跑 77 项 Node/合约测试及 Pages 构建成功。SHA-256 记入 SOURCE_INTEGRITY.txt。
