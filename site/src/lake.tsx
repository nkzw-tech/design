import { useLayoutEffect, useRef, type CSSProperties } from 'react';

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const clock = (t: number) =>
  String(16 + Math.floor(t / 60)) + ':' + String(t % 60).padStart(2, '0');
export const sun = (t: number) => [0.34 + 0.00225 * t, 0.135 + 0.4 * Math.pow(t / 150, 1.44)];
export type Art = { birds: boolean; blue: boolean; boat: boolean; mist: boolean; time: number };
export const lake: Art = { birds: true, blue: false, boat: true, mist: true, time: 108 };
const horizons = [
  [
    0,
    '3883bf',
    '8bd4ed',
    'ffe5ab',
    '5dacbd',
    '1c5686',
    '598ea3',
    '336c80',
    '204c60',
    '163647',
    '0d2638',
    'fffbd4',
  ],
  [
    86,
    '406eb6',
    'ffb485',
    'ffe7a6',
    'f8abb0',
    '395698',
    'ba8490',
    '846994',
    '514b79',
    '323557',
    '171c39',
    'fff8cb',
  ],
  [
    122,
    '504591',
    'ff8275',
    'ffcb74',
    'e6728b',
    '403878',
    'ce617a',
    '9f5573',
    '663f73',
    '392f59',
    '161633',
    'fff4bd',
  ],
  [
    155,
    '3b307c',
    'd767a0',
    'ff9c66',
    'b65397',
    '352e6f',
    '934e81',
    '714172',
    '473366',
    '302552',
    '101330',
    'ffecb2',
  ],
  [
    193,
    '1c205f',
    '6866bf',
    'ffa17d',
    '7464bc',
    '171d4d',
    '564f97',
    '3d4082',
    '2a3068',
    '1d2150',
    '0c1230',
    'ffdfa8',
  ],
  [
    240,
    '071939',
    '1f4682',
    '668fe3',
    '23458b',
    '071a3d',
    '274076',
    '1b325f',
    '172b57',
    '101e42',
    '060f25',
    'e1ebff',
  ],
] as const;
function mix(a: string, b: string, p: number) {
  return (
    '#' +
    [0, 2, 4]
      .map((k) =>
        Math.round(
          Number.parseInt(a.slice(k, k + 2), 16) * (1 - p) +
            Number.parseInt(b.slice(k, k + 2), 16) * p,
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function palette(time: number) {
  const t = clamp(time, 0, 240);
  const i = Math.max(
    1,
    horizons.findIndex((x) => x[0] >= t),
  );
  const a = horizons[i - 1],
    b = horizons[i];
  return a.slice(1).map((c, j) => mix(String(c), String(b[j + 1]), (t - a[0]) / (b[0] - a[0])));
}
const noise = (seed: number) => () => {
  seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
  return seed / 4_294_967_296;
};
let grain: HTMLCanvasElement;
function paper() {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = grain.height = 256;
    const ctx = grain.getContext('2d')!,
      data = ctx.createImageData(256, 256),
      rng = noise(189);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = 255 * rng();
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
  }
  return grain;
}
type Point = [number, number];
export function paint(canvas: HTMLCanvasElement, art: Art) {
  const { birds, blue, boat, mist, time } = art;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const small = canvas.width < 440;
  const [sky, mid, haze, surface, deep, far, rock, slope, trees, ink, cream] = palette(time);
  const [sx, sy] = sun(time).map((v, i) => v * (i ? 1000 : 1600));
  const dark = clamp((time - 141) / 84);
  ctx.save();
  ctx.scale(canvas.width / 1600, canvas.height / 1000);
  const g = (a: number, b: number, ...colors: Array<string>) => {
    const grad = ctx.createLinearGradient(0, a, 0, b);
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
    return grad;
  };
  function glow(x: number, y: number, r: number, col: string, alpha: number) {
    ctx.globalAlpha = alpha;
    const radial = ctx.createRadialGradient(x, y, 0, x, y, r);
    radial.addColorStop(0, col);
    radial.addColorStop(1, col + '00');
    ctx.fillStyle = radial;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.globalAlpha = 1;
  }
  function disc(x: number, y: number, r: number, col: string) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function poly(color: string | CanvasGradient, pts: Array<Point>) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of pts) {
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = g(0, 555, sky, mid, haze);
  ctx.fillRect(0, 0, 1600, 1000);
  glow(sx, sy, 510, cream, 0.48 * (1 - dark));
  glow(sx, sy, 175, cream, 0.46 * (1 - dark));
  if (time > 140) {
    const rng = noise(753);
    for (let i = 0; i < 210; i++) {
      const x = rng() * 1600,
        y = rng() * 440;
      ctx.globalAlpha = (1 - y / 480) * dark * (0.4 + rng() * 0.6);
      disc(x, y, rng() * 2.2, cream);
    }
    ctx.globalAlpha = 1;
    const moonY = 435 - (time - 140) * 2.68;
    glow(789, moonY, 137, '#e9eaff', 0.34 * dark);
    ctx.globalAlpha = dark;
    disc(789, moonY, 36, '#fff7dc');
    ctx.globalAlpha = 1;
  }
  disc(sx, sy, 65, cream);
  const cloud = noise(428);
  for (let i = 0; i < 35; i++) {
    const x = cloud() * 1830 - 160 + time * 0.6,
      y = cloud() * 355 + 73,
      len = cloud() * 250 + 60;
    ctx.globalAlpha = (0.05 + cloud() * 0.24) * (1 - dark * 0.6);
    poly(i % 3 === 0 ? sky : cream, [
      [x, y],
      [x + len * 0.22, y - cloud() * 10],
      [x + len * 0.4, y - cloud() * 6],
      [x + len, y - 3],
      [x + len * 0.76, y + 2],
      [x + len * 0.23, y + 4],
    ]);
  }
  ctx.globalAlpha = 1;
  const peaks: Array<Point> = [
    [0, 304],
    [75, 267],
    [122, 290],
    [237, 206],
    [285, 231],
    [366, 128],
    [443, 213],
    [464, 213],
    [548, 310],
    [592, 274],
    [697, 375],
    [773, 350],
    [918, 448],
    [1018, 482],
    [1094, 452],
    [1153, 463],
    [1252, 405],
    [1310, 416],
    [1410, 328],
    [1464, 352],
    [1600, 252],
  ];
  function ridge(
    points: Array<Point>,
    color: string | CanvasGradient,
    base: number,
    rough: number,
    seed: number,
  ) {
    const rand = noise(seed);
    const edge: Array<Point> = [];
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1],
        [x1, y1] = points[i];
      for (let x = x0; x < x1; x += small ? 8 : 3) {
        edge.push([x, y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + (rand() - 0.5) * rough]);
      }
    }
    poly(color, [...edge, points.at(-1)!, [points.at(-1)![0], base], [points[0][0], base]]);
  }
  ridge(peaks, g(130, 560, rock, far, haze), 560, 10, 115);
  ctx.globalAlpha = 0.78;
  poly(rock, [
    [0, 304],
    [75, 267],
    [122, 290],
    [237, 206],
    [285, 232],
    [366, 128],
    [344, 233],
    [307, 248],
    [285, 334],
    [187, 455],
    [0, 472],
  ]);
  poly(rock, [
    [366, 128],
    [405, 218],
    [390, 201],
    [415, 268],
    [388, 249],
    [319, 379],
    [369, 253],
    [337, 264],
  ]);
  poly(rock, [
    [464, 213],
    [498, 303],
    [452, 288],
    [415, 388],
    [487, 326],
    [538, 381],
    [592, 274],
    [573, 362],
    [545, 426],
    [344, 468],
  ]);
  poly(rock, [
    [1410, 328],
    [1435, 389],
    [1464, 352],
    [1600, 252],
    [1600, 475],
    [1300, 458],
  ]);
  ctx.globalAlpha = 0.94 - dark * 0.6;
  const snow = g(120, 376, cream, haze, far);
  poly(snow, [
    [267, 258],
    [366, 127],
    [443, 213],
    [464, 212],
    [550, 311],
    [470, 245],
    [476, 272],
    [436, 233],
    [414, 235],
    [389, 199],
    [396, 224],
    [367, 167],
    [350, 237],
    [345, 205],
    [322, 230],
    [320, 219],
  ]);
  poly(snow, [
    [176, 260],
    [237, 205],
    [286, 232],
    [272, 243],
    [237, 218],
    [220, 248],
    [214, 235],
  ]);
  poly(snow, [
    [549, 314],
    [592, 274],
    [677, 355],
    [600, 301],
    [611, 331],
    [590, 297],
    [562, 333],
  ]);
  poly(snow, [
    [1358, 372],
    [1410, 326],
    [1464, 351],
    [1433, 346],
    [1418, 363],
    [1402, 341],
  ]);
  ctx.globalAlpha = 1;
  if (mist) {
    glow(659, 402, 544, haze, 0.36);
  }
  ridge(
    [
      [0, 266],
      [97, 323],
      [167, 344],
      [243, 387],
      [380, 429],
      [473, 404],
      [652, 459],
      [740, 461],
      [871, 505],
      [1030, 518],
      [1158, 489],
      [1321, 449],
      [1484, 413],
      [1600, 345],
    ],
    g(325, 548, slope, far),
    555,
    8,
    377,
  );
  if (mist) {
    const m = noise(147);
    for (let i = 0; i < 22; i++) {
      const x = m() * 1600,
        y = m() * 130 + 376;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.057);
      glow(0, 0, m() * 375 + 180, haze, 0.39);
      ctx.restore();
    }
  }
  ctx.fillStyle = g(533, 1000, haze, surface, deep);
  ctx.fillRect(0, 533, 1600, 467);
  // Broken specular reflections converge at the waterline.
  const shine = noise(142),
    lx = time > 192 ? 789 : sx;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 533, 1600, 467);
  ctx.clip();
  ctx.translate(lx, 540);
  ctx.scale(0.38, 1);
  glow(0, 0, 430, cream, 0.63 * (1 - dark * 0.8));
  ctx.restore();
  for (let i = 0; i < (small ? 410 : 1720); i++) {
    const x = shine() * 1600,
      y = shine() * 454 + 535,
      d = (y - 530) / 500;
    ctx.globalAlpha = shine() * 0.23;
    ctx.fillStyle = i % 4 ? deep : cream;
    ctx.fillRect(x, y, shine() * (65 * d + 18), 0.65 + d * 3.5);
  }
  for (let i = 0; i < 235; i++) {
    const d = shine() ** 1.6;
    const x = lx + (shine() + shine() - 1) * (65 + 210 * d);
    ctx.globalAlpha = shine() * (1 - d * 0.92) * (time > 192 ? 0.52 : 1);
    ctx.fillStyle = cream;
    ctx.fillRect(x - 16, 535 + d * 414, shine() * 85 + 3, shine() * 4 + 1);
  }
  ctx.globalAlpha = 1;
  function pine(x: number, y: number, h: number, col: string, rng: () => number) {
    ctx.fillStyle = col;
    ctx.fillRect(x - h * 0.014, y - h * 0.85, h * 0.028, h * 0.88);
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    const n = small ? 6 : 15;
    for (let side = 1; side >= -1; side -= 2) {
      for (let i = 0; i < n; i++) {
        const j = side > 0 ? i + 1 : n - i,
          r = j / n;
        const w = (0.024 + r * 0.127) * h * (0.72 + rng() * 0.52);
        ctx.lineTo(x + side * w, y - h + r * h * 0.88);
        ctx.lineTo(x + side * w * 0.53, y - h + r * h * 0.87 - h * 0.038);
      }
      if (side > 0) {
        ctx.lineTo(x, y - h * 0.145);
      }
    }
    ctx.closePath();
    ctx.fill();
  }
  function cape(line: Array<Point>, height: number, col: string, seed: number) {
    const y = line.at(-1)![1],
      r = noise(seed);
    ctx.save();
    ctx.translate(0, y * 1.65);
    ctx.scale(1, -0.65);
    ctx.globalAlpha = 0.35;
    ridge(line, col, y, 4, seed);
    ctx.restore();
    if (y < 950) {
      const m = noise(seed);
      for (let i = 0; i < 135; i++) {
        ctx.globalAlpha = m() * 0.45;
        ctx.fillStyle = i % 2 ? col : haze;
        const left = line[0][0],
          right = line.at(-1)![0];
        ctx.fillRect(
          left + (right - left) * m() - 23,
          y + 65 * m() ** 2,
          8 + 60 * m(),
          0.5 + m() * 2,
        );
      }
      ctx.globalAlpha = 1;
    }
    ridge(line, col, y, 5, seed);
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, d] = line[i];
      for (let x = a; x < c; x += Math.max(2, height * 0.044)) {
        const base = b + ((d - b) * (x - a)) / (c - a);
        const h = height * (0.16 + r() * 0.84) * Math.min(1, (y - base) / height + 0.16);
        pine(x, base + 3, h, col, r);
      }
    }
  }
  cape(
    [
      [0, 340],
      [102, 381],
      [252, 419],
      [336, 441],
      [413, 446],
      [592, 508],
      [777, 532],
      [851, 545],
    ],
    28,
    slope,
    99,
  );
  cape(
    [
      [1160, 548],
      [1300, 498],
      [1390, 475],
      [1474, 449],
      [1600, 391],
      [1600, 548],
    ],
    26,
    slope,
    38,
  );
  cape(
    [
      [0, 420],
      [194, 448],
      [316, 494],
      [478, 521],
      [540, 554],
      [674, 584],
    ],
    57,
    trees,
    102,
  );
  cape(
    [
      [1230, 605],
      [1375, 550],
      [1445, 499],
      [1600, 458],
      [1600, 605],
    ],
    62,
    trees,
    345,
  );
  if (boat) {
    ctx.save();
    ctx.translate(1112, 732);
    ctx.globalAlpha = 0.4;
    poly(ink, [
      [-67, 5],
      [-21, 12],
      [30, 15],
      [62, 6],
      [37, 23],
      [-29, 25],
    ]);
    poly(cream, [
      [-52, 25],
      [2, 113],
      [0, 28],
    ]);
    for (let j = 0; j < 7; j++) {
      ctx.fillRect(-49 + j * 6, 32 + j * 11, 75 - j * 6, 3);
    }
    ctx.globalAlpha = 1;
    poly(ink, [
      [-70, -6],
      [72, -8],
      [49, 11],
      [-52, 10],
    ]);
    poly(cream, [
      [-75, -9],
      [75, -12],
      [72, -6],
      [-70, -4],
    ]);
    ctx.fillStyle = ink;
    ctx.fillRect(-2, -144, 3, 139);
    poly('#ffeed1', [
      [-5, -141],
      [-5, -17],
      [-62, -15],
    ]);
    poly('#ffb369', [
      [5, -116],
      [57, -18],
      [5, -20],
    ]);
    poly('#e1573f', [
      [2, -143],
      [28, -136],
      [2, -131],
    ]);
    ctx.restore();
  }
  if (birds) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [x, y, k] of [
      [1156, 206, 0.9],
      [1190, 175, 0.54],
      [1241, 201, 1.1],
      [1275, 146, 0.67],
      [1331, 171, 0.4],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x - 20 * k, y - 8 * k);
      ctx.quadraticCurveTo(x - 7 * k, y - 9 * k, x, y);
      ctx.quadraticCurveTo(x + 8 * k, y - 12 * k, x + 20 * k, y - 13 * k);
      ctx.stroke();
    }
  }
  // Foreground framing and islands.
  cape(
    [
      [0, 609],
      [93, 668],
      [207, 698],
      [331, 761],
      [386, 809],
      [507, 844],
      [619, 891],
      [778, 962],
      [830, 1000],
    ],
    193,
    ink,
    473,
  );
  cape(
    [
      [1280, 1000],
      [1424, 941],
      [1443, 838],
      [1518, 768],
      [1600, 757],
      [1600, 1000],
    ],
    192,
    ink,
    601,
  );
  const rn = noise(31);
  for (const [x, y, h] of [
    [45, 705, 435],
    [122, 735, 310],
    [218, 806, 263],
    [356, 850, 182],
    [437, 889, 136],
    [1542, 783, 337],
    [1478, 877, 216],
  ]) {
    pine(x, y, h, ink, rn);
  }
  if (blue) {
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = '#3c69be';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 0, 1600, 1000);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  if (canvas.width > 380) {
    ctx.save();
    ctx.globalAlpha = 0.122;
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(paper(), 'repeat')!;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
}

export function Picture({
  art,
  style,
  width = 1280,
}: {
  art: Art;
  style?: CSSProperties;
  width?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { birds, blue, boat, mist, time } = art;
  useLayoutEffect(() => {
    paint(ref.current!, { birds, blue, boat, mist, time });
  }, [birds, blue, boat, mist, time, width]);
  return (
    <canvas
      aria-label={'Mountain lake at ' + clock(art.time) + (art.boat ? ' with a sailboat' : '')}
      height={width * 0.625}
      ref={ref}
      role="img"
      style={style}
      width={width}
    />
  );
}
