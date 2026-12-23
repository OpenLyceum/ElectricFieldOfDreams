import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { ChargeFieldCalculator } from "../../../src/electric-field-of-dreams/model/ChargeFieldCalculator.js";
import { Particle } from "../../../src/electric-field-of-dreams/model/Particle.js";

const K = 120000;
const MAX = 25;

function calculator(...charges: [charge: number, x: number, y: number][]): ChargeFieldCalculator {
  return new ChargeFieldCalculator(
    charges.map(([charge, x, y], i) => new Particle(charge, 1, new Vector2(x, y), i + 1)),
    K,
    MAX,
  );
}

describe("ChargeFieldCalculator", () => {
  it("falls off as 1/r^2 away from a positive charge and toward a negative one", () => {
    expect(calculator([1, 0, 0]).getFieldAt(200, 0).x).toBeCloseTo(K / 200 ** 2, 6);
    expect(calculator([-1, 0, 0]).getFieldAt(200, 0).x).toBeCloseTo(-K / 200 ** 2, 6);
  });

  it("caps the contribution of a nearby charge and gives none exactly on it", () => {
    expect(calculator([1, 0, 0]).getFieldAt(0, 10).magnitude).toBeCloseTo(MAX, 6);
    expect(calculator([1, 0, 0]).getFieldAt(0, 0).magnitude).toBe(0);
  });

  // The original's per-charge cap, which the on-screen note about arrows near charges describes.
  it("caps each charge before summing, so two unequal nearby fields can cancel", () => {
    expect(calculator([1, 180, 200], [1, 260, 200]).getFieldAt(200, 200).magnitude).toBeCloseTo(0, 6);
  });
});
