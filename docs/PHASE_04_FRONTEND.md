# Agent Guardian V1.0.2 前端启动与集成

## 本地启动

使用 Node.js 22.13+。在项目目录执行

```sh
npm ci --ignore-scripts
npm run build:web
PORT=8814 PUBLIC_BASE_URL=http://127.0.0.1:8814 \
  RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545 \
  AGENT_MAINNET_RPC_URL=https://bsc-rpc.publicnode.com \
  npm start
```

BSC 主网只读页面在 `http://127.0.0.1:8814`。使用另一终端启动 Chain 31337 本地演示

```sh
npm run compile:contracts
DEMO_PORT=8815 node scripts/web/demo-server.js
```

演示运行时自动部署本地 Registry、测试代币和身份合约，使用本地测试账户登记护照和策略，再提供只读页面。主网与本地演示使用独立端口和持久环境标签。主网预检查页面加载演示方案时，读取带时间戳的本地记录，显示录制演示与过期状态。编辑演示参数清除先前结论。

## 接口和签名前边界

既有 `/v1/agent/*` 和 `/mcp` 保持可用。UI 公开配置仅返回应用版本、环境、链 ID、公开 Registry 地址和资产目录。本地演示额外返回测试预设。SPA 由 Node 或 Pages Worker 提供响应，不需要前端环境凭据。

- `GET /v1/ui/config` 返回 V1.0.2 和运行环境。未配置主网 Registry 时 `registryAddress=null`。
- `GET /v1/ui/identity?name=handle.ai` 返回名称登记状态、网络、区块和来源。可提供 `address` 核对手头已知钱包，只有匹配且链上余额大于零才给出持有认证状态与输入地址。名称单查不返回钱包地址；名称与地址关联不证明钱包控制权或安全性。 [SPACE ID ABI](https://docs.space.id/agent-id) · [赛事规则](https://www.binance.com/en/square/post/389517582957261)
- 主网与本地模式都可准备未签名参数。已验证 Registry 才可生成合约动作，保存的策略名称仅为草稿标签。没有 Registry 时可以算本地草稿摘要，界面与链上 Policy Hash 分开标注。
- Passport 哈希复用 Phase 03 的规范化实现。主网分享卡片明示来源和记录类型。PNG 为 1200 × 630，由浏览器画布依据结果生成，包含名称（若可核对）、状态、缩短报告哈希、查询时间、站点与环境。资产明细留在扫描页面。X 文案只复制到剪贴板。
- Agentic Wallet 完整使用官方 App Developer Mode 和 CLI preview，由用户本人确认。交易哈希只打开 BscScan 查看回执。普通钱包使用公开地址查询。 [官方指引](AGENT_ID_INTEGRATION.md)
- [HTTP API](API_REFERENCE.md) · [MCP 示例](MCP_INTEGRATION.md) · [交易预检查](TRANSACTION_PRECHECK.md)

## 浏览器与 Pages 验证

`npm run test:web` 启动两个隔离的 Playwright 本地端口并覆盖产品流程。真实路径使用 `LIVE_AGENT_ADDRESS` / `LIVE_AGENT_NAME`，或本机可用的 Phase 03 主网只读报告。Chromium 可以使用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE`，本机优先使用已安装 Chrome，其他环境可用 Playwright Chromium。

```sh
npm run test:all
npm run test:web
npm run build:pages
```

`build:pages` 只生成静态入口、Child 路由需要的资源和 Pages Advanced Mode Worker。可先用本地 Wrangler 应用 D1 迁移，再启动共用 `--persist-to` 目录的 Pages 与 Cron Worker。为每个实例传入同端口的 `PUBLIC_BASE_URL` 和相应公开网络 RPC。最后运行 `node scripts/web/pages-smoke.js <Pages 本地地址> <Cron Worker 本地地址>`。现有生产站点批准部署前继续使用原版本。

## 小创品牌资产

项目负责人授权固定参考图 `/Users/kevin/Documents/小红书自动发布系统/outputs/2026-08-18_codex先读任务约束/imagegen-mascot-reference.png`。使用 Codex 内置 ImageGen 当前可用的最高质量入口并提供原图参考，工具没有额外可设置的质量档。生成稿采用透明底、保留原来的绿色嫩芽和青色表情，胸前拿带勾金盾。以下是生成 brief

> Create a production-quality square transparent cutout for Agent Guardian. Preserve the attached Xiao Chuang robot’s pale lime shell, two green sprout leaves, navy face screen, cyan crescent eyes and cheek lights. Use a large head-and-upper-body composition with a brushed honey-gold shield and a clear check held against the chest. Focus on identity fidelity, matte molded materials, realistic glass, a manufacturable silhouette, soft studio lighting, clean alpha and no text or other characters. Keep a contained square margin for small app-icon sizes.

交付资源为 [透明 WebP 主图](../web/public/media/guardian-mascot.webp)、[32px favicon](../web/public/media/icon-32.png)、[192px PWA 图标](../web/public/media/icon-192.png) 和 [512px PWA 图标](../web/public/media/icon-512.png)。浏览器测试验证实际链接、资源可读取、manifest 和 Service Worker 注册。安装设备上的桌面表现留待设备实测。
