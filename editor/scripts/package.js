import { cpSync } from 'node:fs';

for (const file of ['code.css', 'editor.css', 'link.css', 'source.css']) {
  cpSync('src/' + file, 'dist/' + file);
}
