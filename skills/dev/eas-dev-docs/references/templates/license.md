# LICENSE 模板 (LICENSE Template)

> **适用**：开源/公开分发项目的许可证声明。
> **必填字段**：许可证全文（**不**只是占位符——许可证是法律文件，必须含完整条文）。
> **路径**：`LICENSE`（项目根目录，无 `.md` 后缀）。

---

## 通用形式

```markdown
                    <LICENSE 名称>（<LICENSE 简称>）
                    Version <版本号>, <YYYY-MM-DD>

<完整许可证正文——按所选许可证原文复制粘贴，禁止简化>
```

---

## 常用许可证对照

| 许可证           | 适用场景                   | 必备声明                                |
| ---------------- | -------------------------- | --------------------------------------- |
| **MIT**          | 宽松 / 商业友好 / 学术项目 | 版权声明 + 完整 MIT 条款                |
| **Apache-2.0**   | 企业级开源 / 需专利授权    | 版权 + License 头 + NOTICE              |
| **BSD-3-Clause** | 类似 MIT，多一条「非背书」 | 版权 + 完整条款                         |
| **GPL-3.0**      | 强制衍生作品开源           | 版权 + 完整 GPL 条款 + 「自由软件」声明 |
| **LGPL-3.0**     | 库型开源                   | 同 GPL + 链接例外                       |
| **MPL-2.0**      | 文件级 copyleft            | 版权 + 完整条款                         |
| **ISC**          | 极简宽松                   | 版权 + 4 条条款                         |
| **Unlicense**    | 放弃所有权利（公有领域）   | 完整放弃声明                            |

> **不要**自行编写许可证正文——上述许可证均为标准化文本，必须**逐字复制**原始 LICENSE 文本。

---

## 模板（仅供了解结构，禁止作为法律文件）

```markdown
MIT License

Copyright (c) <YYYY> <copyright-holder>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 评审清单（LICENSE 专项）

- [ ] **全文复制** 所选许可证原文（不简化、不翻译关键法律条文）
- [ ] **版权年份** 与发布年份一致
- [ ] **版权持有人** 明确（个人姓名 / 公司名）
- [ ] **`package.json` 的 `license` 字段** 与 LICENSE 文件的 SPDX 标识一致（如 `MIT` / `Apache-2.0`）
- [ ] **文件路径** 严格为 `LICENSE`（无 `.md` 后缀，GitHub 才能识别）
- [ ] **NOTICE 文件**（Apache-2.0 必填）：若项目含第三方归属，写 `NOTICE` 文件
- [ ] **法律审查**：公司项目须法务审核后发布

## 反模式

- ❌ LICENSE 只写一行 "MIT License" 而无完整正文
- ❌ 自行修改许可证条文（哪怕只是「更友好」的措辞）
- ❌ `package.json` 的 `license` 字段与 LICENSE 文件不一致
- ❌ 把许可证放进 `LICENSE.md`（GitHub 无法识别，工具链报错）
- ❌ 双许可证（如 MIT/Apache-2.0）但文档只声明其中一个

## SPDX 标识速查

使用 [SPDX License List](https://spdx.org/licenses/) 标准标识符，与 `package.json` / `Cargo.toml` 等保持一致：

| 许可证       | SPDX 标识      |
| ------------ | -------------- |
| MIT          | `MIT`          |
| Apache-2.0   | `Apache-2.0`   |
| BSD-3-Clause | `BSD-3-Clause` |
| GPL-3.0      | `GPL-3.0`      |
| LGPL-3.0     | `LGPL-3.0`     |
| MPL-2.0      | `MPL-2.0`      |
| ISC          | `ISC`          |
| Unlicense    | `Unlicense`    |

## 范本参考

- [GitHub Choose a License](https://choosealicense.com/) —— 中文译本 + 全文复制入口
- [SPDX License List](https://spdx.org/licenses/) —— 标准化 SPDX 标识符

---

## 与其他文档的关系

| 文档                     | 与 LICENSE 的关系                                     |
| ------------------------ | ----------------------------------------------------- |
| **README**               | README 末尾「许可证」章节引用 LICENSE 文件            |
| **CONTRIBUTING**         | 贡献者协议条款指向 LICENSE                            |
| **package.json**         | `license` 字段使用 SPDX 标识（如 `"license": "MIT"`） |
| **NOTICE**（Apache-2.0） | 列第三方归属与商标声明                                |
