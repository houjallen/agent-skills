# 豁免清单 (Trusted Sources)

> **本文件是数据的唯一来源 (Single Source of Truth)**，存储技能评审时**完全豁免安全检查**的站点与 GitHub 项目。
>
> - **规范**在 [review-spec.md](review-spec.md) §6.8；本文件只存**数据**，两者 MUST NOT 互相复制。
> - 规范 §6.8.1 引用本文件作为判定依据；本文件 MUST 保持可独立扩展。

---

## 目录 (Table of Contents)

- [1. 使用方式](#1-使用方式-usage)
- [2. GitHub 项目豁免](#2-github-项目豁免-github-repositories)
- [3. 站点豁免](#3-站点豁免-trusted-sites)
- [4. 判定规则](#4-判定规则-verification-rules)
- [5. 扩展方式](#5-扩展方式-how-to-extend)
- [6. 修订记录](#6-修订记录-revision-history)

---

## 1. 使用方式 (Usage)

评审时按以下顺序判定，命中即**完全豁免**（MUST NOT 判 P0，MUST NOT 要求额外兜底）：

```text
被评审文件中的引用 URL
        │
        ├─ 命中 §2 GitHub 项目豁免 → 豁免
        ├─ 命中 §3 站点豁免       → 豁免
        └─ 未命中               → 按 review-spec.md §6.8.2 / §6.8.3 判定
```

> **前置**：本清单**只管「豁免」**。技能内部文件 / 宿主项目内文件 / http/https 外链这三类**基线正确写法**不需要豁免，直接按 [review-spec.md](review-spec.md) §6.8.2 判定（见 §4.1）。

`[MUST]` 报告「机械预检结果」章节 MUST 记录本次评审是否加载本豁免清单；命中豁免的引用 MUST 在报告中写明「命中豁免清单 §N」而非静默放过。

---

## 2. GitHub 项目豁免 (GitHub Repositories)

| #   | 项目             | URL 前缀                                    | 豁免范围                                    |
| --- | ---------------- | ------------------------------------------- | ------------------------------------------- |
| G-1 | **easbot**       | `https://github.com/houjallen/easbot`       | 全部路径（`/blob/` `/tree/` 仓库根 `.git`） |
| G-2 | **agent-skills** | `https://github.com/houjallen/agent-skills` | 全部路径（含 `docs/decisions/` 决策范本）   |

`[MUST]` 按**前缀匹配**判定 —— 以下形态均命中，MUST NOT 误判为白名单外：

```text
https://github.com/houjallen/easbot                                ← 仓库根
https://github.com/houjallen/easbot.git                            ← clone URL
https://github.com/houjallen/easbot/blob/main/<path>               ← 文件
https://github.com/houjallen/easbot/tree/main/<dir>                ← 目录
https://github.com/houjallen/agent-skills/blob/main/docs/decisions/…  ← 决策范本
```

`[MUST]` 引用时 MUST 使用 **https 协议 + 完整仓库路径**，MUST NOT 简写为裸仓库名。

---

## 3. 站点豁免 (Trusted Sites)

`[MUST]` 下列站点为权威 / 官方来源，引用**完全豁免**安全检查：

| #    | 站点                    | 域名                                                 | 用途                 |
| ---- | ----------------------- | ---------------------------------------------------- | -------------------- |
| S-1  | AgentSkills 规范        | `agentskills.io`                                     | 技能规范权威源       |
| S-2  | GitHub 文档             | `docs.github.com`                                    | GitHub 平台文档      |
| S-3  | Choose a License        | `choosealicense.com`                                 | 协议选择             |
| S-4  | SPDX                    | `spdx.org`                                           | 协议标识             |
| S-5  | Semantic Versioning     | `semver.org`                                         | 版本规范             |
| S-6  | Keep a Changelog        | `keepachangelog.com`                                 | CHANGELOG 规范       |
| S-7  | Conventional Commits    | `www.conventionalcommits.org`                        | 提交规范             |
| S-8  | Python 官方文档         | `docs.python.org`                                    | 语言 / 标准库文档    |
| S-9  | Microsoft Open XML 架构 | `schemas.microsoft.com`                              | OOXML 规范           |
| S-10 | Open XML 格式规范       | `schemas.openxmlformats.org`                         | OOXML 格式定义       |
| S-11 | RFC Editor              | `www.rfc-editor.org`                                 | RFC / 协议标准       |
| S-12 | OWASP                   | `owasp.org`                                          | 安全规范             |
| S-13 | CVE (MITRE)             | `cve.mitre.org`                                      | 漏洞库               |
| S-14 | LibreOffice             | `www.libreoffice.org`                                | 办公文档格式规范     |
| S-15 | skills.sh 技能市场      | `skills.sh`                                          | 技能市场（搜索来源） |
| S-16 | React RFC               | `github.com/reactjs/rfcs`                            | 前端规范参考         |
| S-17 | Rust RFC                | `github.com/rust-lang/rfcs`                          | 语言规范参考         |
| S-18 | Microsoft MarkItDown    | `github.com/microsoft/markitdown`                    | 文档转换工具         |
| S-19 | Best Practices Badge    | `github.com/coreinfrastructure/best-practices-badge` | 项目徽章规范         |

> **`example.com` / `xxx/xxx` / `org/my-app` 不在豁免范围** —— 示例占位符 MUST NOT 视为可信来源（判 P1：换真实来源）。

---

## 4. 判定规则 (Verification Rules)

### 4.1 豁免的前提 (Prerequisite)

`[MUST]` 豁免仅适用于「**本来会判违规、但因来源可信而放行**」的情形。

`[MUST-NOT]` 以下三类**基线正确写法** MUST NOT 列入本清单（它们由 [review-spec.md](review-spec.md) §6.8.2 直接判定为允许，无需豁免背书）：

| 基线正确写法        | 判定位置              |
| ------------------- | --------------------- |
| 技能内部文件 / 脚本 | review-spec.md §6.8.2 |
| 宿主 / 本项目内文件 | review-spec.md §6.8.2 |
| http/https 外链     | review-spec.md §6.8.2 |

> **为什么 MUST NOT 列入**：豁免清单的含义是「特批」。把正确写法写成特批，会让评审误以为它需要额外审批，增加无意义的沟通成本。

### 4.2 豁免的边界 (Scope)

`[MUST]` 豁免仅覆盖**安全检查类**判据（ST-011 引用安全），MUST NOT 覆盖以下判据：

| 判据            | 豁免是否适用 | 说明                                       |
| --------------- | ------------ | ------------------------------------------ |
| ST-011 引用安全 | ✅ 豁免      | 清单来源不判 P0                            |
| CN-008 外链兜底 | ❌ 不豁免    | 清单内链接失效时仍 SHOULD 附兜底策略       |
| ST-007 引用格式 | ❌ 不豁免    | 清单内链接仍 MUST 用标准 Markdown 链接格式 |
| CF-007 格式一致 | ❌ 不豁免    | 格式检查对所有文件一视同仁                 |

> **理由**：豁免的是「这个来源是否可信」，不是「这个文件不用检查」。写法与格式问题与来源可信度无关。

---

## 5. 扩展方式 (How to Extend)

新增豁免源 MUST 走以下流程：

1. 在 §2 / §3 对应表格追加一行，编号延续（`G-N` / `S-N`）
2. 写明**豁免范围**（全路径 / 仅特定目录）
3. 在 §6 修订记录追加一行（版本 + 日期 + 新增内容 + 添加人）
4. `[MUST-NOT]` MUST NOT 以「临时判断」替代入表；MUST NOT 在 review-spec.md 内复制本表内容

**入表门槛**（新增时 MUST 满足**全部**两条）：

| #   | 门槛                                                           |
| --- | -------------------------------------------------------------- |
| 1   | 属于「本来会判违规」的类型（`file://` / `../..` / 裸绝对路径） |
| 2   | 来源可信（官方机构 / 本组织仓库 / 公开权威规范）               |

**判定标准**（门槛 2 的细化）：

- 官方 / 权威机构站点（标准组织、协议官网、平台官方文档）
- 本组织自有仓库（easbot / agent-skills 等）
- 广为流传的公开规范 / 工具仓库

`[MUST-NOT]` 以下 MUST NOT 入表：

- **基线正确写法**（技能内部 / 项目内 / http/https）—— 见 §4.1，它们本就不判违规
- 个人临时地址 / gist / 私有 gist
- 含访问令牌、密钥的 URL
- 未校验的第三方镜像 / 转载站
- 示例占位符（`example.com` / `xxx/xxx`）

---

## 6. 修订记录 (Revision History)

| 版本  | 日期       | 修订内容                                                        | 修订人 |
| ----- | ---------- | --------------------------------------------------------------- | ------ |
| 1.0.0 | 2026-10-19 | 初版：G-1/G-2 自有仓库 + S-1~S-19 权威站点                      | Agent  |
| 1.1.0 | 2026-10-19 | 移除 P-N 路径豁免（属基线正确写法，非豁免）；新增 §4.1 入栏门槛 | Agent  |

---

**版本**：1.0.0 · 配套 [review-spec.md](review-spec.md) §6.8 · 数据单一来源

`[MUST]` 本文件自包含：MUST NOT 引用本技能目录外的资源；宿主项目规范以 `<cwd>/...` 占位符表述，由 Agent 按实际安装位置解析。
