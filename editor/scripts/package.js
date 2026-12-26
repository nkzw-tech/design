import { cpSync } from 'node:fs';

for (const file of ['editor.css', 'link.css', 'source.css']) {
  cpSync('src/' + file, 'dist/' + file);
}
