import { describe, expect, it } from 'vitest';
import { getArrowDistanceMm, getTargetRing, isArrowLimitReached, isArrowXRing, normalizePointFromPixels, scoreArrow } from './target';

describe('target scoring', () => {
  it('detects when an end has reached its configured arrow limit', () => {
    expect(isArrowLimitReached(2, 3)).toBe(false);
    expect(isArrowLimitReached(3, 3)).toBe(true);
    expect(isArrowLimitReached(4, 3)).toBe(true);
  });

  it('scores a 10 ring at center', () => {
    const score = scoreArrow(0, 0);
    expect(score).toBe(10);
  });

  it('scores a 9 ring near center just outside the 10 ring', () => {
    const score = scoreArrow(0, 0.13);
    expect(score).toBe(9);
  });

  it('scores at the visible 10-ring boundary and steps down outside it', () => {
    expect(scoreArrow(17 / 140, 0)).toBe(10);
    expect(scoreArrow(18 / 140, 0)).toBe(9);
  });

  it('identifies arrows inside the visible X-ring boundary', () => {
    expect(isArrowXRing(8 / 140, 0)).toBe(true);
    expect(isArrowXRing(9 / 140, 0)).toBe(false);
    expect(scoreArrow(8 / 140, 0)).toBe(10);
  });

  it('maps the visible target edge to the scoring target edge', () => {
    expect(normalizePointFromPixels(290, 150, 300, 300).x).toBe(1);
    expect(normalizePointFromPixels(150, 10, 300, 300).y).toBe(1);
    expect(scoreArrow(normalizePointFromPixels(290, 150, 300, 300).x, 0)).toBe(1);
  });

  it('scores a miss outside the target', () => {
    const score = scoreArrow(2.5, 0.5);
    expect(score).toBe(0);
  });

  it('reports ring geometry and distance in mm', () => {
    const ring = getTargetRing(0, 0);
    expect(ring).toBe('10-ring');
    expect(getArrowDistanceMm(0, 0)).toBe(0);
  });
});
