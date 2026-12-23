/**
 * fieldDescriptions.ts
 *
 * Builds the spoken descriptions of the charges and the external field. The screen
 * summary and the context responses share these, so both always say the same thing.
 * Each function reads the current locale's strings; reactive callers must also depend
 * on the string Properties listed in DESCRIPTION_STRING_PROPERTIES.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { roundSymmetric, type Vector2 } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../../i18n/StringManager.js";
import type { ElectricFieldOfDreamsModel } from "../model/ElectricFieldOfDreamsModel.js";
import type { Particle } from "../model/Particle.js";

const descriptions = StringManager.getInstance().getElectricFieldOfDreamsA11yStrings().descriptions;

/** Strings behind describeCharges and describeExternalField. */
export const DESCRIPTION_STRING_PROPERTIES: readonly TReadOnlyProperty<string>[] = [
  descriptions.noChargesStringProperty,
  descriptions.onePositiveChargeStringProperty,
  descriptions.oneNegativeChargeStringProperty,
  descriptions.manyChargesStringProperty,
  descriptions.noExternalFieldStringProperty,
  descriptions.externalFieldStringProperty,
];

/** How many charges there are, and of which sign. */
export function describeCharges(particles: readonly Particle[]): string {
  const count = particles.length;
  const positive = particles.filter((particle) => particle.charge >= 0).length;
  if (count === 0) {
    return descriptions.noChargesStringProperty.value;
  }
  if (count === 1) {
    return positive === 1
      ? descriptions.onePositiveChargeStringProperty.value
      : descriptions.oneNegativeChargeStringProperty.value;
  }
  return StringUtils.fillIn(descriptions.manyChargesStringProperty.value, {
    count,
    positive,
    negative: count - positive,
  });
}

/** Strength and direction of the external field (model y is down, so it is flipped for the angle). */
export function describeExternalField(field: Vector2): string {
  const strength = roundSymmetric(field.magnitude);
  if (strength === 0) {
    return descriptions.noExternalFieldStringProperty.value;
  }
  const degrees = roundSymmetric((Math.atan2(-field.y, field.x) * 180) / Math.PI);
  return StringUtils.fillIn(descriptions.externalFieldStringProperty.value, {
    strength,
    angle: (degrees + 360) % 360,
  });
}

/** Where a charge is, as percentages of the box measured from its top-left corner. */
export function describeChargePosition(name: string, particle: Particle, model: ElectricFieldOfDreamsModel): string {
  return StringUtils.fillIn(descriptions.chargePositionStringProperty.value, {
    charge: name,
    x: roundSymmetric((100 * (particle.position.x - model.minX)) / model.width),
    y: roundSymmetric((100 * (particle.position.y - model.minY)) / model.height),
  });
}
