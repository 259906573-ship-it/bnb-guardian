# Agent Guardian V1.0.4 发布候选说明

## BSC Mainnet Registry

| 项目 | 值 |
| --- | --- |
| Chain ID | 56 |
| 官方 Agent ID | `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F`。部署估算所用 RPC 已核验其代码存在和网络。Verify 浏览器实测读取 `balanceOf` 与名称。 |
| 构造参数 | `(identityContract, initialOwner)`。第一个是上列固定地址，第二个由负责人核定。建议明确可操作的多签管理员和隔离的硬件签名部署账户。 |
| 签发者 | 初始无签发者。Self-reported 可独立使用。启用 Attested 前单独审批指定地址、有效期规范、撤销流程和轮换责任。 |
| 编译 | Solidity `0.8.34+commit.80d5c536`，optimizer 启用、200 runs，EVM Cancun，OpenZeppelin 5.6.1。 |
| ABI 与验证 | `deployments/AgentGuardianRegistry.abi.json`。验证时选 Standard JSON Input，合约名以候选 manifest 为准，包含 Hardhat 的 `project/` 源路径。 |
| 创建字节码 Keccak-256 | `0x751d6331d7028c528d90a1a4ba2fc94c6e99a6eb3d173d9fd1c38c29fcd839dd` |
| Runtime 模板 Keccak-256 | `0xcc3eb93ff50971caf46cfdd846a9f9a2a5a9d80ac5023d51cdd3560802c925f7`。部署后核对填充了 immutable 的实际运行时代码。 |
| 只读费率快照 | 2026-12-04 11:13:28 北京时间，`2,258,947` Gas × `0.05 gwei`，约 `0.00011294735 BNB`。20% Gas 缓冲约 `0.00013553685 BNB`。使用公开估算占位地址，负责人确认参数后重新估算。 |
| 状态 | Chain 56 `NOT_DEPLOYED`。Chain 31337 已完成链下启动、本地部署、写入和读回。主网 Fork 的 BNB Chain 节点返回 `missing trie node`。PublicNode 新固定区块完成 EDR 初始化和合约代码查询，后续身份调用失败。已用两个 RPC 做固定区块的主网替代验证。 |

来源 [SPACE ID Agent ID](https://docs.space.id/agent-id) · [Binance 比赛公告](https://www.binance.com/en/square/post/389517582957261) · [合约 ABI](../deployments/AgentGuardianRegistry.abi.json)

生成候选产物和未签名部署草稿的命令可以直接在开发机运行。使用真实确认过的管理员和部署者公开地址。

```sh
npm ci --ignore-scripts
npm run compile:contracts
node scripts/deploy/export-release.js work/release/registry
node scripts/deploy/verify-frozen-build.js work/release/registry
node scripts/deploy/prepare.js --chain 56 --artifacts work/release/registry > work/release/proposal.json
jq '{chainId, identity,owner,gasEstimate,gasPriceWei,estimatedFeeBNB,gasBudgetBNB,expiresAt,broadcast}' work/release/proposal.json
```

以下命令供发布门槛通过、负责人明确授权后，在其隔离的部署环境中使用。由硬件设备显示并确认实际费用与交易。只有最新草稿的网络、地址、构造参数和预算均核对后才执行。

```sh
# MAX_APPROVED_BUDGET_WEI 由负责人用本人批准的 BNB 上限换算后设置。
# 需要已核验的 AGENT_MAINNET_RPC_URL 和最新的两分钟草稿。
node --input-type=module - <<'JS'
import fs from 'node:fs';
const draft=JSON.parse(fs.readFileSync('work/release/proposal.json'));
const max=process.env.MAX_APPROVED_BUDGET_WEI;
if(draft.chainId!==56||draft.tx.chainId!==56||draft.broadcast!==false||
   !(Date.parse(draft.expiresAt)>Date.now())||!/^\d+$/.test(max??'')||
   BigInt(draft.tx.gasLimit)*BigInt(draft.gasPriceWei)>BigInt(max))process.exit(1);
JS
if [ "$?" -eq 0 ]; then
  INITCODE=$(jq -er '.tx.data' work/release/proposal.json)
  DEPLOYER=$(jq -er '.tx.from' work/release/proposal.json)
  GAS_LIMIT=$(jq -er '.tx.gasLimit' work/release/proposal.json)
  GAS_PRICE=$(jq -er '.gasPriceWei' work/release/proposal.json)
  cast send --rpc-url "$AGENT_MAINNET_RPC_URL" --chain 56 --from "$DEPLOYER" --ledger \
    --legacy --gas-price "$GAS_PRICE" --gas-limit "$((GAS_LIMIT))" --create "$INITCODE"
fi
```

负责人保存成功回执。至少等待 15 个后继区块，然后执行只读核验。

```sh
node scripts/deploy/check-mainnet.js work/release/registry "$VERIFIED_REGISTRY" "$DEPLOYMENT_TX_HASH"
```

脚本对照冻结创建输入及参数、成功回执和区块，比较运行时代码模板并核对官方 Agent ID、EIP-712 域和初始管理员。负责人确认`contractAddress`、区块、运行时代码、`owner()`、`pendingOwner()`、`agentId()`。在 BscScan 以候选 Standard JSON、构造参数和编译配置验证源码。验收一笔本人正常的 Agentic Wallet 业务写入时，在官方 App 开启 Developer Mode，通过 `baw contract-call preview` 检查本人地址、目标和 calldata，按官方 App/CLI 提示亲自确认，再查询成功回执和 Registry 当前记录。本阶段执行过官方 CLI 帮助及只读状态查询，真实钱包连接状态待确认。 [部署操作](../deployments/README.md) · [BscScan 源码验证](https://bscscan.com/verifyContract) · [官方钱包流程](AGENT_ID_INTEGRATION.md) · [Foundry cast send](https://getfoundry.sh/cast/reference/send/)

## Cloudflare 独立预览及回滚

现有正式项目 `bnb-guardian` 和 `bnb-guardian-monitor` 负责 V0.0.3/Chain 97。V1.0.4 采用独立 Pages 项目、独立 D1 和单独的 Cron Worker。Node 与 Pages 使用相同构建入口。主网安全 API、链 97 旧 API 和本地演示各自标明网络。

| 配置 | 变更及验收 |
| --- | --- |
| 新 Pages 项目 | `agent-guardian-rc` 可作为候选名称，使用 Cloudflare 签发的预览 HTTPS URL。确认所有实际主机名后设置 `PUBLIC_BASE_URL`，其他 Host 请求拒绝。正式自定义域名由负责人核定。 |
| D1 | 创建独立 `agent-guardian-rc-db`，Pages 和独立 Cron Worker 都绑定 `MONITOR_DB`。按 `migrations/0001…0003` 顺序迁移。任何远端迁移前核对新库 ID。 |
| Cron Worker | 用 `wrangler.worker.json` 复制到隔离目录，替换 `name`、D1 ID、相对源码和 migrations 绝对路径、`namespace_id`、独立项目变量。保留每分钟 Cron，定期清理限流窗口，`workers_dev=false`。旧 RPC 只访问 Chain 97。 |
| 网站环境 | `AGENT_MAINNET_RPC_URL` 使用受控 Chain 56 HTTPS RPC。 `RPC_URL` 使用 Chain 97。预览设置 `PUBLIC_WATCH_DETAILS=false`，AI 默认关闭。敏感 RPC URL 或 API Token 通过 Cloudflare Secret 配置。 |
| Passport | `AGENT_GUARDIAN_REGISTRY_ADDRESS` 保持空，待 BscScan 验证并核对已部署地址后配置。`AGENT_PUBLIC_PASSPORT_ORIGIN` 使用与 `PUBLIC_BASE_URL` 一致的正式 HTTPS origin，再做外网扫码与撤销后重读验收。 |
| HTTP 路由与缓存 | HTML 和非哈希静态资源 `no-cache`，哈希资源长期不可变，API/MCP `no-store`。CSP 为同源脚本和连接，禁用对象和嵌套框架。Pages Advanced Mode 包含 SPA 路径、`/v1/agent/*`、`/mcp` 和 `/healthz`。 |

获得授权后在独立项目使用下列命令。先在 Cloudflare 将该 Pages 项目的 Preview 和 Production 环境绑定到各自选定的 D1，设定隔离变量。为每个已对外启用的预览 origin 实测 TLS、API、MCP 和静态页面。Pages 部署产物一致，生产分支与远端 Git 同步权限独立。

```sh
npm run build:pages
npx wrangler pages project create agent-guardian-rc --production-branch agent-guardian-v1
npx wrangler d1 create agent-guardian-rc-db
npx wrangler d1 migrations apply MONITOR_DB --config work/release/wrangler.agent-guardian-rc.worker.json --remote
npx wrangler deploy --config work/release/wrangler.agent-guardian-rc.worker.json
npx wrangler pages deploy dist-pages --project-name agent-guardian-rc --branch phase56-preview
# 验收和批准后，把同一产物发布到该独立项目的正式分支。
npx wrangler pages deploy dist-pages --project-name agent-guardian-rc --branch agent-guardian-v1
```

从 Cloudflare Pages Deployments 选择该独立项目的上一已验收版本回滚，复核变量和 D1 绑定是否与该版本兼容。若需要恢复 DNS，切回之前记录的服务指向。D1 变更先备份，按迁移兼容性单独恢复。现有旧 Pages 无需迁移。已确认的链上部署和写入没有网站回滚操作。 [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Pages Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)

## 比赛链上用户统计

```sh
node scripts/security/participation.js "$VERIFIED_REGISTRY" "$FIRST_BLOCK" "$LAST_BLOCK" "$START_UTC" "$END_UTC"
```

以主办方的活动 UTC 窗口作为输入，起点包含、终点排除。范围需覆盖窗口，读已确认区块，查询六类业务事件和成功回执。按地址对注册者去重、按交易哈希对成功交易去重。候选参赛用户采用直接调用且事件区块结束时持有 Agent ID 的证据，历史 RPC 不足时标记未知。访问和扫描用户当前没有埋点，返回 null。由于未有 Chain 56 Registry，本阶段仅在测试中核对汇总逻辑，无真实参赛人数可报。主办方判定优先。通过同一命令的 `--summary` 生成公开聚合，`--d1-sql` 生成只写入固定统计键的 SQL。负责人核对已部署地址、统计窗口和证据后，使用隔离项目的配置执行 `wrangler d1 execute MONITOR_DB --remote --config <隔离配置> --file <审核过的统计 SQL>`。公开接口 `GET /v1/agent/stats` 只读返回聚合。 [统计实现](../scripts/security/participation.js) · [比赛规则](https://www.binance.com/en/square/post/389517582957261)
