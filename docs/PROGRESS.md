# Agent Guardian V1.0.0 开发进度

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
