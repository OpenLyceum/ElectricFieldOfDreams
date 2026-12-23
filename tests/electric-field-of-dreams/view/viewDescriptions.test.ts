/**
 * Spoken descriptions, arrow clipping and button contrast in the screen view.
 */

import { Bounds2, Vector2 } from "scenerystack/dot";
import { ModelViewTransform2 } from "scenerystack/phetcommon";
import type { Color } from "scenerystack/scenery";
import { describe, expect, it } from "vitest";
import ElectricFieldOfDreamsColors from "../../../src/ElectricFieldOfDreamsColors.js";
import { ElectricFieldOfDreamsModel } from "../../../src/electric-field-of-dreams/model/ElectricFieldOfDreamsModel.js";
import { FieldGridNode } from "../../../src/electric-field-of-dreams/view/FieldGridNode.js";
import {
  describeChargePosition,
  describeCharges,
  describeExternalField,
} from "../../../src/electric-field-of-dreams/view/fieldDescriptions.js";
import { ParticleNode } from "../../../src/electric-field-of-dreams/view/ParticleNode.js";

describe("spoken descriptions", () => {
  it("counts charges by sign, with singular forms", () => {
    const model = new ElectricFieldOfDreamsModel();
    expect(describeCharges(model.particles)).toBe("There are no charges in the field.");
    model.addParticle(-1, 1);
    expect(describeCharges(model.particles)).toBe("There is 1 negative charge in the field.");
    model.removeParticle();
    model.addParticle(1, 1);
    expect(describeCharges(model.particles)).toBe("There is 1 positive charge in the field.");
    model.addParticle(1, 1);
    model.addParticle(-1, 1);
    expect(describeCharges(model.particles)).toBe("There are 3 charges in the field. Positive: 2. Negative: 1.");
  });

  it("gives the external field's strength and direction, with up at 90 degrees", () => {
    expect(describeExternalField(Vector2.ZERO)).toBe("There is no external field.");
    expect(describeExternalField(new Vector2(0, -30))).toContain("strength 30 and points 90°");
    expect(describeExternalField(new Vector2(0, 30))).toContain("270°");
    expect(describeExternalField(new Vector2(30, 0.01))).toContain("points 0°");
  });

  it("names charges by number, sign and mass, and locates them in the box", () => {
    const model = new ElectricFieldOfDreamsModel();
    const transform = ModelViewTransform2.createIdentity();
    const nodes = [
      new ParticleNode(model.addParticle(1, 1), model, transform),
      new ParticleNode(model.addParticle(1, 5), model, transform),
    ];
    // PatternStringProperty wraps the number in bidirectional marks; drop them to compare.
    const names = nodes.map((node) => String(node.accessibleName).replace(/[\u202a-\u202e]/g, ""));
    expect(names).toEqual(["Positive charge 1, light mass", "Positive charge 2, heavy mass"]);

    const particle = nodes[0]!.particle;
    particle.setPositionXY(model.minX + 75, model.minY + 150);
    expect(describeChargePosition("Charge", particle, model)).toBe("Charge: 25% from the left, 50% from the top.");
    for (const node of nodes) {
      node.dispose();
    }
  });
});

describe("drawing", () => {
  it("clips the field arrows to the canvas bounds", () => {
    const bounds = new Bounds2(0, 0, 100, 100);
    const node = new FieldGridNode(new ElectricFieldOfDreamsModel(), ModelViewTransform2.createIdentity(), bounds);
    expect(node.clipArea?.bounds.equals(bounds)).toBe(true);
    node.dispose();
  });

  it("gives the Add and Remove symbols at least 3:1 contrast", () => {
    const luminance = (color: Color): number => {
      const [r, g, b] = [color.red, color.green, color.blue].map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      }) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const symbol = luminance(ElectricFieldOfDreamsColors.actionButtonSymbolProperty.value);
    for (const button of [
      ElectricFieldOfDreamsColors.positiveButtonColorProperty,
      ElectricFieldOfDreamsColors.negativeButtonColorProperty,
    ]) {
      expect((luminance(button.value) + 0.05) / (symbol + 0.05)).toBeGreaterThan(3);
    }
  });
});
