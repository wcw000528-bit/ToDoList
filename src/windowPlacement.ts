export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));

export function clampBoundsToWorkArea(bounds: WindowBounds, workArea: WindowBounds): WindowBounds {
  const workRight = workArea.x + workArea.width;
  const workBottom = workArea.y + workArea.height;

  return {
    x: clamp(bounds.x, workArea.x, workRight - bounds.width),
    y: clamp(bounds.y, workArea.y, workBottom - bounds.height),
    width: bounds.width,
    height: bounds.height,
  };
}

export function mainBoundsNearOrb(orb: WindowBounds, main: WindowBounds, workArea: WindowBounds, gap = 12): WindowBounds {
  const workRight = workArea.x + workArea.width;
  const workBottom = workArea.y + workArea.height;
  const rightPosition = orb.x + orb.width + gap;
  const leftPosition = orb.x - main.width - gap;
  const x = rightPosition + main.width <= workRight ? rightPosition : leftPosition >= workArea.x ? leftPosition : rightPosition;

  return {
    x: clamp(x, workArea.x, workRight - main.width),
    y: clamp(orb.y, workArea.y, workBottom - main.height),
    width: main.width,
    height: main.height,
  };
}
