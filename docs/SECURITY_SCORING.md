# Agent Guardian V1.0.1 安全评分与覆盖

## 主网数据来源

- BNB 直接通过 Chain 56 `eth_getBalance` 查询。BEP-20 数据按官方目录地址回链读取 `balanceOf`、`symbol`、`decimals`，元数据与目录不一致时标为未验证。支持 WBNB `0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c`、USDT `0x55d398326f99059ff775485246999027b3197955`、USDC `0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d`，三种代币均为 18 位精度。 [PancakeSwap 官方代币目录](https://github.com/pancakeswap/token-list/blob/main/src/tokens/pancakeswap-extended.json)
- 授权固定查询 WBNB、USDT、USDC 分别对 PancakeSwap V2 Router 的三组，以及 USDT → Venus vUSDT 和 USDC → Venus vUSDC 的两组。支持合约以目录和当前链上代码为依据。可通过操作员审核的配置扩充至多两位审查对象，并回链核验每一组当前 allowance。零额度表示当前这组授权无效力；判断余额大小、无限额度及是否落在已核验的策略范围。同一代币和对象只生成一次评分发现。 [PancakeSwap Router](https://docs.pancakeswap.finance/welcome-to-pancakeswap/contact-us/faq/troubleshooting) · [Venus 市场地址](https://docs-v4.venus.io/deployed-contracts/markets)
- 不做全钱包枚举或历史授权发现。未识别代币和未知 Spender 分别保留覆盖未知状态；无限额度说明授权范围较大，恶意与否需要独立证据。默认没有外部高风险清单。受控部署可配置 `AGENT_REVIEWED_EXPOSURE_JSON`，包括审核来源 HTTPS URL、UTC `reviewedAt` 和 最多 2 个 `{address,classification}` 条目，分类为 `REVIEWED` 或 `HIGH_RISK`，审核时间最多 30 日。必须由操作方实质核验证据。
- Venus Chain 56 使用 Core Comptroller `0xfd36e2c2a6789db23113685031d7f16329158384`，读取 vBNB、vUSDT、vUSDC。读取 Comptroller 实时 oracle 并与官方 Resilient Oracle `0x6592b5de802159f3e74b2486b091d11a8256ab8a` 核对，活跃 BEP-20 市场核对 underlying。读取协议原生流动性与缺口，使用大整数计算抵押品市值、加权抵押价值、债务价值和项目 Coverage Ratio，和协议结果核账。未知已进入市场、VAI 债务、预言机或会计异常时将该维度留空。查询不覆盖所有协议或其他 Core Pool 市场。 [Venus Core](https://docs-v4.venus.io/technical-reference/reference-core-pool) · [官方预言机](https://docs-v4.venus.io/deployed-contracts/oracles)

`PROTOCOL_SHORTFALL` 表示协议返回的缺口，是清算风险信号。原有 Guardian Coverage Ratio 是项目的加权抵押相对债务指标，项目 1.25 警戒线与协议状态各自显示。查询范围无仓位时为 `NOT_APPLICABLE`。钱包资产缺少可信即时价格时返回 null，不估算美元余额。

## 规则 v1

| 维度 | 权重 | 主要扣分条件 |
| --- | ---: | --- |
| 授权 | 40 | 策略禁止无限授权 38，授权对象超出策略 32，无限授权 25，有限授权超过持有余额 12 |
| DeFi | 30 | 协议流动性缺口 30，接近 Guardian 覆盖预警 22 |
| 策略 | 20 | 已登记但未生效或已禁用 12，有 Agent ID 且未登记 10 |
| 核验暴露 | 10 | 当前授权落在人工核验的高风险地址 10 |

同一风险直接使用优先级最高的规则；已核验高风险授权只计暴露维度。每个维度汇总取其扣分最大项，其余风险发现仍展示。维度不可适用时从适用权重剔除，得分为 `round(100 × (已知适用权重 − 扣分合计) / 已知适用权重)`。任何适用权重证据未知，总分为 null，`riskLevel=UNKNOWN`，仍输出 `observedSeverity` 与确定性发现。缺少 Agent ID 本身没有扣分规则，无 Agent ID 且没有策略记录时策略维度为不适用。等级取可用总分档和已观察到最高严重程度中较高者。低于 40 为 CRITICAL、低于 65 为 HIGH、低于 85 为 MEDIUM，否则 LOW。可信度只有 `SCOPED` 或 `INSUFFICIENT_COVERAGE`，其中 SCOPED 专指已声明范围。默认缺少主网项目 Registry 和审查清单时，总分按预期为空。

## 报告哈希

规范化实现是带整数限制的确定性 JSON。选取 `src/security/report.js` 中已版本化的字段清单，钱包地址和恰为 20 字节地址的字符串统一小写。所有对象键按 UTF-16 代码单元顺序排序。扫描器对各目录和风险列表采用固定顺序，规范化保留数组顺序；改变数组顺序会改变哈希。BigInt 与精确 decimal 金额采用十进制字符串，JSON 数字仅接受安全整数。null 显式保留；核心缺失字段或非 JSON 值报错。时间采用 UTC ISO 8601 毫秒格式，字符串保留 Unicode 码点，不做 NFC/NFKC 合并，转换为 UTF-8 后以 Keccak-256 计算。对嵌入地址以外的十六进制字符串保留原值。

排除 `reportHash`、应用展示版本、AI 解释以及前端字段。验证时复算后与可信渠道取得的摘要比较。文本改写不改变摘要，核心余额、规则、证据变化会使摘要不同。链上 Self-reported 与 Attested 字段提供各自的来源线索，哈希校验只覆盖内容完整性。
