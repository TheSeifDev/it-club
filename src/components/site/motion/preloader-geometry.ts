export type ScreenBox = { left: number; top: number; width: number; height: number };

/** Project the visible laptop display into the viewport; the film stays undistorted. */
export function openingGeometry(screen: ScreenBox, viewport: { width: number; height: number }) {
  const width = Math.max(1, viewport.width);
  const height = Math.max(1, viewport.height);
  const screenWidth = Math.max(1, screen.width);
  const screenHeight = Math.max(1, screen.height);
  const centerX = screen.left + screenWidth / 2;
  const centerY = screen.top + screenHeight / 2;
  const left = Math.max(0, Math.min(width - 1, screen.left));
  const top = Math.max(0, Math.min(height - 1, screen.top));
  const right = Math.max(left + 1, Math.min(width, screen.left + screenWidth));
  const bottom = Math.max(top + 1, Math.min(height, screen.top + screenHeight));
  return {
    clip: `inset(${top}px ${width - right}px ${height - bottom}px ${left}px round 7px)`,
    // A sized object-cover wrapper, rather than a scaled portrait viewport:
    // the whole movie fits the initial laptop and gently crops as edges leave.
    media: { x: left, y: top, width: right - left, height: bottom - top },
    // The bezel must leave all four edges; 1.06 avoids a subpixel rim.
    device: {
      scale: Math.max(width / screenWidth, height / screenHeight) * 1.06,
      x: width / 2 - centerX,
      y: height / 2 - centerY,
    },
  };
}
