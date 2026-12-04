# Agent Guardian 使用教程

第一步可以只做免费验证和安全扫描。手机和电脑都可以查询身份、扫描、查看公开护照和做交易预检查。护照与策略登记是可选的，项目不收注册服务费，链上写入需要支付 BNB 网络 Gas。 [开始使用](https://agent-guardian-rc.pages.dev/activate)

## 手机端

1. 在 Binance App 打开「钱包」，从钱包首页进入 Agent ID。确认或领取自己的 `.ai` 名称。复制**持有该 Agent ID 的 Agentic Wallet 的 BSC 地址**。领取条件和入口以官方公告为准。 [官方公告与 Agent ID 入口](https://www.binance.com/en-AE/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf)
2. 打开 Agent Guardian，点「开始使用」，粘贴 BSC 地址。输入 `.ai` 名称可查看登记状态。要核对名称与钱包的对应关系并继续，请填写已知钱包地址。 [身份验证](https://agent-guardian-rc.pages.dev/verify)
3. 点「运行免费安全扫描」，先看覆盖范围，再查看风险和评分。数据不足时，评分可能为空。可以保存报告并结束流程。 [安全扫描](https://agent-guardian-rc.pages.dev/scan)
4. 如果要登记，在电脑继续下方官方 CLI 流程。手机用于 Binance App 配对和钱包要求的确认。登记成功后回到手机打开护照，查看当前状态，下载分享卡或复制中英文 X 文案。 [真实公开护照](https://agent-guardian-rc.pages.dev/passport?address=0x2b63c6c14a0d23b190401adebbba10a8d1459bc2)

## 电脑端及链上登记

1. 打开「开始使用」，验证同一个 BSC 地址，完成一次新扫描。点「登记护照」，读取当前链上记录，再点「登记参数」。已有记录且确有更新需求时，选择「更新参数」。草稿包含报告哈希、有效期、链和合约地址。Self-reported 表示钱包自行登记。 [开始使用](https://agent-guardian-rc.pages.dev/activate)
2. 按 Binance 官方指引安装 Agentic Wallet CLI（`baw`）。在 Binance App 配对本人钱包并启用 Developer Mode。复制页面提供的「官方预览命令」，在电脑终端运行。核对发送方、Chain 56、目标 Registry `0xDCe03257Eb55071257a64a5ba255563dE8d566f9`、操作、0 BNB 调用金额和网络费用。费用不清楚时先停下核实。网站只准备草稿，官方钱包处理预览和确认。 [官方 Developer Mode 指引](https://web3.binance.com/en/dev-docs/products/agentic-wallet/use-cases/developer-mode)
3. 审阅后，用本次有效预览的 request ID 执行。部分预览在执行时会直接广播。若 Binance App 另弹确认，由本人完成。收到成功回执后，回到护照页按地址读取，核对报告哈希。 [BscScan Registry](https://bscscan.com/address/0xDCe03257Eb55071257a64a5ba255563dE8d566f9#code)
4. 在「安全策略」中读回本人地址，按实际用途填单笔和每日 BNB 限额、人工确认设置与允许名单。审阅登记或更新参数，逐笔在官方钱包预览并确认。成功后读回策略版本和哈希。 [安全策略](https://agent-guardian-rc.pages.dev/policy)
5. 在「交易预检查」输入未签名提案。有当前策略时可同时绑定策略版本与哈希。遇到 DENY、UNKNOWN、结果过期、不匹配或等待本人确认时停止。接入方在自己的流程中执行决策。 [交易预检查](https://agent-guardian-rc.pages.dev/precheck)
6. 登记后按地址打开护照，复制 HTTPS 核验链接。二维码分享图需要已核验的 .ai 名称，扫码可查当前状态。卡片不显示资产余额。护照有效表示登记记录当前有效，不是钱包安全认证，也不代表 Binance 背书。 [真实公开护照](https://agent-guardian-rc.pages.dev/passport?address=0x2b63c6c14a0d23b190401adebbba10a8d1459bc2)

## 常见问题和安全提醒

| 现象 | 操作 |
| --- | --- |
| 名称已注册，无法继续扫描 | 在 Binance App 确认持有该名称的 Agentic Wallet 的 BSC 地址，再填入已知地址。 |
| RPC 不可用或扫描覆盖不足 | 复查。未知风险继续标为未知。 |
| 报告过旧或预览已过期 | 按需重新扫描、重新预览，使用新的 request ID。 |
| 提交后网络错误、没有哈希 | 先查钱包订单和链上记录，再决定是否重试。 |
| 地址、操作或网络费用有疑问 | 暂停，在官方钱包核实后再决定。 |
| 二维码打开后显示「未生效」 | 二维码反映当前链上记录，请查看是否已过期或撤销。 |

身份验证和免费扫描无需签名或代币授权。保护私钥、助记词、登录配对码和会话凭据。只为确有需求的公开记录进行链上登记。
