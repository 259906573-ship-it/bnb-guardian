# Agent Guardian V1.0.7 开发进度

## Registry 接入与独立计数

V1.0.7 公开 Passport 与 Policy 登记参数、真实回执费用和 Binance Agentic Wallet 确认流程。新增 HTTP/MCP 免费成功调用计数，与链上回执及去重 Agent ID 地址分别显示。调用统计从启用时开始，只保留日期、协议、工具和汇总次数。 [主网接入教程](REGISTRY_INTEGRATION.md) · [公开看板](https://agent-guardian-rc.pages.dev/stats)

## Agent 接入

V1.0.6 提供可直接抓取的 `/agents`、`/agent.json`、`/llms.txt`、`/SKILL.md` 和冻结 ABI。Agent 可用 Chain 56 运行时代码哈希核对来源，再通过只读 RPC、HTTP 或 MCP 验证身份、检查风险和审查未签名提案。Chain 56 继续使用 V1.0.4 Registry。 [接入说明](DEVELOPER_QUICKSTART.md)

链上统计增加 UTC 日新增及跨日复用率。独立 Pages 可采集 `/agents` 的汇总来源类别。访问计数与链上用户、交易及比赛资格分开。

## Phase 08–09

V1.0.5 增加双语新手登记指引、公开链上统计和中英文护照分享文案。Chain 56 合约保持 V1.0.4 冻结产物。新增第三方 Agent 的 HTTP / MCP 只读示例，并公开真实部署和业务回执。 [新手教程](USER_GUIDE_CN.md) · [开发者接入](DEVELOPER_QUICKSTART.md) · [黑客松主网证据](HACKATHON_EVIDENCE.md)

正式公告要求应用创新奖项目上线且在提交期获得至少 30 个合格独立地址的真实交互。公网站点展示自有索引快照，主办方负责最终统计。 [项目看板](https://agent-guardian-rc.pages.dev/stats) · [活动公告](https://www.binance.com/en-AE/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf)

## Phase 07.2 历史验收

2026 年 12 月 4 日，北京时间。Phase 07.2 主网核心流程已验收，Agent Guardian V1.0.4 状态为 **LIVE**。Registry 已完成 BscScan 源码验证，正式站点已接入。 [部署回执](https://bscscan.com/tx/0xd8991e956bdd8ca60503905f58cb1a20d2ab2f2088d78ac9649c88edc949cb7f) · [公网网站](https://agent-guardian-rc.pages.dev/)

| 范围 | 状态 | 验收 |
| --- | --- | --- |
| 许可与安全 | DONE | MIT 及品牌权利告知已落地，秘密扫描和完整依赖审计通过 |
| Cloudflare 站点 | DONE | 独立 Pages、D1、Cron Worker 与健康通过。HTTPS、真实身份及扫描、HTTP/MCP 错误网络拒绝已验 |
| GitHub 同步 | DONE | 开发分支远端提交 `e0e664ac827940577514b053c3a28d21c193556f`，原始 `main` 已核对 |
| Registry 运行时 | DONE | 冻结复编一致，已核验主网实际运行时代码哈希 |
| 主网 Registry 部署 | DONE | `0xDCe03257Eb55071257a64a5ba255563dE8d566f9`，实际费用 `0.000114985837817024 BNB` |
| BscScan 及站点接入 | DONE | BscScan 匹配字节码及 ABI，公网读取正式 Registry 和 HTTPS 护照域名，旧版健康正常 |
| 主网钱包与统计 | DONE | `builder.ai` 的 Passport 和 Policy 均已验收，HTTPS 二维码实测通过。统计为 1 名用户、2 笔业务交易 |
| 公网交易预检查 | DONE | HTTP 与 MCP 按实际链上 Policy 拒绝了超出单笔限额的 1 wei 提案，两端均返回 `DENY`、`SINGLE_NATIVE_LIMIT`、`broadcast:false` |
| 回归 | DONE | 最终 Node/合约 77/77，Chrome 13/13，OKX 本地部署控制台 15/15 |

## Phase 06.5 历史记录

2026 年 12 月 4 日，北京时间。Phase 06.5 结论 **CONDITIONAL GO**。实现提交 958eba8868e66579331eb9c0a3e09bd0e512ddb5。正式主网 Registry 为 NOT_DEPLOYED。 [发布验收](PHASE_06_5_REPORT.md) · [负责人操作](PHASE_06_5_OWNER_ACTIONS.md)

| 范围 | 状态 | 验收 |
| --- | --- | --- |
| 安全与兼容 | DONE | Zod 4.6.6，全量与生产审计 0 项，完成独立 Solidity 编译及 Slither |
| 回归与 Cloudflare | DONE | Node/合约 76/76，Chrome 13/13，Workerd HTTPS、D1、Cron 和 API 实测 |
| 主网身份及候选 | DONE | 两个 RPC 固定块替代验证。Fork 失败单独记录。ABI、字节码、Standard JSON 与费用估算齐备 |
| 统计 | DONE | GET /v1/agent/stats，当前未部署且计数为空 |
| 正式发布授权 | TODO | GitHub、MIT 和品牌授权，独立 Cloudflare 资源、主网账户和预算 |
| 主网与比赛验收 | TODO | 部署、BscScan、正式 HTTPS、真实钱包和扫码、真实用户统计 |

## Phase 05–06 历史记录

2026 年 12 月 4 日，北京时间。Phase 05–06 发布候选已进入本地验收，正式发布结论 **NO-GO**。实现提交 `05c95c03e28459f5888634003efe579182b4e74c`。详见 [系统联调及安全审查](PHASE_05_06_REPORT.md) 和 [发布候选](MAINNET_RELEASE_CANDIDATE.md)。

| 范围 | 状态 | 验收 |
| --- | --- | --- |
| Phase 04 回归与补充 | DONE | 基线 68/68，报告和截图保留 |
| Phase 05 前端与接入 | DONE | 新手引导、扫描摘要、Policy、Precheck 绑定、Quick Start、双语和移动端 |
| Passport 公开核验 | IN PROGRESS | 本地分享卡及 HTTPS 测试桩二维码已验，真实 Registry 与正式域名待配 |
| 内部安全与环境 | DONE | Slither、权限和生命周期检查、Node/合约 74/74 和 Chrome 13/13 |
| 发布候选和统计 | IN PROGRESS | ABI、Standard JSON、字节码、费用、统计工具已生成。公网预览和主网钱包待验 |
| 依赖、归档 Fork、GitHub 与 Cloudflare | BLOCKED | 高危开发依赖、归档历史数据及远端认证待处理，旧正式服务保持运行 |
| Phase 07 正式部署 | TODO | 处理阻碍后提交部署审批 |

## Phase 04 历史记录

2026 年 12 月 4 日，北京时间。分支 `agent-guardian-v1`，Phase 04 实现 Commit `5d61900bdabb667a03167b0c8da98999e4959073`。验收见 [Phase 04 报告](PHASE_04_REPORT.md)。

| 任务 | 状态 | 验收 |
| --- | --- | --- |
| 04.01 首页与品牌 | DONE | 八页面入口、自建 Landing、授权小创品牌图、favicon、PWA 资源 |
| 04.02 身份验证 | DONE | BSC 主网真实地址和 .ai 关联实测；名称单查保护钱包地址 |
| 04.03 Dashboard | DONE | 从实际扫描与本地 Registry 读回，支持空分、异常及复查 |
| 04.04 Agent Scan | DONE | 真实 BSC 查询、覆盖、风险详情、规则降级和 JSON 下载 |
| 04.05 Passport | DONE | 本地记录读回、摘要验证、更新草稿和分享图片 |
| 04.06 Policy | DONE | 链上读取、复算策略摘要、交互编辑和未签名操作 |
| 04.07 Precheck | DONE | 两种模式、四个演示、三态判断和有效期 |
| 04.08 Developers | DONE | 四类可复制接入示例及 MCP 实际调用 |
| 04.09 钱包流程 | DONE | 官方 App、CLI 预览及本人确认指引；实际主网写入另行验收 |
| 04.10 Node / Cloudflare | DONE | 隔离 Workerd 和 Node 验收；生产保持原状 |
| 04.11 双语和移动端 | DONE | EN/简中，375、390、768、1024、1440 px 自动检查 |
| 04.12 前端安全 | DONE | CSP、XSS 转义、超时、状态隔离和未部署状态验证 |
| 04.13 四条产品路径 | DONE | 真实 BSC 只读、本地合约和 MCP 安全决策 |
| 04.14 测试与截图 | DONE | 原有 68/68，Chrome Playwright 8/8；9 张运行截图及 1 张分享卡 |
| 04.15 GitHub 同步 | BLOCKED | HTTPS 写入凭据缺失，本地提交、截图和完整 Git bundle 已保存 |
| 04.15 存量环境问题 | BLOCKED | BSC Fork 归档、Hardhat 开发审计项和全新 Docker 镜像构建仍待验证 |
| Phase 05 主网完整联调 | TODO | 须确认部署和真实钱包操作权限 |

备份 `.git/bnb-guardian-phase01-phase04.bundle`，可运行 `git bundle verify` 校验。

## Phase 03 历史记录

2026 年 12 月 4 日，北京时间。分支 `agent-guardian-v1`，Phase 03 实现 Commit `44b4e0cf4d7054abcce3221fc487c17c512cd730`。验收见 [Phase 03 报告](PHASE_03_REPORT.md)。

| 任务 | 状态 | 验收 |
| --- | --- | --- |
| 03.01 主网余额与元数据 | DONE | 真实 Chain 56 样本读取 BNB、WBNB、USDT、USDC |
| 03.02 当前授权风险 | DONE | 实测 5 组 Token/Spender，本地用例覆盖额度正常、无限和已归零 |
| 03.03 Venus 主网 | DONE | 真实主网无仓位、官方 oracle 一致；Mock 验证协议缺口与覆盖率 |
| 03.04 确定性评分 | DONE | 40/30/20/10 权重；未知时总分为空，仍显示可证实的风险 |
| 03.05 报告哈希与 Passport 草稿 | DONE | 主网报告复算、本地哈希写入及篡改检测通过 |
| 03.06 AI 解释 | DONE | 实际 Ollama 通过，中英模板和模型故障回退通过；OpenAI 使用现有显式付费配置 |
| 03.07 交易预检查 | DONE | ALLOW、DENY、UNKNOWN 三态实测；日额度累计缺失时保留 UNKNOWN |
| 03.08 Passport / Policy | DONE | 本地 EDR 写入、HTTP 读回、策略摘要和预检查联调；Chain 56 未部署状态明确 |
| 03.09 MCP | DONE | 五个只读工具、Schema 和 Agent 无限授权拒绝演示 |
| 03.10 测试与安全验收 | DONE | 68/68，其中原 51/51。真实主网读取与本地合约写入分开 |
| 03.11 本地备份与审计 | DONE | Phase 01–03 Git bundle，生产依赖扫描 0 项 |
| 03.11 GitHub 和归档 Fork | BLOCKED | 缺少远端写入凭据；历史状态探测无兼容的可用公开归档节点 |
| 03.11 Hardhat 剩余审计项 | BLOCKED | 3 个开发链高危条目，最新兼容版本仍要求 Zod 3 |
| 03.12 API 与场景交付 | DONE | 文档、真实摘录、Mock 响应和可重复脚本 |
| 主网合约部署及真实钱包写入 | TODO | 待负责人授权与钱包配合 |
| Phase 04 前端和小创图标 | TODO | 界面和图标按下一阶段范围实施 |

备份 `.git/bnb-guardian-phase01-phase03.bundle`，可运行 `git bundle verify` 校验。

## Phase 02 历史记录

截至 2026 年 12 月 4 日，北京时间。分支 `agent-guardian-v1`，代码提交 `54f05bf92f0f5879b271b9b00d06d86fbc23ecb1`。完整验收见 [Phase 02 报告](PHASE_02_REPORT.md)。

| 任务 | 状态 | 证据与剩余条件 |
| --- | --- | --- |
| 02.01 本地 Git、基线和文档 | DONE | `main`、`baseline-v0.0.3` 和已验证 Git bundle 均指向 `88b6736684781bcc277a4e963fe60edb7d446701`；开发工作在独立分支 |
| 02.01 GitHub 写入 | BLOCKED | 公开读取正常。连接器未能核实权限，Git dry-run 返回缺少 HTTPS 凭据。Commit 保存在本机 |
| 02.01 Cloudflare 权限 | DONE | CLI OAuth 已登录，项目账号、Pages、Worker 部署列表、D1 均可读取。令牌有 Workers、Pages 和 D1 写入 scope。本次全为只读检查 |
| 02.02 官方钱包路径及未签名调用 | DONE | Binance Developer Mode 和比赛规则已核对，调用由 ABI 编码并本地解码验收 |
| 02.02 真实钱包交互 | BLOCKED | 缺少已验证的项目主网合约及获授权持证钱包。本机官方 CLI 状态查询返回 `NETWORK_ERROR` |
| 02.03 Agent Verify | DONE | 地址与网络校验，通过同一区块的 `balanceOf`、`handleOf` 实测持有与无持有。无授权交易 |
| 02.04 合约工程及 ABI | DONE | Hardhat 3.18.0、Solidity 0.8.34、OpenZeppelin 5.6.1，优化器 200 runs，Cancun |
| 02.05 Passport、Policy 及事件 | DONE | 合约支持自报与授权签发、撤销、签发者代次、EIP-712、策略登记及启停 |
| 02.06 自动化与 Mock 验证 | DONE | 原有 26/26，新 Node 6/6，合约 Mock 19/19；干净快照通过安装、编译和全量测试 |
| 02.06 主网 Fork | BLOCKED | 三个公共端点分别出现历史状态不可用、Fork 调用异常及 429。测试脚本已提交，需有归档能力且兼容的 RPC |
| 02.07 旧服务安全与容器 | DONE | 首次交付去重、身份分域、全局 RPC 预算、公开心跳模式、授权仿真、Docker 宿主访问。本地 Pages/Worker Cron 共用 D1 已通过 |
| 02.07 依赖修复 | DONE | 生产审计 0 项。完整审计仍列出 3 个高危开发依赖条目，均归于 Zod 及 Hardhat 依赖链 |
| 02.08 ABI、部署草稿及费用 | DONE | 主网只读估算 2,258,947 Gas，观察价 0.05 gwei，约 0.00011294735 BNB，20% Gas 预算 0.00013553685 BNB |
| 02.08 公共测试网/主网部署 | TODO | 本阶段运行本地写入与公共链只读，待负责人后续授权 |
| 02.09 Phase 03 接口与报告规范 | DONE | 五个接口约定及确定性哈希库，支持数据不足与无法评分 |
| Phase 03 完整扫描、预检查、UI 与小创图标实际集成 | TODO | 已读取固定小创参考图，图标随可交互页面制作及验证 |

复核命令为 `npm run test:all`、`npm run test:legacy`、`npm run export:abi`、`npm run build:pages` 和 `npm audit --omit=dev`。
