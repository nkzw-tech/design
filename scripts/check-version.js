import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const tag = process.argv[2];
assert.match(tag ?? '', /^v\d+\.\d+\.\d+$/, 'Pass the proposed release tag, e.g. v1.1.0');
for (const [folder, name] of [
  ['design', '@nkzw/design'],
  ['editor', '@nkzw/design-editor'],
]) {
  const manifest = folder + '/package.json';
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  assert.equal(pkg.name, name, manifest + ' must be named ' + name);
  assert.notEqual(pkg.private, true, manifest + ' is private');
  assert.equal(
    'v' + pkg.version,
    tag,
    manifest + ' has version ' + pkg.version + ' but the tag is ' + tag,
  );
}
