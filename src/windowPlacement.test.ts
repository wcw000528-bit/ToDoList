import { describe, expect, it } from 'vitest';
import { clampBoundsToWorkArea, mainBoundsNearOrb } from './windowPlacement';

const main = { x: 0, y: 0, width: 400, height: 600 };
const workArea = { x: 0, y: 0, width: 1920, height: 1040 };

describe('mainBoundsNearOrb', () => {
  it('places the main window to the right of an orb when space is available', () => {
    expect(mainBoundsNearOrb({ x: 100, y: 200, width: 56, height: 56 }, main, workArea)).toMatchObject({ x: 168, y: 200 });
  });

  it('uses the left side of an orb near the right screen edge', () => {
    expect(mainBoundsNearOrb({ x: 1850, y: 200, width: 56, height: 56 }, main, workArea)).toMatchObject({ x: 1438, y: 200 });
  });

  it('keeps a main window inside the work area near the bottom edge', () => {
    expect(mainBoundsNearOrb({ x: 100, y: 1000, width: 56, height: 56 }, main, workArea)).toMatchObject({ x: 168, y: 440 });
  });

  it('uses the work area supplied for the orb display', () => {
    const secondary = { x: 1920, y: 0, width: 1280, height: 720 };
    expect(mainBoundsNearOrb({ x: 3100, y: 650, width: 56, height: 56 }, main, secondary)).toMatchObject({ x: 2688, y: 120 });
  });
});

describe('clampBoundsToWorkArea', () => {
  it('brings an offscreen main window back into the current work area', () => {
    expect(clampBoundsToWorkArea({ x: 2141, y: 102, width: 392, height: 772 }, workArea))
      .toEqual({ x: 1528, y: 102, width: 392, height: 772 });
  });

  it('keeps a position on a supplied secondary display', () => {
    const secondary = { x: -1280, y: 0, width: 1280, height: 1024 };
    expect(clampBoundsToWorkArea({ x: -900, y: 100, width: 400, height: 600 }, secondary))
      .toEqual({ x: -900, y: 100, width: 400, height: 600 });
  });

  it('clamps the orb using its own dimensions', () => {
    expect(clampBoundsToWorkArea({ x: 2445, y: 165, width: 56, height: 56 }, workArea))
      .toEqual({ x: 1864, y: 165, width: 56, height: 56 });
  });
});
