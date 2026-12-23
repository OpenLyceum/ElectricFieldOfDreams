/**
 * ElectricFieldOfDreamsScreenSummaryContent.ts
 *
 * Accessible screen summary (SceneryStack Interactive Description). Describes the
 * play area and controls, gives an interaction hint, and exposes a LIVE
 * "current details" paragraph derived from the model (the number and signs of the
 * charges, the external field, and the play/pause state).
 *
 * Follows the OpenLyceum accessibility convention; see the canonical
 * SceneryStackTemplate/SimScreenSummaryContent.ts.
 */
import { DerivedProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import type { ElectricFieldOfDreamsModel } from "../model/ElectricFieldOfDreamsModel.js";
import { DESCRIPTION_STRING_PROPERTIES, describeCharges, describeExternalField } from "./fieldDescriptions.js";

export class ElectricFieldOfDreamsScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: ElectricFieldOfDreamsModel) {
    const a11y = StringManager.getInstance().getElectricFieldOfDreamsA11yStrings();

    // particles.lengthProperty changes on every add and remove, so it also covers the signs.
    const currentDetailsProperty = DerivedProperty.deriveAny(
      [
        a11y.currentDetailsStringProperty,
        a11y.playingLabelStringProperty,
        a11y.pausedLabelStringProperty,
        ...DESCRIPTION_STRING_PROPERTIES,
        model.particles.lengthProperty,
        model.externalFieldProperty,
        model.timer.isPlayingProperty,
      ],
      () =>
        StringUtils.fillIn(a11y.currentDetailsStringProperty.value, {
          charges: describeCharges(model.particles),
          externalField: describeExternalField(model.externalFieldProperty.value),
          state: model.timer.isPlayingProperty.value
            ? a11y.playingLabelStringProperty.value
            : a11y.pausedLabelStringProperty.value,
        }),
    );

    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
