# AGENT GUARDIAN — PHASE 06.5 REPORT

**CONDITIONAL GO · V1.0.4**。候选已通过本地技术验收，可提交负责人授权。正式发布仍需要开源许可、独立 Cloudflare 资源及主网部署授权。Chain 56 Registry 为 NOT_DEPLOYED。实际部署、BscScan 源码验证和真实钱包验收完成后才能提交完整参赛材料。

2026 年 12 月 4 日，北京时间。分支 agent-guardian-v1，基线 4486bd272d07c8a50f39d1350c422d9940afd3c4，实现提交 958eba8868e66579331eb9c0a3e09bd0e512ddb5。最终交付提交、Bundle 和源码 ZIP 的哈希见交付目录 INTEGRITY.txt。

## 阻碍前后对比

| 优先级 | 处理前 → 当前状态 | 生产、赛事及资产影响 | 发布门槛与替代证据 | 负责人操作 |
| --- | --- | --- | --- | --- |
| P0 · 开源与 GitHub | 公共旧分支缺新源码，根 LICENSE 缺失 → 本地源码齐备、MIT 草稿待批、GitHub 写入未恢复 | 影响源码发布、比赛要求的 BscScan 开源及品牌权利，不涉及资产转移 | 发布前批准许可。可先审阅可克隆 Bundle 和源码 ZIP | 确认权利人及品牌范围。OAuth 登录后查分支规则并同步 |
| P0 · Cloudflare 公开环境 | 认证失效和 Cron 失败 → OAuth 读查恢复，隔离 Workerd 实际读链及 Cron 通过 | 影响公网入口和参赛链接。错误 Registry 会影响用户核验 | 发布前授权新资源并实测公开 TLS、Host、API 与 Registry。已有本地 HTTPS 证据 | 批准独立 Pages、D1、Cron Worker 和域名 |
| P0 · 主网 Registry 与钱包 | 无合约 → ABI、独立编译、未签名费用估算与回执核验齐备 | 直接影响主网交互、参赛资格和用户 Gas | 用已确认的网络、账户和预算署名授权。主网部署、公开源码、真实钱包与扫码按真实证据验收 | 核定多签、部署账户、预算及本人 .ai 钱包 |
| P1 · Zod | 3 条高危 → 补丁版，全量与生产依赖审计 0 项 | 原风险涉及构建可用性，生产请求和资产操作不经过 Hardhat | 已验证项目兼容并比对制品。升级工具链时重跑 | 当前无操作 |
| P1 · 归档 Fork | 默认 missing trie node → 默认和最近固定块 Fork 均未通过。真实主网读链和 Chain 31337 业务通过 | Fork 缺口影响复现深度。归档 RPC 影响历史用户统计完整性 | 首发前接受固定块真读链、本地业务、独立编译与部署 dry-run 的组合证据。历史身份缺失标未知 | 如需补足历史取证，提供获批归档节点 |
| P2 · Docker | Registry 或鉴权 EOF → 保留 Dockerfile，镜像复验延期 | 正式 Pages、Worker、D1 与 Solidity 编译均不依赖 Docker | 生产构建有独立通过证据 | 发布后复验 |
| P2 · 30 个持证用户 | 无主网合约 → 聚合入口、索引工具和邀请路径已准备 | 影响创新奖门槛，用户自主承担实际交互 Gas | 仅用真实链上事件、身份和回执统计。当前无主网数据 | 发布后邀请真实持证用户使用 |

## GitHub 与 Cloudflare

- Git remote 指向指定仓库。公开 Git 读取只返回 main，提交为 88b6736684781bcc277a4e963fe60edb7d446701。基线标签保存在本地与 Bundle。HTTPS dry-run 缺少凭据，本机未检测到可用 gh/Git Credential Manager，osxkeychain 已配置但无对应记录。SSH 返回 Permission denied (publickey)，GitHub 连接器要求重新授权。公开规则 API 遇 403 限流，账号写入与分支保护须在登录后核对。旧分支含旧后端，新合约、前端、API/MCP、安全和构建测试文档均在本地候选分支。 [负责人授权操作](PHASE_06_5_OWNER_ACTIONS.md)
- Wrangler 临时直连恢复 OAuth 读查，权限清单包含 Pages、Workers Scripts 和 D1 write。已核验 Account 7f65a6a47b0fc5bdce2cf02f2e1205b9、Pages bnb-guardian 的生产 main 发布 86530465-f87b-4984-ad13-c7232e412e87、Worker bnb-guardian-monitor 的部署 fbc7a1bc-a4dc-416a-a43e-e9a6183ec8b1，及 D1 eeadc0e5-5e6c-4a10-bd7a-e038557d8db6。仓库配置 Cron 每分钟，远端健康读到新鲜排程心跳和 V0.0.3/Chain 97。探测为只读，远端写入需另行授权。 [现有正式健康入口](https://bnb-guardian.pages.dev/healthz)
- 隔离 D1 通过三个迁移。本地 HTTPS Pages 与 Workerd 通过十条 SPA、CSP、Chain 97 Cron、/healthz、BSC Verify、Scan、Precheck、MCP。修复 RPC fetch 重定向兼容，3xx 继续拒绝。Passport、Policy 和 Stats 未部署时返回 NOT_DEPLOYED 与空链上证据。二维码已通过隔离测试桩和独立解码，正式公网扫码在配置 HTTPS 与实际 Registry 后验收。 [Cloudflare 发布及回滚](MAINNET_RELEASE_CANDIDATE.md)

## 安全、主网身份与回归

- Zod 从 3.25.76 锁到 4.6.6，CVE-2023-54404 / GHSA-mrhx-c7xc-m3w5 的三个审计路径归零。兼容性覆盖本项目 Hardhat 的实际运行路径。独立 solc 复编的 ABI、创建字节码、Runtime 模板及 immutables 与冻结产物一致。Slither 0.11.6 重跑 12 项提示，0 高危。 [安全与许可证复核](PHASE_06_5_SECURITY.md)
- 默认 Fork 返回 missing trie node。PublicNode 固定块 137307147 已完成 EDR 初始化和代码查询，后续身份调用返回缺少回退数据。1RPC 深历史状态不可用。主网替代验证在 BNB Chain 与 PublicNode 近期固定区块读到 Chain 56、8,756 字节官方 Agent ID runtime、真实持有者余额 1、无身份地址余额 0，正反向 .ai 匹配。本地 Chain 31337 覆盖 Passport、Policy、签发、撤销、身份故障及权限边界，部署后的 runtime 模板匹配。替代路径验证真实接口和本地合约行为。实际 BSC 写入、确认和历史归档仍需对应证据。 [官方 Agent ID ABI](https://docs.space.id/agent-id)
- 通过 **76/76 Node 与合约测试**及 **13/13 Chrome 端到端测试**，共 **89 项**。其中 74 项为既有回归，两项分别覆盖统计隔离和 RPC 重定向。Fork 单独失败记录。Docker 支持保留，镜像复验延期。

## 冻结合约、费用与钱包

构造参数为官方 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F 与由负责人核定的初始管理员。Solidity 0.8.34+commit.80d5c536，Cancun，优化器 200 runs。Creation Keccak-256 为 0x751d6331d7028c528d90a1a4ba2fc94c6e99a6eb3d173d9fd1c38c29fcd839dd。Runtime 模板为 0xcc3eb93ff50971caf46cfdd846a9f9a2a5a9d80ac5023d51cdd3560802c925f7。实际部署后另比对填充的 immutable 和域。候选含源码、ABI、Standard JSON、字节码及 OpenZeppelin 告知。

只读估算 **2,258,947 Gas Units × 0.05 gwei = 0.00011294735 BNB**。20% Gas 缓冲参考 **0.00013553685 BNB**。以公开占位地址 dry-run，Maximum Approved Budget 待负责人批准。正式命令固定 Chain 56，经两分钟草稿与预算校验后由负责人 Ledger 签名。部署后用 check-mainnet.js 核验回执、实际创建输入、运行时代码、官方 Agent ID、EIP-712 域及初始管理员。管理函数为 setIssuer、transferOwnership、acceptOwnership，renounceOwnership 禁用。合约业务为非托管。 [部署命令及 BscScan 验证](MAINNET_RELEASE_CANDIDATE.md)

已重新核对官方钱包 Developer Mode 和 CLI，状态查询返回 50001001、fetch failed。真实持有者按本人 App/CLI 预览、核对零 value 和 Gas，再确认并核验 Passport/Policy 回执和预检查。本阶段真实读链与本地写入证据分开。 [钱包验收步骤](AGENT_ID_INTEGRATION.md)

## 真实用户统计

GET /v1/agent/stats 输出部署状态、Registry 地址、独立 Passport/Policy/已核验 Agent ID 地址数、成功业务交易数、索引高度和更新时间。当前计数及检查点均为 null。索引通过成功链上回执和事件核实，按钱包及交易哈希去重，以事件区块结束时的 Agent ID 作为项目证据。归档身份查询失败标记未知。官方比赛窗口为北京时间 **11 月 18 日 16:00 至 12 月 9 日 16:00**。创新奖要求产品上线并至少 30 个持证地址实际交互，遵从主办方最终资格判定。 [统计方法](MAINNET_RELEASE_CANDIDATE.md#比赛链上用户统计) · [Binance 正式规则](https://www.binance.com/en/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf)

## A–M 发布检查

| 检查 | 当前状态 |
| --- | --- |
| A · GitHub 公开源码准备 | DONE 本地。BLOCKED 远端写入与许可 |
| B · Cloudflare 发布能力 | DONE OAuth 读查、隔离 HTTPS 与真读链。远端预览待批准 |
| C · 合约安全 | DONE 内部审查与冻结比对 |
| D · 开发依赖 | DONE 全量与生产审计 0 项 |
| E · 主网身份 | DONE 固定块与浏览器真实只读 |
| F · 构造参数 | DONE 官方身份地址，管理员待批准 |
| G · 部署费用 | DONE 只读快照，预算上限待批准 |
| H · BscScan | DONE 验证资料，实际公开验证待部署 |
| I · 钱包 | DONE 官方流程和本地生命周期，真实写入待部署与本人授权 |
| J · 用户统计 | DONE 公开接口及索引，真实计数待部署 |
| K · 完整测试 | DONE 89 项，Fork 独立失败并做替代验证 |
| L · 发布及回滚 | DONE 隔离配置、命令和回滚手册 |
| M · 许可 | TODO 负责人确认 MIT 权利人及品牌范围 |

## 独立交付

完整 Git Bundle 在独立目录克隆并核对最终 HEAD、树与基线。源码 ZIP 独立解包校验后重新安装依赖、运行核心测试并构建 Pages。文件大小和 SHA-256 见 INTEGRITY.txt。Bundle 仅包含项目开发分支、main 和基线标签。源码 ZIP 排除环境文件、数据库、安装依赖、历史二进制档案及其他非必要资料。Gitleaks 脱敏复扫，历史命中均为示例中的公开代币地址。

给 ChatGPT 独立审查时，在对话附件入口上传原始 **agent-guardian-V1.0.4-source.zip**，可同时附本 Markdown 报告和完整性清单。需要完整提交历史时，直接上传原始 Bundle 文件。 [负责人操作清单](PHASE_06_5_OWNER_ACTIONS.md)
