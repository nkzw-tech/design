import { expect, test } from 'vite-plus/test';
import { fitPath, splitPath, type Shortening } from '../fitPath.js';

function display(path: string, columns: number, style: Shortening = 'parent-first', active = -1) {
  const { parts, tail } = splitPath(path, true);
  return (
    fitPath(parts, columns - tail.length, style, active)
      .map(({ separator, text }) => separator + text)
      .join('') + tail
  );
}

test('shortening prioritizes the file and allocates the remaining columns by style', () => {
  const path = '/Users/maya/parks/vista/photo.jpg';
  expect(display(path, 19)).toBe('~/p/vista/photo.jpg');
  expect(display(path, 80, 'fish')).toBe('~/p/v/photo.jpg');
  expect(display(path, 80)).toBe('~/parks/vista/photo.jpg');
  expect(display(path, 19, 'parent-first', 1)).toBe('~/parks/v/photo.jpg');
  expect(display(path, 80, 'fish', 2)).toBe('~/p/vista/photo.jpg');
});

test('long names stay within the budget even when the requested reveal cannot fit', () => {
  const path = 'projects/components/navigation/SearchField.tsx';
  for (let width = 1; width <= path.length; width++) {
    for (const shortening of ['parent-first', 'fish', 'middle-ellipsis'] as const) {
      for (let active = -1; active <= 3; active++) {
        expect(display(path, width, shortening, active).length).toBeLessThanOrEqual(width);
      }
    }
  }
  expect(display(path, 17, 'parent-first', 2)).toBe(display(path, 17));
  expect(display(path, 17)).toBe('p/c/n/Searc…d.tsx');
});

test('paths preserve separators, roots, hidden prefixes and grapheme boundaries', () => {
  expect(display('/home/maya/.config/editor/', 80, 'fish')).toBe('~/.c/editor/');
  expect(display(String.raw`C:\Users\maya\studio\index.ts`, 80, 'fish')).toBe(
    String.raw`~\s\index.ts`,
  );
  expect(display(String.raw`D:\studio\index.ts`, 80, 'fish')).toBe(String.raw`D:\s\index.ts`);
  expect(display('e\u0301cole/notes', 80, 'fish')).toBe('e\u0301/notes');
  expect(display('/', 1)).toBe('/');
  expect(display('', 1)).toBe('');
  expect(splitPath('/Users/maya/notes', false).parts[0].name).toBe('Users');
});

test('middle ellipsis restores whole folders as the row grows', () => {
  const path = 'Projects/studio/engine/lib/MapData.tsx';
  const fit = (text: string) => expect(display(path, text.length, 'middle-ellipsis')).toBe(text);
  fit('…/MapData.tsx');
  fit('…/lib/MapData.tsx');
  fit('Projects/…/MapData.tsx');
  fit('Projects/…/lib/MapData.tsx');
  fit('Projects/…/engine/lib/MapData.tsx');
  fit(path);
  const { parts } = splitPath(path, true);
  expect(fitPath(parts, 26, 'middle-ellipsis')[1]).toMatchObject({
    name: 'studio/engine',
    text: '…',
    width: 1,
  });
  expect(display('/home/maya/Projects/Studio/Documents/Design/Notes', 25, 'middle-ellipsis')).toBe(
    '~/Projects/…/Design/Notes',
  );
  expect(display(String.raw`D:\folder\archive\lib\name`, 13, 'middle-ellipsis')).toBe(
    String.raw`D:\…\lib\name`,
  );
  expect(display('/src/long-directory/lib/', 11, 'middle-ellipsis')).toBe('/src/…/lib/');
  expect(display('LongName.ts', 7, 'middle-ellipsis')).toBe('Lon….ts');
});
