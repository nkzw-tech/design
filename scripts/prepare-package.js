import { copyFileSync, rmSync } from 'node:fs';

// Don't carry files from deleted modules into the next package.
rmSync('dist', { force: true, recursive: true });
copyFileSync('../LICENSE', 'LICENSE');
