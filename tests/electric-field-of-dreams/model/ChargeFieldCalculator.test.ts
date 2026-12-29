import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { ChargeFieldCalculator } from "../../../src/electric-field-of-dreams/model/ChargeFieldCalculator.js";
import { Particle } from "../../../src/electric-field-of-dreams/model/Particle.js";

const K = 100000;

function calculator(...charges: [charge: number, x: number, y: number][]): ChargeFieldCalculator {
  return new ChargeFieldCalculator(
    charges.map(([charge, x, y], i) => new Particle(charge, 1, new Vector2(x, y), i + 1)),
    K,
  );
}

describe("ChargeFieldCalculator", () => {
  it("falls off as 1/r^2 away from a positive charge and toward a negative one", () => {
    expect(calculator([1, 0, 0]).getFieldAt(200, 0).x).toBeCloseTo(K / 200 ** 2, 6);
    expect(calculator([-1, 0, 0]).getFieldAt(200, 0).x).toBeCloseTo(-K / 200 ** 2, 6);
  });

  it("gives none exactly on a charge", () => {
    expect(calculator([1, 0, 0]).getFieldAt(0, 0).magnitude).toBe(0);
  });

  it("adds the true contributions, so the nearer of two equal charges wins", () => {
    const field = calculator([1, 180, 200], [1, 260, 200]).getFieldAt(200, 200);
    expect(field.x).toBeCloseTo(K / 20 ** 2 - K / 60 ** 2, 6);
    expect(field.y).toBeCloseTo(0, 6);
  });
});
