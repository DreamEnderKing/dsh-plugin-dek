import test from 'node:test';
import assert from 'node:assert/strict';
import { GATE_VERSION, buildMemoryGate, isRemoteMemoryPromptEnabled } from '../lib/gate.js';

test('feature switch is opt-in', () => {
  assert.equal(isRemoteMemoryPromptEnabled(undefined), false);
  assert.equal(isRemoteMemoryPromptEnabled({}), false);
  assert.equal(isRemoteMemoryPromptEnabled({ remoteMemoryPrompt: false }), false);
  assert.equal(isRemoteMemoryPromptEnabled({ remoteMemoryPrompt: true }), true);
  assert.equal(isRemoteMemoryPromptEnabled({ remoteMemoryPrompt: { enabled: true } }), true);
});

test('gate points to the workspace memory entry points and preserves the body', () => {
  const text = '请继续整理临时事项。';
  const out = buildMemoryGate('/root/projects', text);
  assert.match(out, new RegExp(`\\[remote-memory-prompt ${GATE_VERSION}\\]`));
  assert.match(out, /\/root\/projects\/AGENTS\.md/);
  assert.match(out, /\/root\/projects\/\.agent\/general\/README\.md/);
  assert.ok(out.endsWith(`\n${text}`));
  assert.ok(out.indexOf('----- 以下是 local main 的任务正文 -----') < out.lastIndexOf(text));
});

test('remote workspace path is normalized without losing its root', () => {
  const out = buildMemoryGate('/root/projects/', 'x');
  assert.match(out, /\/root\/projects\/AGENTS\.md/);
  assert.doesNotMatch(out, /\/root\/projects\/\/AGENTS\.md/);
  assert.match(buildMemoryGate('/', 'x'), /读取 \/AGENTS\.md 和 \/\.agent\/general\/README\.md/);
});

test('invalid input fails closed', () => {
  assert.throws(() => buildMemoryGate('', 'x'), /absolute POSIX path/);
  assert.throws(() => buildMemoryGate('/root/projects', null), /must be a string/);
});
