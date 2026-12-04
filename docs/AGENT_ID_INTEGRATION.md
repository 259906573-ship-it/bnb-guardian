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

## Phase 06.5 主网验收清单

比赛窗口已从 Binance 正式公告核对，北京时间 **11 月 18 日 16:00 至 12 月 9 日 16:00**。项目需在 BSC 主网实际使用 Agent ID，注册参赛合约并在 BscScan 公开验证源码，同时提交正式网站和使用说明。创新奖另要求产品已上线、活动期间至少 30 个有效独立 Agent ID 地址交互。主办方不公开逐笔证据的完整筛选口径。 [正式公告](https://www.binance.com/en/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf)

1. 用正式站点 Verify 查询本人 Agentic Wallet 地址，确认官方 Agent ID、Chain 56 和 .ai 名称。本人在官方 App 启用 Developer Mode，运行 `baw wallet settings --json` 核验模式和有效期。
2. 核对正式 Registry 与候选部署回执和 BscScan 源码，运行 `check-mainnet.js`。站点显示 `NOT_DEPLOYED` 时，可继续只读验证或扫描。
3. 扫描钱包，审阅覆盖、风险和报告哈希。用本人报告生成 self-reported Passport 注册参数，保持 `valueWei=0`。参数文件包含 `chainId`、`registryAddress`、`from`、`action: "registerPassport"` 和 ABI `args`。通过 `node scripts/deploy/wallet-intent.js <本地输入文件>` 输出官方钱包预览所需数据。
4. 用下方官方 CLI 预览，查看 `parsedTx`、模拟余额变化、权限变化、风险和 Gas。仅当目标、动作、参数及费用符合本人意愿，才在官方钱包确认。成功后按官方流程使用本次 `requestId`，如需二次确认则由本人处理。
5. 在 Chain 56 查看成功回执，核对 `from`、Registry、`PassportRegistered` 和报告哈希。再调用 `GET /v1/agent/passport?address=<本人地址>&reportHash=<报告哈希>`，确认记录状态和哈希一致。
6. 使用界面填写本人需要的原生额度与策略，生成 `registerPolicy` 参数，并按同样的预览、本人确认、回执核对执行。查询 `GET /v1/agent/policy?address=<本人地址>`，复核有效性、版本和 `hashVerified`。
7. 提交本人拟议交易的未签名参数，使用 `POST /v1/agent/precheck` 检查与当前策略的一致性。遇到 `DENY`、`UNKNOWN`、结果过期或需要人工确认时暂停自动执行。验收阶段可使用完全只读的预检查。

```sh
baw wallet settings --json
baw contract-call preview --binanceChainId 56 --from "$AGENT_WALLET" --to "$VERIFIED_REGISTRY" \
  --value 0 --inputData "$UNSIGNED_CALLDATA" --json
# 仅由用户在已授权验收中使用经过本人确认且仍有效的 requestId。
baw contract-call execute --requestId "$USER_APPROVED_REQUEST_ID" --json
```

两类 Registry 业务调用的原生金额均为 0。实际网络 Gas 以钱包预览为准。本阶段已经在 Chain 31337 验证 Passport、Policy 和预检查生命周期。Chain 56 愿意操作的本人钱包、成功回执和公开扫码仍待主网部署后验收。 [Binance Developer Mode](https://web3.binance.com/en/dev-docs/products/agentic-wallet/use-cases/developer-mode) · [部署手册](MAINNET_RELEASE_CANDIDATE.md)

## 邀请真实用户的最短路径

持有 .ai 的用户打开正式网址 → 公开地址 Verify → 免费扫描 → 有实际需要时登记 Passport **或** Policy → 本人预览确认 → 从回执和网站查看结果。每个地址对项目统计最多计为一名用户。邀请按真实产品用途进行，30 个独立持证地址是创新奖验收目标。注册仅发生在用户授权后，持证者可只使用免费扫描。 [项目统计口径](MAINNET_RELEASE_CANDIDATE.md)
