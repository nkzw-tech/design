import { clamp, type Point } from './useDragSelection.js';

export type FrameSubject = Point & { height?: number; id: string; label: string; width?: number };
export type Frame = Point & { pins?: ReadonlyArray<string> };
export type FrameFormat = { aspectRatio: number; label: string };

// All coordinates are fractions of the source, including the returned crop origin and extent.
export function frameBounds(source: number, target: number, point: Point) {
  const width = Math.min(1, target / source),
    height = Math.min(1, source / target);
  return {
    height,
    width,
    x: clamp(point.x - width / 2, 0, 1 - width),
    y: clamp(point.y - height / 2, 0, 1 - height),
  };
}

export function fitSubjects(subjects: ReadonlyArray<FrameSubject>): Frame {
  if (!subjects.length) {
    return { x: 0.5, y: 0.5 };
  }
  function center(axis: 'x' | 'y', size: 'width' | 'height') {
    const low = Math.min(...subjects.map((p) => p[axis] - (p[size] ?? 0) / 2));
    const high = Math.max(...subjects.map((p) => p[axis] + (p[size] ?? 0) / 2));
    return clamp((low + high) / 2);
  }
  return { pins: subjects.map((p) => p.id), x: center('x', 'width'), y: center('y', 'height') };
}
export function containsSubject(bounds: ReturnType<typeof frameBounds>, subject: FrameSubject) {
  const { height = 0, width = 0, x, y } = subject;
  return (
    x - width / 2 >= bounds.x - 1e-9 &&
    x + width / 2 <= bounds.x + bounds.width + 1e-9 &&
    y - height / 2 >= bounds.y - 1e-9 &&
    y + height / 2 <= bounds.y + bounds.height + 1e-9
  );
}
