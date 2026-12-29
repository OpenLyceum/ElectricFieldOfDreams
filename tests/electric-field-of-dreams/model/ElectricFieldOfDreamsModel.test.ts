import { Vector2 } from "scenerystack/dot";
import { afterEach, describe, expect, it } from "vitest";
import Constants from "../../../src/ElectricFieldOfDreamsConstants.js";
import { ElectricFieldOfDreamsModel } from "../../../src/electric-field-of-dreams/model/ElectricFieldOfDreamsModel.js";
import type { Particle } from "../../../src/electric-field-of-dreams/model/Particle.js";
import { ElectricFieldOfDreamsPreferencesModel } from "../../../src/preferences/ElectricFieldOfDreamsPreferencesModel.js";

describe("ElectricFieldOfDreamsModel", () => {
  let model: ElectricFieldOfDreamsModel;

  afterEach(() => {
    model.reset();
  });

  it("constructs with or without preferences", () => {
    model = new ElectricFieldOfDreamsModel();
    expect(model.particles.length).toBe(0);

    const preferences = new ElectricFieldOfDreamsPreferencesModel();
    model = new ElectricFieldOfDreamsModel(preferences);
    expect(model.fieldLatticeWidthProperty.value).toBe(preferences.fieldLatticeWidthProperty.value);
  });

  it("reset clears particles", () => {
    model = new ElectricFieldOfDreamsModel();
    model.addParticle(1, 1);
    model.addParticle(-1, 1);
    expect(model.particles.length).toBe(2);

    model.reset();
    expect(model.particles.length).toBe(0);
  });

  it("does not move particles while paused", () => {
    model = new ElectricFieldOfDreamsModel();
    model.pause();
    model.externalFieldProperty.value = new Vector2(10, 0);

    const particle = model.addParticle(1, 1);
    particle.setPositionXY(model.center.x, model.center.y);
    particle.setVelocityXY(0, 0);

    model.step(1);

    expect(particle.position.x).toBeCloseTo(model.center.x, 6);
    expect(particle.position.y).toBeCloseTo(model.center.y, 6);
    expect(particle.velocity.x).toBeCloseTo(0, 6);
    expect(particle.velocity.y).toBeCloseTo(0, 6);
  });

  it("applies external field acceleration qE/m to a unit charge", () => {
    model = new ElectricFieldOfDreamsModel();
    const fieldStrength = 7;
    model.externalFieldProperty.value = new Vector2(fieldStrength, 0);

    const particle = model.addParticle(1, 1);
    particle.setPositionXY(model.center.x, model.center.y);
    particle.setVelocityXY(0, 0);

    model.stepOnce();

    expect(particle.acceleration.x).toBeCloseTo(fieldStrength, 4);
    expect(particle.acceleration.y).toBeCloseTo(0, 4);
    expect(particle.velocity.x).toBeCloseTo(fieldStrength * Constants.DT_PER_FRAME, 3);
  });

  function addAt(x: number, y: number, charge = 1, mass = 1): Particle {
    const particle = model.addParticle(charge, mass);
    particle.setPositionXY(x, y);
    return particle;
  }

  it("applies equal and opposite k q1 q2 / r^2 forces, repelling like charges", () => {
    model = new ElectricFieldOfDreamsModel();
    const left = addAt(150, 200);
    const right = addAt(250, 200);
    model.stepOnce();
    expect(right.acceleration.x).toBeCloseTo(Constants.COULOMB_K / 100 ** 2, 6);
    expect(right.acceleration.y).toBeCloseTo(0, 6);
    expect(left.acceleration.x).toBeCloseTo(-right.acceleration.x, 6);
  });

  it("attracts opposite charges and accelerates a heavy one less", () => {
    model = new ElectricFieldOfDreamsModel();
    const light = addAt(150, 200);
    const heavy = addAt(250, 200, -1, Constants.HEAVY_MASS);
    model.stepOnce();
    expect(light.acceleration.x).toBeGreaterThan(0);
    expect(heavy.acceleration.x).toBeCloseTo(-light.acceleration.x / Constants.HEAVY_MASS, 6);
  });

  it("gives coincident charges no force", () => {
    model = new ElectricFieldOfDreamsModel();
    const a = addAt(200, 200);
    const b = addAt(200, 200);
    model.stepOnce();
    expect(a.position.equals(new Vector2(200, 200))).toBe(true);
    expect(b.position.equals(new Vector2(200, 200))).toBe(true);
  });

  it("caps the speed", () => {
    model = new ElectricFieldOfDreamsModel();
    model.externalFieldProperty.value = new Vector2(5000, 0);
    const particle = addAt(200, 200);
    model.stepOnce();
    expect(particle.velocity.magnitude).toBeCloseTo(Constants.MAX_VELOCITY, 6);
  });

  it.each([
    ["top", new Vector2(200, 51), new Vector2(0, -100)],
    ["right", new Vector2(349, 200), new Vector2(100, 0)],
    ["bottom", new Vector2(200, 349), new Vector2(0, 100)],
    ["left", new Vector2(51, 200), new Vector2(-100, 0)],
  ])("turns a fast charge back at the %s wall without displaying it outside", (_wall, position, velocity) => {
    model = new ElectricFieldOfDreamsModel();
    const particle = addAt(position.x, position.y);
    particle.setVelocity(velocity);
    model.stepOnce();
    expect(model.bounds.containsPoint(particle.position)).toBe(true);
    expect(particle.velocity.dot(velocity)).toBeLessThan(0);
  });

  it.each([
    ["top", new Vector2(200, 51), new Vector2(3, -40)],
    ["right", new Vector2(349, 200), new Vector2(40, 3)],
    ["bottom", new Vector2(200, 349), new Vector2(3, 40)],
    ["left", new Vector2(51, 200), new Vector2(-40, 3)],
  ])("keeps the speed of an isolated charge that bounces off the %s wall", (_wall, position, velocity) => {
    model = new ElectricFieldOfDreamsModel();
    const particle = addAt(position.x, position.y);
    particle.setVelocity(velocity);
    model.stepOnce();
    expect(particle.velocity.dot(velocity)).toBeLessThan(0);
    expect(particle.velocity.magnitude).toBeCloseTo(velocity.magnitude, 10);
  });

  it("draws each arrow along the force on a positive charge there, with a capped length", () => {
    model = new ElectricFieldOfDreamsModel();
    addAt(180, 200);
    addAt(260, 200);
    for (const external of [new Vector2(0, 0), new Vector2(-30, 20)]) {
      model.externalFieldProperty.value = external;
      const arrow = model.getFieldArrowAt(200, 210);
      expect(arrow.magnitude).toBeCloseTo(Constants.MAX_ARROW_LENGTH + external.magnitude, 6);
      const probe = addAt(200, 210);
      probe.isDraggingProperty.value = false;
      model.stepOnce();
      expect(Math.abs(arrow.angle - probe.acceleration.angle)).toBeLessThan(1e-9);
      model.removeParticle();
      for (const [i, x] of [180, 260].entries()) {
        const charge = model.particles.get(i);
        charge.setPositionXY(x, 200);
        charge.setVelocity(new Vector2(0, 0));
      }
    }
  });

  it("leaves arrows far from the charges at the field's own length", () => {
    model = new ElectricFieldOfDreamsModel();
    addAt(100, 200);
    expect(model.getFieldArrowAt(300, 200).x).toBeCloseTo(Constants.COULOMB_K / 200 ** 2, 6);
  });

  it("keeps every displayed position inside the box over a long run", () => {
    model = new ElectricFieldOfDreamsModel();
    model.externalFieldProperty.value = new Vector2(30, 20);
    const particles = [addAt(120, 120), addAt(280, 120, -1), addAt(200, 260), addAt(210, 300, -1, 5)];
    for (let i = 0; i < 1000; i++) {
      model.stepOnce();
      expect(particles.every((particle) => model.bounds.containsPoint(particle.position))).toBe(true);
    }
  });

  it("holds a dragged charge still while it pushes the others", () => {
    model = new ElectricFieldOfDreamsModel();
    const held = addAt(150, 200);
    const free = addAt(250, 200);
    held.isDraggingProperty.value = true;
    model.stepOnce();
    expect(held.position.equals(new Vector2(150, 200))).toBe(true);
    expect(free.position.x).toBeGreaterThan(250);
  });

  it("runs one slice per frame duration, at most five per step", () => {
    model = new ElectricFieldOfDreamsModel();
    const particle = addAt(100, 200);
    particle.setVelocityXY(10, 0);
    const slice = 10 * Constants.DT_PER_FRAME;

    model.step(Constants.FRAME_DURATION * 0.6);
    expect(particle.position.x).toBeCloseTo(100, 6);
    model.step(Constants.FRAME_DURATION * 0.6);
    expect(particle.position.x).toBeCloseTo(100 + slice, 6);

    model.reset();
    const other = addAt(100, 200);
    other.setVelocityXY(10, 0);
    model.step(10);
    const slices = (other.position.x - 100) / slice;
    // Repeated subtraction can leave the last slice a rounding error short.
    expect(slices).toBeGreaterThan(Constants.MAX_CATCHUP_STEPS - 1.01);
    expect(slices).toBeLessThan(Constants.MAX_CATCHUP_STEPS + 0.01);
  });

  it("numbers charges in the order they were added", () => {
    model = new ElectricFieldOfDreamsModel();
    model.addParticle(1, 1);
    model.addParticle(-1, 1);
    model.removeParticle();
    expect(model.addParticle(1, 1).number).toBe(2);
  });

  it("uses the preference as the starting density, which reset restores with everything else", () => {
    const preferences = new ElectricFieldOfDreamsPreferencesModel();
    model = new ElectricFieldOfDreamsModel(preferences);
    preferences.fieldLatticeWidthProperty.value = 12;
    expect(model.fieldLatticeWidthProperty.value).toBe(12);

    model.fieldLatticeWidthProperty.value = 20;
    expect(preferences.fieldLatticeWidthProperty.value).toBe(12);
    model.externalFieldProperty.value = new Vector2(3, 4);
    model.pause();

    model.reset();
    expect(model.fieldLatticeWidthProperty.value).toBe(12);
    expect(model.externalFieldProperty.value.equals(Vector2.ZERO)).toBe(true);
    expect(model.timer.isPlayingProperty.value).toBe(true);
  });
});
