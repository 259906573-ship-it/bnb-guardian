# Agent Guardian V1.0.4 · Phase 06.5 安全复核

## Hardhat / Zod

CVE-2023-54404 / GHSA-mrhx-c7xc-m3w5 涉及 Zod 在验证超大受约束集合时可耗尽内存。原项目的 `hardhat@3.18.0` 与 `@nomicfoundation/hardhat-zod-utils@3.0.9` 共用 `zod@3.25.76`。npm 审计把漏洞分别计入 Zod 和两个依赖路径。修复版本为 4.6.6，3.x 没有该修补。来源 [GitHub Advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)。

在独立副本测试后，项目通过 npm override 将 Zod 锁定为 4.6.6。两条 Hardhat 路径均解析到同一个补丁版。此覆盖跨过上游声明的主版本，兼容性结论限定在本项目实际测试的 Hardhat 配置解析、Solidity 编译、EDR 测试网络、ABI、部署草稿与发布构建。锁文件仅修改项目版本和 Zod 包的版本、地址与校验值。最终完整依赖及生产依赖 npm 审计均为 0 项。

生产依赖安装与 Worker 构建没有加载 Hardhat/Zod。HTTP 上的 JSON 不进入 Hardhat 配置验证。开发机的 Hardhat 会解析本地编译设置和 RPC/Fork 参数。构建只使用受审阅源码与锁文件，签名机仅需既有 EVM 签名工具及冻结文件。另用仅安装生产依赖的独立目录实际生成了 Chain 56 未签名部署草稿。旧风险是受影响构建入口的可用性和制品交付，处理后不引入合约字节码变化。升级 Hardhat 或 Zod 时重新运行兼容性和制品比对。 [依赖锁](../package-lock.json) · [只读估算入口](../scripts/deploy/prepare.js)

## 合约复核

Registry 源码、ABI、Solidity Standard JSON 和创建字节码与 Phase 05–06 候选逐项一致。用独立 solc@0.8.34 重新编译，ABI、创建字节码、运行时模板和 immutable 位置完全一致。重跑 Slither 0.11.6，共 12 项，4 中危提示、7 低危提示、1 信息项，0 高危。4 项中危涉及映射记录哨兵值或 Solidity 的零值初始化，原人工判断依旧适用。剩余风险是官方身份合约、RPC 可用性和验证者时间偏差。25 项合约/集成回归包括身份异常拒绝、签发与撤销、版本、权限和本地全生命周期。 [原审查](PHASE_05_06_REPORT.md) · [冻结比对](../scripts/deploy/verify-frozen-build.js)

## 发布路径与供应链

RPC 传输使用 Workerd 支持的 manual 模式，3xx 响应按失败处理。主网 Registry 未配置时，Passport 与 Policy 直接返回 `NOT_DEPLOYED` 和空证据区块。公开统计只输出已确认区块范围、计数和时间。Operator 通过 D1 导入索引快照，不提供 HTTP 写入端点。统计接口不返回取证地址或交易明细，旧 Registry 快照不能用于新地址。

逐项查看 package-lock 的 214 个依赖记录，许可证类别为 MIT、MIT OR Apache-2.0、Apache-2.0、OFL-1.1、LGPL-3.0-or-later 及组合、MPL-2.0、CC0-1.0、ISC、BSD-3-Clause、0BSD。一个缺少 lockfile 声明的开发包 memorystream 0.3.1 经安装包自带 LICENSE 核实为 MIT。LGPL 条目为 Sharp/libvips 平台包，MPL 条目为 Lightning CSS 平台包，均用于构建环境或 Wrangler 工具链，不随网站或 Worker 制品分发。前端分发的 Geist 和 QR 代码含许可文字和版权说明。OpenZeppelin 5.6.1 源码为 MIT。Git 资料确认小创参考图授权用于产品集成，对外许可待批准。 [构建告知](../web/vite.config.js) · [MIT 草稿](MIT_LICENSE_DRAFT.md)
