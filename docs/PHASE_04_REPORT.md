# AGENT GUARDIAN — PHASE 04 REPORT

2026 年 12 月 4 日，北京时间。Agent Guardian **V1.0.2** 已完成前端实现、真实 API 联调与浏览器验收。

| 检查项目 | 状态 | 验收结果 |
| --- | --- | --- |
| 1. 版本、分支及 Commit | DONE | V1.0.2，`agent-guardian-v1`。实现 Commit `5d61900bdabb667a03167b0c8da98999e4959073`，本报告另有同分支提交。基线 `8dcf9295693531626b3154f68548391b5ef196eb`。 |
| 2. 前端技术栈 | DONE | Vite 8、原生 ES 模块和 CSS，Geist 自托管。共享 Phase 03 的 ethers 校验、报告哈希和策略编码逻辑，交互相关模块按需加载，Node 与 Pages 共用静态路由。 |
| 3. 本地产品地址 | DONE | 主网只读 `http://127.0.0.1:8814/`；本地合约演示 `http://127.0.0.1:8815/`。 [启动方式](PHASE_04_FRONTEND.md) |
| 4. 页面清单 | DONE | Landing、Agent Verify、Dashboard、Security Scan、Passport、Policy、Transaction Precheck、Developers，八个路径均可直达和刷新。 |
| 5. Agent Verify | DONE | 真实 BSC 钱包、`.ai` 名称和输入地址关联已实测。名称单查只显示登记状态，提供已知地址后才能核对匹配。区块、来源合约、时间、持有状态及 BscScan 链接可见。 |
| 6. Security Scan | DONE | 实际读取 4 项资产、5 组授权与 Venus Core 数据，展示覆盖、规则、风险详情、解释和报告哈希。实际下载 JSON。无可靠美元价格时保留空值。 |
| 7. Dashboard | DONE | 已读本地 Registry 和扫描结果，6 项指标与操作入口就绪。真实缺证据样本的 `securityScore=null` 显示数据覆盖不足。错误、等待、重试和过期快照各自有界面提示。 |
| 8. Passport | DONE | 在 Chain 31337 本地 Registry 登记、读回、核验摘要，生成更新草稿和 1200×630 分享卡。实测主网无 Registry 显示 Not Deployed。类型、签发者、撤销及有效期可见；社交文案仅支持复制。 |
| 9. Policy | DONE | 读回本地策略，显示版本、允许目标与哈希核验。编辑单笔和每日 BNB 额度，复算哈希并生成更新参数。支持登记、更新、禁用草稿，明确策略的链上登记与钱包执行边界。 |
| 10. Transaction Precheck | DONE | 简单模式支持原生转账、ERC-20 转账与授权，开发者模式支持原始 calldata。有限授权 ALLOW 且需人工确认，无限授权 DENY，日额度数据不足 UNKNOWN。未知调用演示同样有独立按钮。 |
| 11. Developers 和接入 | DONE | curl、JavaScript、Python、MCP 配置与请求可复制；复制的请求已提交同源 MCP 实测。列出状态、数据范围、信任边界和官方 App＋CLI 流程。 [接入文档](MCP_INTEGRATION.md) |
| 12. 中英文支持 | DONE | 8 个页面默认英文，支持切换简体中文并持久化。测试覆盖中文结果、提示和刷新保留。 |
| 13. 移动端验证 | DONE | 每种语言下 8 个页面均验证 375、390、768、1024、1440 px；另核验有完整地址和实际数据的 Dashboard，移动端导航与页面刷新通过。 |
| 14. 小创 IP | DONE | 基于已授权参考图使用 Codex 内置 ImageGen 生成安全盾形象，保留嫩芽和脸屏。集成主视觉、品牌图标、favicon、192/512 PWA 图标及离线页。浏览器核验资源、manifest 和 Service Worker。 [品牌交付](PHASE_04_FRONTEND.md#小创品牌资产) |
| 15. 四条用户路径 | DONE | A 真实主网只读；B/C 本地 Registry 实际写入及读回；D 从 Developers 复制并调用只读接口。环境分别标记，详见下方。 |
| 16. 原有回归 | DONE | Node 46/46，合约和后端联调 22/22，合计 **68/68**。 |
| 17. 新前端及端到端测试 | DONE | 实际 Chrome/Playwright **8/8**。覆盖地址与名称、RPC 失败、超时、请求合并、风险详情、Policy、Passport、三种决策、移动端、语言、环境隔离与官方钱包入口。 |
| 18. 真实运行截图 | DONE | 9 张浏览器截图与 1 张浏览器下载的分享图片。见下方清单。 |
| 19. 构建与 Cloudflare | DONE | Vite 构建及 Wrangler Pages dry-run 通过。隔离 Workerd 验证 8 SPA 路由、CSS、favicon、manifest、本地 D1/Cron、Chain 97 健康与 MCP。生产仍为 V0.0.3。 |
| 20. 前端安全 | DONE | 外部数据转义、地址及 URL 校验、无行内脚本 CSP、同源 API、超时和重复请求检查、过期标识。恶意名称作为文本显示。未加入签名、广播、Agentic Wallet 扫码登录或会话保存。 |
| 21. GitHub 与备份 | BLOCKED / DONE | GitHub dry-run 缺少 HTTPS 凭据，远端仅有原始 main。代码及验收记录均在本地开发分支，完整历史备份为 `.git/bnb-guardian-phase01-phase04.bundle`。 |
| 22. 剩余阻碍 | BLOCKED | Hardhat/Zod 开发链仍有 3 个高危审计条目，生产依赖审计 0 项。BSC Fork 可靠归档 RPC 未取得。Phase 03 的全新 Docker 镜像构建遇 Docker Registry EOF，本阶段以 Node 与 Workerd 完成前端验收，未重验全新 Docker 镜像。 |
| 23. 主网部署准备 | TODO | 已有 Phase 02 ABI、部署草稿和 BscScan 验证流程，Phase 04 站点可构建。等待负责人核定管理员、地址和授权。未部署主网合约或替换生产站点。 |
| 24. 负责人资源 | TODO | 恢复 GitHub 开发分支写权限。推进部署时提供经确认的管理员公开地址、可用归档端点和有 Agent ID 的本人钱包，并按官方流程确认。现有小创参考图已可使用。 |
| 25. Phase 05 建议 | TODO | 先定真实钱包与 Registry 验收条件，在隔离预览演练主网流程和回执证据，具备明确上线授权后再做部署和生产域名接入。 |

## 实际用户路径

- **A · BSC 主网只读。** 浏览器查询一位链上真实 Agent ID 持有者，按地址验证，用其公开 `.ai` 名称核对已知地址，进入扫描并下载已生成哈希的报告。无覆盖时评分为 null。
- **B · LOCAL_MOCK。** 本地 Registry 加载已登记策略，编辑额度和名称，复算并准备更新调用。有限授权通过仿真且要求人工确认，无限授权明确拒绝，未发送这些拟议授权交易。
- **C · LOCAL_MOCK。** 真实本地测试账户写入自报护照。浏览器加载本地已登记报告，读回护照与摘要并通过哈希核验，实际下载 1200×630 分享卡。
- **D · BSC 主网只读与 LOCAL_MOCK。** Developers 页复制的主网请求提交同源 MCP，取得 DENY 或 UNKNOWN 的受控结果；本地有已登记策略的无限授权 MCP 返回 DENY。

## 截图

| 文件 | 实际环境 |
| --- | --- |
| [01 桌面首页](screenshots/phase04/01-desktop-landing.png) | BSC 主网界面 |
| [02 桌面控制台](screenshots/phase04/02-desktop-dashboard.png) | 本地合约演示 |
| [03 安全扫描](screenshots/phase04/03-security-scan.png) | BSC 主网只读 |
| [04 安全护照](screenshots/phase04/04-passport.png) | 本地合约演示 |
| [05 安全策略](screenshots/phase04/05-policy.png) | 本地合约演示 |
| [06 预检查 DENY](screenshots/phase04/06-precheck-deny.png) | 本地合约演示 |
| [07 开发者](screenshots/phase04/07-developers.png) | BSC 主网界面 |
| [08 手机控制台](screenshots/phase04/08-mobile-dashboard.png) | 390 px，本地合约演示 |
| [09 中文界面](screenshots/phase04/09-chinese-interface.png) | 本地合约演示 |
| [护照分享图片](screenshots/phase04/passport-share-1200x630.png) | 浏览器下载的 1200×630 本地分享卡 |

## 验证记录

初版 Playwright 的 CSP 检查调用了错误的响应对象方法，已改用该版本支持的 `headers()`。初次 Pages 预览出现双重 Content-Type，修正为覆盖响应头并重启隔离预览后，全部 SPA 路由受 CSP 保护且可正常加载，已用浏览器验证 390 px 子页与 CSS 资源。生产与主网交互保持阶段约定。 [构建和复现命令](PHASE_04_FRONTEND.md)
