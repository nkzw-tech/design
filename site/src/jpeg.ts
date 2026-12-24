import { frameBounds } from '@nkzw/design/shared-framing';
import { lake, paint } from './lake.js';

export const formats = [
  { height: 900, label: 'Desktop', width: 1440 },
  { height: 1000, label: 'Square', width: 1000 },
  { height: 1152, label: 'Phone', width: 648 },
];
export type Sample = { blob: Blob; quality: number };
const qualities = [8, 18, 28, 38, 48, 56, 62, 68, 72, 76, 80, 84, 87, 90, 92, 94, 96, 98];

async function encode() {
  const raw = document.createElement('canvas');
  raw.width = 1920;
  raw.height = 1200;
  paint(raw, lake);
  const canvases = formats.map(({ height, width }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const rect = frameBounds(1.6, width / height, { x: 0.635, y: 0.5 });
    canvas
      .getContext('2d')!
      .drawImage(
        raw,
        rect.x * raw.width,
        rect.y * raw.height,
        rect.width * raw.width,
        rect.height * raw.height,
        0,
        0,
        width,
        height,
      );
    return canvas;
  });
  if (
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap === 'function' &&
    typeof Worker !== 'undefined'
  ) {
    const url = URL.createObjectURL(
      new Blob(
        [
          `
 self.onmessage=async ({data:{images,qualities}})=>{
 try{
 const rows=[];
 for(const image of images){
 const canvas=new OffscreenCanvas(image.width,image.height);
 canvas.getContext('2d').drawImage(image,0,0);
 image.close();
 const row=[];
 for(const quality of qualities){
 const blob=await canvas.convertToBlob({type:'image/jpeg',quality:quality/100});
 row.push({blob,quality});
 }
 rows.push(row);
 }
 self.postMessage(rows);
 }catch{self.postMessage(null)}
 };`,
        ],
        { type: 'text/javascript' },
      ),
    );
    let worker: Worker | undefined;
    try {
      const images = await Promise.all(canvases.map((canvas) => createImageBitmap(canvas)));
      const active = new Worker(url);
      worker = active;
      const result = await new Promise<Array<Array<Sample>> | null>((resolve) => {
        active.onmessage = (e) => resolve(e.data);
        active.onerror = () => resolve(null);
        active.postMessage({ images, qualities }, images);
      });
      if (result) {
        return result;
      }
    } catch {
      // A host can disallow workers for local documents.
    } finally {
      worker?.terminate();
      URL.revokeObjectURL(url);
    }
  }
  return Promise.all(
    canvases.map(async (canvas) => {
      const row: Array<Sample> = [];
      for (const quality of qualities) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', quality / 100),
        );
        if (!blob) {
          throw new Error('JPEG encoding failed');
        }
        row.push({ blob, quality });
      }
      return row;
    }),
  );
}

// The three examples share immutable files, never their controls or selections.
let pending: ReturnType<typeof encode> | undefined;
export function samples() {
  pending ??= encode().catch((error: unknown) => {
    pending = undefined;
    throw error;
  });
  return pending;
}
