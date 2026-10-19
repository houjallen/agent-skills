/**
 * dependency 扫描器单元测试 (Dependency Scanner)
 *
 * 参考规范：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 *
 * 覆盖维度（与 review-spec §6.6 / §7.4 CF-003/008 对齐）：
 * - CF-003 第三方 import 白名单
 *   - Node 内置模块（fs/path/url 等）→ 永远放行
 *   - 默认白名单（js-yaml/jszip）→ 放行
 *   - --allow-deps 扩展包 → 放行
 *   - 白名单外 → P0
 *   - 模板字符串内 `from '${var}'` → 不误报
 * - CF-008 shebang 必须 `#!/usr/bin/env node` 或 `#!/usr/bin/env tsx`
 *   - 合法 shebang → 不报
 *   - 缺 shebang → 不报（脚本规范不强求）
 *   - 错误 shebang（如 `#!/bin/bash`）→ P1
 * - 豁免：测试目录 / *.test.ts / *.spec.ts → 跳过得自动放行任意 import
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { createDependencyScanner } from '../../skills/builtin/eas-skill-creator/scripts/src/scanners/dependency.js';

let tmpDir: string;
beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dep-test-'));
});
afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

async function writeTs(rel: string, content: string): Promise<void> {
  const abs = path.join(tmpDir, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, 'utf8');
}

describe('scanners/dependency', () => {
  describe('CF-003 Node 内置模块', () => {
    it.each(['fs', 'path', 'url', 'os', 'stream', 'crypto', 'http'])('%s → 放行', async (mod) => {
      await writeTs('scripts/a.ts', `import * as ${mod.replace(/[^a-z]/g, '')} from '${mod}';\n`);
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('node:fs / node:path → 放行', async () => {
      await writeTs('scripts/a.ts', "import * as fs from 'node:fs';\nimport * as p from 'node:path';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('fs/promises（裸名子模块）→ 放行', async () => {
      await writeTs('scripts/a.ts', "import { copyFile } from 'fs/promises';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('相对路径 `./util` / `../shared` → 放行（不进白名单判定）', async () => {
      await writeTs('scripts/a.ts', "import { x } from './util';\nimport { y } from '../shared';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });
  });

  describe('CF-003 默认白名单', () => {
    it('js-yaml → 默认放行', async () => {
      await writeTs('scripts/a.ts', "import * as yaml from 'js-yaml';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('jszip → 默认放行', async () => {
      await writeTs('scripts/a.ts', "import JSZip from 'jszip';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });
  });

  describe('CF-003 --allow-deps 扩展', () => {
    it('白名单外但传入 --allow-deps → 放行', async () => {
      await writeTs('scripts/a.ts', "import { z } from 'zod';\n");
      const scanner = createDependencyScanner({ extraAllowed: ['zod'] });
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('白名单外未传 --allow-deps → P0', async () => {
      await writeTs('scripts/a.ts', "import { z } from 'zod';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-003' && x.message.includes('zod'));
      expect(f?.severity).toBe('P0');
    });
  });

  describe('CF-003 字符串模板与 import 关键字', () => {
    it("`from '${var}'` 在字符串模板内 → 不误报", async () => {
      await writeTs('scripts/a.ts', "console.log(`Note: Normalized from '${rawSkillName}' to '${skillName}'.`);\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('`from "x"` 在普通字符串（非 import）→ 不报（无 import 关键字）', async () => {
      await writeTs('scripts/a.ts', 'const s = \'from "x" is not an import\';\n');
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });
  });

  describe('CF-003 文件级豁免', () => {
    it('__tests__/ 目录下的 vitest import → 不报', async () => {
      await writeTs('scripts/__tests__/x.test.ts', "import { describe, it } from 'vitest';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('*.spec.ts 测试文件 → 不报', async () => {
      await writeTs('scripts/y.spec.ts', "import { z } from 'zod';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf003 = findings.filter((f) => f.id === 'CF-003');
      expect(cf003).toHaveLength(0);
    });

    it('非测试目录的 zod 仍报 P0', async () => {
      await writeTs('scripts/util.ts', "import { z } from 'zod';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-003' && x.message.includes('zod'));
      expect(f?.severity).toBe('P0');
    });
  });

  describe('CF-008 shebang', () => {
    it('合法 `#!/usr/bin/env node` → 不报', async () => {
      await writeTs('scripts/a.ts', "#!/usr/bin/env node\nimport * as fs from 'fs';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf008 = findings.filter((f) => f.id === 'CF-008');
      expect(cf008).toHaveLength(0);
    });

    it('合法 `#!/usr/bin/env tsx` → 不报', async () => {
      await writeTs('scripts/a.ts', "#!/usr/bin/env tsx\nimport * as fs from 'fs';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf008 = findings.filter((f) => f.id === 'CF-008');
      expect(cf008).toHaveLength(0);
    });

    it('`#!/bin/bash` → P1', async () => {
      await writeTs('scripts/a.ts', "#!/bin/bash\nimport * as fs from 'fs';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-008');
      expect(f?.severity).toBe('P1');
    });

    it('无 shebang（普通 .ts） → 不报（不强求）', async () => {
      await writeTs('scripts/a.ts', "import * as fs from 'fs';\n");
      const scanner = createDependencyScanner();
      const findings = await scanner.scan(tmpDir);
      const cf008 = findings.filter((f) => f.id === 'CF-008');
      expect(cf008).toHaveLength(0);
    });
  });
});
