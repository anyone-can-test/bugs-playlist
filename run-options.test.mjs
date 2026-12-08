import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadRunOptions, parseArgs } from './bugs-playlist.mjs';

async function resolve(args, config) {
  if (!config) return loadRunOptions(parseArgs(args).options);
  const directory = await mkdtemp(path.join(tmpdir(), 'bugs-options-'));
  try {
    const file = path.join(directory, 'config.json');
    await writeFile(file, JSON.stringify(config));
    return await loadRunOptions(parseArgs(['--config', file, ...args]).options);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('program-name alias selects Yoon Sang without a config', async () => {
  const result = await resolve(['--program-name', '윤상']);
  assert.equal(result.programCode, 'FM4U000001070');
});

test('CLI name overrides both configured code and configured program selector', async () => {
  for (const config of [
    { programCode: 'RAMFM300', programName: '배철수 음악캠프' },
    { program: '배캠', programCode: 'RAMFM300' },
    { program: '배캠' },
  ]) {
    const result = await resolve(['--program-name', '윤상'], config);
    assert.equal(result.programCode, 'FM4U000001070');
    assert.equal(result.program, 'today-morning-yoon');
    assert.equal(result.programName, '윤상');
  }
});

test('CLI program replaces the configured name as well as code', async () => {
  const result = await resolve(['--program', '윤상'], { programName: '배캠', programCode: 'RAMFM300' });
  assert.equal(result.programCode, 'FM4U000001070');
  assert.equal(result.programName, '오늘아침 윤상입니다');
});

test('explicitly conflicting CLI code and name fail before collecting', async () => {
  await assert.rejects(resolve(['--program-name', '윤상', '--program-code', 'RAMFM300']), /일치하지 않습니다/);
  await assert.rejects(resolve(['--program', '배캠', '--program-name', '윤상']), /서로 다른/);
});

test('unknown CLI name cannot silently inherit a configured code', async () => {
  await assert.rejects(resolve(['--program-name', 'unknown'], { programCode: 'RAMFM300' }), /등록되지 않은/);
});

test('defaults and config-only selection continue to work', async () => {
  assert.equal((await resolve([])).programCode, 'RAMFM300');
  assert.equal((await resolve([], { programName: '윤상' })).programCode, 'FM4U000001070');
  assert.equal((await resolve([], { programCode: 'RAMFM300', programName: '배철수 음악캠프' })).programCode, 'RAMFM300');
});

test('configured Yoon Sang name overrides a leftover Baechul code', async () => {
  for (const config of [
    { programName: '윤상', programCode: 'RAMFM300' },
    { program: '윤상', programCode: 'RAMFM300' },
  ]) {
    const result = await resolve([], config);
    assert.equal(result.programCode, 'FM4U000001070');
    assert.equal(result.program, 'today-morning-yoon');
  }
});

test('CLI code conflicting with configured name explains how to fix the command', async () => {
  await assert.rejects(resolve(['--program-code', 'RAMFM300'], { programName: '윤상' }), /명령행 --program-code RAMFM300.*제거하거나 FM4U000001070/);
});

test('config-only custom name and code remain supported', async () => {
  const result = await resolve([], { programName: 'Custom Radio', programCode: 'CUSTOM123' });
  assert.equal(result.programCode, 'CUSTOM123');
});

test('custom names with explicit codes remain supported', async () => {
  const result = await resolve(['--program-name', 'Custom Radio', '--program-code', 'CUSTOM123']);
  assert.equal(result.programCode, 'CUSTOM123');
  assert.equal(result.programName, 'Custom Radio');
});
