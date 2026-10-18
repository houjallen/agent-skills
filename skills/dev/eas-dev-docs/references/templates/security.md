# SECURITY 模板 (SECURITY Policy Template)

> **适用**：安全合规 / 漏洞披露流程。生产项目必填。
> **必填章节**：支持版本 / 报告流程 / 响应时间 / 致谢

---

```markdown
# 安全政策 (Security Policy)

> <project-name> 团队非常重视安全问题。本文档说明如何报告漏洞以及我们的响应承诺。
>
> **不要在公开 Issue 中报告安全问题**。详见下方「报告流程」。

## 支持版本 (Supported Versions)

下表列出 <project-name> 当前支持安全更新的版本：

| 版本               | 支持状态      | 说明                |
| ------------------ | ------------- | ------------------- |
| <version>（最新）  | ✅ 完全支持   | 接收安全更新与修复  |
| <previous-version> | ⚠️ 仅高危修复 | 仅接收 CVE 级别修复 |
| < v<old-version>   | ❌ 已停止支持 | 请升级              |

## 报告流程 (Reporting a Vulnerability)

### 联系方式

- **邮箱**：<security-email@example.com>
- **PGP 公钥**：<PGP 公钥链接>（可选）
- **GitHub Security Advisories**：[<url>](url)（推荐）

> **不要**通过以下渠道报告安全问题：
>
> - ❌ GitHub Issues
> - ❌ 公开 PR / Discussion
> - ❌ 社交媒体
> - ❌ 邮件列表

### 必填信息

报告时请提供：

1. **漏洞类型**（如 SQL 注入 / XSS / RCE / 信息泄露）
2. **复现步骤**（详细到具体 API / 路径 / 参数）
3. **影响范围**（影响哪些版本 / 哪些组件）
4. **概念验证 (PoC)**（代码 / 截图 / 视频）
5. **发现时间**与**披露计划**（是否已公开）
6. **您的联系信息**

## 响应时间 (Response Time)

我们承诺以下响应时间（按严重程度分级）：

| 严重程度    | 描述                            | 首次响应  | 修复 SLA |
| ----------- | ------------------------------- | --------- | -------- |
| 🔴 Critical | RCE / 身份绕过 / 大规模数据泄露 | < 24 小时 | < 7 天   |
| 🟠 High     | 权限提升 / 认证缺陷             | < 48 小时 | < 30 天  |
| 🟡 Medium   | DoS / 信息泄露（非敏感）        | < 7 天    | < 90 天  |
| 🟢 Low      | 理论漏洞 / 优化建议             | < 30 天   | 下一版本 |

> 实际修复时间取决于漏洞复杂度、影响范围与发布窗口。

## 披露流程 (Disclosure Process)

1. **Triage**：确认漏洞类型 + 严重程度
2. **Reproduce**：内部复现 + 影响评估
3. **Fix**：开发修复 + 撰写测试
4. **Review**：安全审查 + 回归测试
5. **Disclose**：
   - 修复发布后，公开 CVE（如适用）
   - GitHub Security Advisory 公开（与报告者协商时机）
   - 向报告者致谢（如下方"致谢"章节）

## 致谢 (Acknowledgments)

我们感谢以下安全研究者的贡献（按时间倒序）：

- <researcher-name> —— [漏洞链接 / CVE]
- <researcher-name> —— [漏洞链接 / CVE]

如不愿公开署名，请告知。

## 安全最佳实践 (Security Best Practices)

部署 <project-name> 时，请遵循：

- ✅ 启用 TLS（生产环境必须）
- ✅ 密钥使用密钥管理服务（不要硬编码）
- ✅ 定期轮换密钥 / Token
- ✅ 最小权限原则
- ✅ 开启审计日志
- ⚠️ 定期升级到最新支持版本

详见 [架构文档 - 安全章节](./ARCHITECTURE.md#安全-security)。

## 漏洞奖励 (Bug Bounty)

<如有，描述奖励政策；如无，写"暂无漏洞奖励计划，但所有贡献者将列入致谢名单">

## 历史漏洞 (Past Vulnerabilities)

历史安全漏洞列表（向公众披露）：

| 日期       | 漏洞 ID        | 严重程度    | 修复版本  |
| ---------- | -------------- | ----------- | --------- |
| YYYY-MM-DD | CVE-YYYY-XXXXX | 🔴 Critical | <version> |
| YYYY-MM-DD | CVE-YYYY-XXXXX | 🟠 High     | <version> |

## 法律 (Legal)

- 漏洞研究应遵循**负责任披露原则**
- 不应违反任何适用的法律法规
- 不得利用发现的漏洞进行恶意行为

## 参考 (References)

- [GitHub Security Advisories 文档](https://docs.github.com/en/code-security/security-advisories)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [CVE 漏洞披露流程](https://cve.mitre.org/about/Process.html)
- [项目架构 - 安全章节](./ARCHITECTURE.md#安全-security)
```

---

## 评审清单（SECURITY 专项）

- [ ] **支持版本表格** 明确每版本支持状态
- [ ] **报告邮箱** 真实可用（GPG 公钥可选但推荐）
- [ ] **响应 SLA** 按严重程度分级
- [ ] **披露流程** 5 步齐全（Triage → Reproduce → Fix → Review → Disclose）
- [ ] **致谢列表** 包含贡献者（含可拒绝公开的选项）
- [ ] **不**通过 Issues / 社交媒体报告（明确禁止）

## 严重程度分级（OWASP 标准）

| 级别        | CVSS     | 典型场景                   |
| ----------- | -------- | -------------------------- |
| 🔴 Critical | 9.0-10.0 | RCE / 身份绕过 / 凭据泄露  |
| 🟠 High     | 7.0-8.9  | 权限提升 / SSRF / SQL 注入 |
| 🟡 Medium   | 4.0-6.9  | DoS / 信息泄露 / XSS       |
| 🟢 Low      | 0.1-3.9  | 理论漏洞 / 优化            |

## 反模式

- ❌ SECURITY.md 只写一句话（"发现安全漏洞请联系 xxx"）
- ❌ 没有响应 SLA（用户无法预期）
- ❌ 没有支持版本表格（用户不知道哪些版本仍维护）
- ❌ 引用不存在的邮箱
- ❌ 要求"立即修复所有漏洞"（不现实）

## 范本参考

- [GitHub Security Policy 模板](https://docs.github.com/en/code-security/getting-started/adding-a-security-policy-to-your-repository)
- [OpenSSF Best Practices](https://github.com/coreinfrastructure/best-practices-badge)

## 配套工具

| 工具                       | 用途             |
| -------------------------- | ---------------- |
| GitHub Security Advisories | 私下披露漏洞     |
| GitHub Dependabot          | 自动 PR 依赖更新 |
| GitHub Code Scanning       | 自动 SAST        |
| Snyk                       | 第三方依赖扫描   |
| npm audit / pip-audit      | 包管理器漏洞审计 |
