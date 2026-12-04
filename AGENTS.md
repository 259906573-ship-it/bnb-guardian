# Agent Guardian 开发约定

- 使用中文协作。当前新版版本为 V1.0.5，旧 BNB Guardian API 的 V0.0.3 响应版本保持兼容。
- 当前开发分支为 `agent-guardian-v1`。`main` 和 `baseline-v0.0.3` 锚定 `88b6736684781bcc277a4e963fe60edb7d446701`，本地完整历史备份为 `.git/bnb-guardian-V0.0.3.bundle`。禁止覆盖历史或 force push。
- Chain 97 Venus / ERC-8004 与 Chain 56 Binance Agent ID 分别验证。RPC 失败保留未知状态，Agent ID 持有仅提供身份依据。
- 所有业务采用非托管设计。项目服务不接收钱包私钥、助记词、会话或配对码。实际网络部署和签名使用用户控制的环境，经用户按当前任务授权。
- Mock、Fork、测试网和真实主网交互分别记录。通过 `npm run test:all` 后更新 [开发进度](docs/PROGRESS.md)。
- 维护已发布的小创品牌素材和 favicon、PWA 资源。确需重新设计时，读取负责人留在本机的固定参考图，以 ChatGPT 当前最高质量图像能力生成并验证对应平台图标。
