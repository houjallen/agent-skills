/**
 * @easbot/agent-skills 库入口
 *
 * 本包同时提供 CLI（bin: easbot-agent-skills → dist/cli.mjs）与库入口
 * （main/module/types → dist/index.*）。CLI 入口有顶层副作用（loadEnv / Log.init /
 * process.exit），不可作为 import 目标；本文件仅提供无副作用的只读 API。
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface SkillIndexEntry {
  name: string;
  description: string;
  sourceUrl: string;
  installName: string;
  skillPath: string;
  files: string[];
}

export interface SkillIndex {
  $schema: string;
  skills: SkillIndexEntry[];
}

/** 包版本（真源：package.json） */
export function getVersion(): string {
  const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf-8')) as { version: string };
  return pkg.version;
}

/** 打包后的技能根目录（发布态由 build 生成） */
export function getSkillsRoot(): string {
  return join(__dirname, '..', '.well-known', 'agent-skills', 'skills');
}

/** 读取构建生成的技能索引 */
export function getSkillsIndex(): SkillIndex {
  const indexPath = join(__dirname, '..', '.well-known', 'agent-skills', 'index.json');
  return JSON.parse(readFileSync(indexPath, 'utf-8')) as SkillIndex;
}
