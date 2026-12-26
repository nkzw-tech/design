export type Shortening = 'parent-first' | 'fish' | 'middle-ellipsis';

const graphemes = new Intl.Segmenter();

export function splitPath(path: string, abbreviateHome: boolean) {
  const display = abbreviateHome
    ? path.replace(/^(?:\/Users|\/home|[A-Za-z]:[\\/]Users)[\\/][^\\/]+(?=[\\/]|$)/, '~')
    : path;
  const parts = Array.from(display.matchAll(/([\\/]*)([^\\/]+)/g), ([, separator, name]) => {
    const letters = Array.from(graphemes.segment(name), ({ segment }) => segment);
    return {
      letters,
      min: name.startsWith('.') || /^[A-Za-z]:$/.test(name) ? Math.min(2, letters.length) : 1,
      name,
      separator,
    };
  });
  const tail = display.match(/[\\/]+$/)?.[0] ?? '';
  return { parts, tail };
}

type Part = ReturnType<typeof splitPath>['parts'][number];

function middle(letters: Array<string>, width: number) {
  if (letters.length <= width) {
    return letters.join('');
  }
  if (width < 3) {
    return '…' + (width === 2 ? letters.at(-1) : '');
  }
  const end = Math.floor((width - 1) / 2);
  return letters.slice(0, width - end - 1).join('') + '…' + letters.slice(-end).join('');
}

function fitLeaf(parts: Array<Part>, columns: number) {
  const leaf = parts.at(-1)!;
  const separator = parts.length > 1 && columns > 3 ? '…' + leaf.separator.slice(-1) : '';
  const width = Math.max(1, columns - separator.length);
  return [
    {
      name: leaf.name,
      separator,
      text: middle(leaf.letters, width),
      width: Math.min(width, leaf.letters.length),
    },
  ];
}

function full({ letters, name, separator }: Part) {
  return { name, separator, text: name, width: letters.length };
}

const size = (part: Part) => part.separator.length + part.letters.length;

export const pathColumns = (parts: Array<Part>) => parts.reduce((sum, part) => sum + size(part), 0);

function fitMiddle(parts: Array<Part>, columns: number) {
  if (pathColumns(parts) <= columns) {
    return parts.map(full);
  }

  // Start with …/file, then restore the first folder and the nearest parents.
  let start = 0;
  let end = parts.length - 1;
  let free = columns - size(parts[end]) - parts[0].separator.length - 1;
  if (end === 0 || free < 0) {
    return fitLeaf(parts, columns);
  }
  // Keep a useful folder alongside a home marker or drive when there is room.
  const leading = parts[0].name === '~' || /^[A-Za-z]:$/.test(parts[0].name) ? 2 : 1;
  while (start + 1 < end) {
    const left = parts[start].letters.length + parts[start + 1].separator.length;
    const right = size(parts[end - 1]);
    if (left <= free && (start < leading || right > free)) {
      free -= left;
      start++;
    } else if (right <= free) {
      free -= right;
      end--;
    } else {
      break;
    }
  }

  const hidden = parts
    .slice(start, end)
    .map(({ name, separator }, i) => (i ? separator + name : name))
    .join('');
  return [
    ...parts.slice(0, start).map(full),
    { name: hidden, separator: parts[start].separator, text: '…', width: 1 },
    ...parts.slice(end).map(full),
  ];
}

// Reserve the filename first, then spend the remaining columns on its ancestors.
export function fitPath(parts: Array<Part>, columns: number, shortening: Shortening, active = -1) {
  if (!parts.length) {
    return [];
  }
  if (shortening === 'middle-ellipsis') {
    return fitMiddle(parts, columns);
  }
  const last = parts.length - 1;
  const widths = parts.map(({ min }) => min);
  let free = columns - parts.reduce((sum, part) => sum + part.min + part.separator.length, 0);
  if (free < 0) {
    return fitLeaf(parts, columns);
  }
  for (let i = last; i >= 0 && free > 0; i--) {
    const amount = Math.min(parts[i].letters.length - widths[i], free);
    widths[i] += amount;
    free -= amount;
    if (shortening === 'fish') {
      break;
    }
  }

  // Borrow evenly from siblings. Only shorten the filename as a last resort.
  if (parts[active]) {
    const extra = parts[active].letters.length - widths[active];
    const spare = widths.map((width, i) =>
      i === active ? 0 : Math.max(0, width - (i === last ? 7 : parts[i].min)),
    );
    let needed = Math.max(0, extra - free);
    if (needed <= spare.reduce((sum, n) => sum + n, 0)) {
      widths[active] += extra;
      while (needed > 0) {
        const before = needed;
        for (let i = 0; i < last && needed; i++) {
          if (spare[i]) {
            widths[i]--;
            spare[i]--;
            needed--;
          }
        }
        if (needed === before) {
          widths[last] -= needed;
          break;
        }
      }
    }
  }
  return parts.map(({ letters, name, separator }, i) => ({
    name,
    separator,
    text: i === last ? middle(letters, widths[i]) : letters.slice(0, widths[i]).join(''),
    width: widths[i],
  }));
}
