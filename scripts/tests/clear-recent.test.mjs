import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'clear_recent.py');
const card = '    <section class="section recent-articles">\n      <h3><a href="archive/2026-12-22.html">t</a></h3>\n    </section>\n';
const tail = '\n    <footer>\n      <a href="./">過去の記事</a>\n    </footer>\n</html>\n';

function run(t, input) {
  const dir = mkdtempSync(path.join(tmpdir(), 'clear-recent-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'page.html');
  writeFileSync(file, input);
  const { status } = spawnSync('python3', [script, file]);
  return { status, output: readFileSync(file, 'utf8') };
}

for (const [name, start] of [['indented', '    <!-- recent:start -->'], ['unindented', '<!-- recent:start -->']]) {
  test(`a filled recent section is emptied and both marker lines stay (${name} start marker)`, t => {
    const { status, output } = run(t, `<article>a</article>\n${start}\n${card}    <!-- recent:end -->\n${tail}`);
    assert.equal(output, `<article>a</article>\n${start}\n    <!-- recent:end -->\n${tail}`);
    assert.equal(status, 0);
  });
}

for (const [name, input, expectedStatus] of [
  ['an already empty section', `    <!-- recent:start -->\n    <!-- recent:end -->\n${tail}`, 0],
  ['a page without markers', `<article>a</article>\n${tail}`, 0],
  ['a page whose end marker is missing', `    <!-- recent:start -->\n${card}${tail}`, 1],
  ['a page whose start marker is missing', `${card}    <!-- recent:end -->\n${tail}`, 1],
  ['a page whose markers share one line', `    <!-- recent:start --><!-- recent:end -->\n${card}${tail}`, 1],
]) {
  test(`${name} is left unchanged and exits ${expectedStatus}`, t => {
    assert.deepEqual(run(t, input), { status: expectedStatus, output: input });
  });
}
