import { expect, test } from 'vite-plus/test';
import { allocateBudget, redistribute } from '../budget.js';
import { containsSubject, fitSubjects, frameBounds } from '../framing.js';

test('whole unit rounding preserves each budget, including zero weights', () => {
  expect(allocateBudget(100, [1, 1, 1])).toEqual([34, 33, 33]);
  expect(allocateBudget(25, [0, 0])).toEqual([13, 12]);
  expect(allocateBudget(40, [0, 1, 3])).toEqual([0, 10, 30]);
  expect(allocateBudget(40, [0, -1, 3])).toEqual([]);
  for (let total = 0; total < 500; total++) {
    const parts = allocateBudget(total, [0.375, 0.425, 0.2]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
  }
});
test('rebalancing respects locked allocations and available capacity', () => {
  const values = [20, 30, 50];
  expect(redistribute(values, 1, 40, [0])).toEqual([20, 40, 40]);
  expect(redistribute(values, 1, 110, [0])).toEqual([20, 80, 0]);
  expect(redistribute(values, 1, 0, [0, 2])).toEqual(values);
  expect(redistribute(values, 0, 10, [0])).toEqual(values);
  expect(redistribute([0, 10, 0], 1, 0, [])).toEqual([5, 0, 5]);
});
test('framing computes source-relative bounds on both axes and protects subject extents', () => {
  const a = { id: 'a', label: 'Left', width: 0.2, x: 0.2, y: 0.5 };
  const b = { id: 'b', label: 'Right', width: 0.2, x: 0.5, y: 0.5 };
  const focus = fitSubjects([a, b]);
  const bounds = frameBounds(2, 1, focus);
  expect(bounds.x).toBeCloseTo(0.1);
  expect(bounds.width).toBe(0.5);
  expect(containsSubject(bounds, a)).toBe(true);
  expect(containsSubject(bounds, b)).toBe(true);
  expect(containsSubject(bounds, { ...b, width: 0.21 })).toBe(false);
  expect(frameBounds(1, 2, { x: 0.7, y: 1 })).toEqual({ height: 0.5, width: 1, x: 0, y: 0.5 });
  expect(frameBounds(2, 1, { x: 0, y: 0.7 })).toEqual({ height: 1, width: 0.5, x: 0, y: 0 });
  expect(fitSubjects([])).toEqual({ x: 0.5, y: 0.5 });
});
