# Binance Agent ID 与 Agentic Wallet 交互

## 已核对的支持边界

1. BSC 主网使用 SPACE ID Agent ID 合约 `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F`。比赛公告以 `balanceOf(address)` 判定持有，SPACE ID 文档另提供反向 `handleOf(address)`。项目根据输入地址返回该地址的持有事实与名称。
2. 普通 Binance Wallet 是用户操作的自托管钱包。Agentic Wallet 是为 Agent 提供受钱包平台策略限制的签名与执行能力，二者使用相同的 MPC Keyless 技术。实际交易的调用者必须是持有 `.ai` 的 Agentic Wallet 地址。用同一 Binance 账号控制的其他地址，或代表用户发送的中继地址，无法用账号身份替代合约看到的 `msg.sender`。
3. 官方支持 Agentic Wallet Developer Mode 的 EVM 自定义调用。用户本人在 Binance App 的 Agentic Wallet 管理页 → Settings 启用，阅读风险说明并按 App 提示确认。CLI 和网页无法代开。开发者模式有独立额度和有效期，钱包余额上限以 App/CLI 提示为准。高风险请求由钱包拦截。
4. 官方公开流程允许构造目标地址和 calldata，未找到逐合约预先加入白名单的要求。平台运行时仍会模拟、风险检查，项目合约的真实放行状态须在上线后通过官方 `preview` 验证。
5. 可核实入口是 Binance 官方 `baw` CLI 与 Agentic Wallet Skill。公开资料未给出可替代该确认流程的第三方交易 Deep Link 或通用 dApp SDK。项目页面只展示独立使用的调用材料。
6. 比赛要求在 BSC 主网使用 Agent ID，项目合约开源并在 BscScan 验证，提交项目名称、官网、合约地址与 Agent ID 使用说明。官方只统计提交的合约地址和活动窗口内的有效互动，交互地址须持有 Agent ID。创新奖另以产品上线和至少 30 个 Agent ID 地址与项目合约交互为门槛。有效样本应是已成功上链的真实业务调用，最终统计口径由主办方判定。
7. 参赛表单是项目登记入口。公告未要求把项目合约另注册成 Agent ID，也未公布另一个项目级白名单流程。公开界面遵守比赛规则，不提供 Agentic Wallet 扫码登录，不存会话，不提供通过名字查询他人钱包地址的产品功能。

来源 [比赛公告与表单](https://www.binance.com/en/square/post/389517582957261) · [SPACE ID 官方合约 ABI](https://docs.space.id/agent-id) · [Binance Developer Mode](https://web3.binance.com/en/dev-docs/products/agentic-wallet/use-cases/developer-mode) · [CLI 官方命令](https://github.com/binance/binance-skills-hub/blob/main/skills/binance-web3/binance-agentic-wallet/references/external-sign.md)

## 真实钱包验收流程

1. 负责人完成合规的 Binance App 账户和 Agentic Wallet 设置。本人在 App 的 Agent ID 入口领取 `.ai`，确认官方 App 与 Verify 显示同一个 Agentic Wallet 地址。
2. 负责人在用户控制的设备使用官方 CLI 登录自己的 Agentic Wallet（与项目网页分离），在 App 启用 Developer Mode，用 `baw wallet settings --json` 查看 `devMode.enabled`、`expiresAt` 和额度。
3. 项目完成 BSC 安全部署并在 BscScan 验证源码后，准备一个真实、已审阅的本人扫描报告。首个演示可以用 SelfReported。使用签过的报告只在授权签发方与报告证据都已经准备好时展示。
4. 用本仓库 `scripts/deploy/wallet-intent.js` 根据 ABI 生成未签名调用。参照 [部署手册](../deployments/README.md) 填入本人地址、已验证的项目合约、自己同意的业务字段。交易原生值为 0，手续费由钱包展示。
5. 负责人用官方 CLI 预览，核对 `from`、`to`、`chainId`、业务参数、模拟结果、权限变化、风险与手续费。成功且明确同意后，使用当次 `requestId` 执行。若钱包返回需二次确认，负责人在 Binance App 确认。预览失败或过期时等待修正或重新预览。
6. 用最终交易哈希核对 Chain 56 回执成功、发起者和目标合约正确、业务事件与存储记录一致。活动期内的真实策略登记或护照登记才纳入项目交互证据。公开报告不附配对码或登录会话。

```sh
baw wallet settings --json
baw contract-call preview --binanceChainId 56 --from <AgenticWallet> --to <VerifiedRegistry> --value 0 --inputData <UnsignedCalldata> --json
baw contract-call execute --requestId <ApprovedCurrentPreview> --json
```

当前阶段的业务写入均在本地模拟，正式主网钱包验证等待负责人提供持证钱包、部署地址及相应授权。官方 CLI 在本机的只读状态查询返回 `NETWORK_ERROR`，当前会话与实际钱包状态未确认。
