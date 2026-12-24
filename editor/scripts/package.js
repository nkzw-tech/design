import { cpSync } from 'node:fs';

for (const file of ['editor.css', 'source.css']) {
  cpSync('src/' + file, 'dist/' + file);
}
