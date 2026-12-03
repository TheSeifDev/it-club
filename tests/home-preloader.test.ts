import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openingGeometry } from "../src/components/site/motion/preloader-geometry.ts";

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < .001, `${a} != ${b}`);

describe("laptop screen opening geometry", () => {
  it("matches the initial laptop display exactly", () => {
    const screen = { left: 360, top: 225, width: 720, height: 450 };
    const result = openingGeometry(screen, { width: 1440, height: 1000 });
    assert.deepEqual(result.media, { x: 360, y: 225, width: 720, height: 450 });
    assert.equal(result.clip, "inset(225px 360px 325px 360px round 7px)");
  });

  it("takes the bezel beyond all four edges on portrait phones", () => {
    const screen = { left: 48, top: 293, width: 294, height: 184 };
    const viewport = { width: 390, height: 844 };
    const result = openingGeometry(screen, viewport);
    assert.ok(result.device.scale * screen.width > viewport.width);
    assert.ok(result.device.scale * screen.height > viewport.height);
    close(screen.left + screen.width / 2 + result.device.x, viewport.width / 2);
    close(screen.top + screen.height / 2 + result.device.y, viewport.height / 2);
  });

  it("ends at the exact viewport media box with no handoff reframing", () => {
    const viewport = { width: 2560, height: 1080 };
    const result = openingGeometry({ left: -100, top: -60, width: 2760, height: 1200 }, viewport);
    assert.deepEqual(result.media, { x: 0, y: 0, width: viewport.width, height: viewport.height });
    assert.equal(result.clip, "inset(0px 0px 0px 0px round 7px)");
  });

  it("keeps fractional screen centres aligned", () => {
    const screen = { left: 48.15625, top: 293.1171875, width: 293.6875, height: 183.546875 };
    const result = openingGeometry(screen, { width: 390, height: 844 });
    close(result.media.x + result.media.width / 2, screen.left + screen.width / 2);
    close(result.media.y + result.media.height / 2, screen.top + screen.height / 2);
  });

  it("does not produce NaN or Infinity for a temporarily zero-size box", () => {
    const result = openingGeometry({ left: 0, top: 0, width: 0, height: 0 }, { width: 0, height: 0 });
    for (const value of [result.media.width, result.media.height, result.device.scale, result.media.x, result.media.y]) assert.ok(Number.isFinite(value));
  });
});
