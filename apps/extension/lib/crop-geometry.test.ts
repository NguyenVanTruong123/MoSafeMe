import { describe, expect, it } from "vitest";
import {
  MIN_SIDE,
  boxFromPoints,
  moveBox,
  placeToolbar,
  resizeBox,
} from "../../web/app/_components/overlay/crop-geometry";

const screen = { width: 1000, height: 600 };
const bounds = { left: 0, top: 0, ...screen };
const toolbar = { width: 200, height: 50 };

describe("placeToolbar", () => {
  it("mặc định nằm phía trên, căn giữa theo khung", () => {
    const spot = placeToolbar({ left: 300, top: 200, width: 400, height: 200 }, toolbar, screen);
    expect(spot).toEqual({ placement: "above", left: 400, top: 140 });
  });

  it("phía trên hết chỗ thì xuống dưới", () => {
    const spot = placeToolbar({ left: 300, top: 20, width: 400, height: 200 }, toolbar, screen);
    expect(spot).toEqual({ placement: "below", left: 400, top: 230 });
  });

  it("cả trên và dưới hết chỗ thì vào trong khung, sát cạnh dưới", () => {
    const spot = placeToolbar({ left: 300, top: 10, width: 400, height: 580 }, toolbar, screen);
    expect(spot).toEqual({ placement: "inside", left: 400, top: 530 });
  });

  it("không tràn ra ngoài mép trái, phải", () => {
    expect(placeToolbar({ left: 0, top: 200, width: 40, height: 40 }, toolbar, screen).left).toBe(8);
    expect(placeToolbar({ left: 970, top: 200, width: 30, height: 40 }, toolbar, screen).left).toBe(792);
  });
});

describe("khung chụp", () => {
  it("kéo theo hướng nào cũng ra khung đúng", () => {
    expect(boxFromPoints({ x: 50, y: 60 }, { x: 10, y: 20 })).toEqual({ left: 10, top: 20, width: 40, height: 40 });
  });

  it("dời khung không ra ngoài ảnh", () => {
    const box = { left: 100, top: 100, width: 200, height: 100 };
    expect(moveBox(box, 5000, -5000, bounds)).toEqual({ left: 800, top: 0, width: 200, height: 100 });
  });

  it("tay nắm góc đổi cả hai chiều, tay nắm cạnh chỉ đổi một chiều", () => {
    const box = { left: 100, top: 100, width: 200, height: 100 };
    expect(resizeBox(box, "nw", { x: 50, y: 40 }, bounds)).toEqual({ left: 50, top: 40, width: 250, height: 160 });
    expect(resizeBox(box, "e", { x: 500, y: 999 }, bounds)).toEqual({ left: 100, top: 100, width: 400, height: 100 });
  });

  it("kéo quá cạnh đối diện thì giữ kích thước tối thiểu", () => {
    const box = { left: 100, top: 100, width: 200, height: 100 };
    expect(resizeBox(box, "w", { x: 900, y: 0 }, bounds)).toEqual({ left: 300 - MIN_SIDE, top: 100, width: MIN_SIDE, height: 100 });
  });
});
