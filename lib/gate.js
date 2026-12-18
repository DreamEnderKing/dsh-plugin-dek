import { posix as posixPath } from 'node:path';

export const GATE_VERSION = 'v1';

export function isRemoteMemoryPromptEnabled(config) {
  const value = config?.remoteMemoryPrompt;
  return value === true || value?.enabled === true;
}

export function buildMemoryGate(cwd, text) {
  if (typeof cwd !== 'string' || !cwd.startsWith('/')) {
    throw new Error('remote-memory-prompt: remote workspace cwd must be an absolute POSIX path');
  }
  if (typeof text !== 'string') {
    throw new Error('remote-memory-prompt: prompt text must be a string');
  }

  const workspace = cwd === '/' ? '/' : cwd.replace(/\/+$/, '');
  const agentsPath = posixPath.join(workspace, 'AGENTS.md');
  const generalReadmePath = posixPath.join(workspace, '.agent/general/README.md');

  return [
    `[remote-memory-prompt ${GATE_VERSION}]`,
    '在回答或执行任何动作前，先恢复经验库约束：',
    `1. 读取 ${agentsPath} 和 ${generalReadmePath}；按索引只读取本任务相关的经验文件。`,
    '2. 如果是续做，先读取当前任务已有的 session plan/state。',
    '3. 以下时点必须重新读取相关经验与计划：上下文压缩或恢复后；阶段切换、写入文件、重启服务等动作前；最终汇报前。不要只依赖上一轮摘要。',
    '4. 如果上述文件的最新内容已经完整存在于当前上下文且未变化，可复用已读内容；否则先读再继续。',
    '5. 完成后请在回复中简要标明本轮参考了哪些经验文件。',
    '----- 以下是 local main 的任务正文 -----',
    '',
  ].join('\n') + text;
}
