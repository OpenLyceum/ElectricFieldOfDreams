/**
 * ElectricFieldOfDreamsScreenView.ts
 *
 * Lays out the play area (field-arrow grid, bounding box, draggable particles), the
 * right-hand control column (particle, external-field, and field-density panels), the
 * bottom play/step controls, and the Reset All button. Builds the model-view transform
 * that maps the model's box to the play area. Ported from `views/scene.js` + `sim.js`.
 */

import { DerivedProperty } from "scenerystack/axon";
import { Dimension2, roundSymmetric, Vector2 } from "scenerystack/dot";
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import { ModelViewTransform2, StringUtils } from "scenerystack/phetcommon";
import { HBox, Node, RichText } from "scenerystack/scenery";
import { NumberControl, PhetFont, PlayPauseButton, ResetAllButton, StepForwardButton } from "scenerystack/scenery-phet";
import { ScreenView, type ScreenViewOptions } from "scenerystack/sim";
import type { Panel } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import { Utterance } from "scenerystack/utterance-queue";
import { FLAT_RESET_ALL_BUTTON_OPTIONS } from "../../common/ElectricFieldOfDreamsButtonOptions.js";
import { ElectricFieldOfDreamsPanel } from "../../common/ElectricFieldOfDreamsPanel.js";
import ElectricFieldOfDreamsColors from "../../ElectricFieldOfDreamsColors.js";
import Constants from "../../ElectricFieldOfDreamsConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ElectricFieldOfDreamsModel } from "../model/ElectricFieldOfDreamsModel.js";
import type { Particle } from "../model/Particle.js";
import { BoundsNode } from "./BoundsNode.js";
import { ElectricFieldOfDreamsScreenSummaryContent } from "./ElectricFieldOfDreamsScreenSummaryContent.js";
import { ExternalFieldControlPanel } from "./ExternalFieldControlPanel.js";
import { FieldGridNode } from "./FieldGridNode.js";
import { describeCharges } from "./fieldDescriptions.js";
import { ParticleControlPanel } from "./ParticleControlPanel.js";
import { ParticleNode } from "./ParticleNode.js";

type ElectricFieldOfDreamsScreenViewOptions = ScreenViewOptions & { tandem: Tandem };

// Pixel margin around the play area and between adjacent UI elements.
const MARGIN = 14;

// Pixel height reserved at the bottom for the play/step controls.
const BOTTOM_CONTROLS_HEIGHT = 70;

// The note about capped arrows, to the right of the play/step controls.
const ARROWS_NOTE_FONT_SIZE = 13;
const ARROWS_NOTE_WIDTH = 300;

export class ElectricFieldOfDreamsScreenView extends ScreenView {
  private readonly fieldGridNode: FieldGridNode;

  public constructor(model: ElectricFieldOfDreamsModel, providedOptions: ElectricFieldOfDreamsScreenViewOptions) {
    const options = optionize<ElectricFieldOfDreamsScreenViewOptions, EmptySelfOptions, ScreenViewOptions>()(
      {
        screenSummaryContent: new ElectricFieldOfDreamsScreenSummaryContent(model),
      },
      providedOptions,
    );
    super(options);

    const layoutBounds = this.layoutBounds;

    // ── Right-hand control column ────────────────────────────────────────────
    // These two panels are independent of the model-view transform, so they can be
    // measured before it exists. The external-field panel needs the transform (created
    // below), but its width is a fixed constant (the drag pad), so we fold that constant
    // into the column width here to reserve the right space.
    const particleControlPanel = new ParticleControlPanel(model);
    const fieldDensityPanel = ElectricFieldOfDreamsScreenView.createFieldDensityPanel(model);
    const columnWidth = Math.max(
      particleControlPanel.width,
      fieldDensityPanel.width,
      ExternalFieldControlPanel.ESTIMATED_WIDTH,
    );

    // ── Play area geometry ───────────────────────────────────────────────────
    const usableWidth = layoutBounds.width - columnWidth - 3 * MARGIN;
    const usableHeight = layoutBounds.height - BOTTOM_CONTROLS_HEIGHT - 2 * MARGIN;
    const playAreaCenterX = MARGIN + usableWidth / 2;
    const playAreaCenterY = MARGIN + usableHeight / 2;

    // Fit the box (dilated by one particle radius so the wall is fully visible).
    const boxExtent = Constants.SYSTEM_WIDTH + 2 * Constants.PARTICLE_RADIUS;
    const scale = Math.min(usableWidth, usableHeight) / boxExtent;

    // Non-inverted Y (model +y is down on screen), matching the original PIXI sim so the
    // wall-bounce and field math behave identically.
    const modelViewTransform = ModelViewTransform2.createSinglePointScaleMapping(
      model.center,
      new Vector2(playAreaCenterX, playAreaCenterY),
      scale,
    );

    const externalFieldControlPanel = new ExternalFieldControlPanel(model, modelViewTransform);

    // ── Play-area nodes ──────────────────────────────────────────────────────
    // The grid is clipped at the wall, so long arrows never run over the controls.
    const fieldCanvasBounds = modelViewTransform.modelToViewBounds(model.bounds.dilated(Constants.PARTICLE_RADIUS));
    const fieldGridNode = new FieldGridNode(model, modelViewTransform, fieldCanvasBounds);
    this.fieldGridNode = fieldGridNode;

    const boundsNode = new BoundsNode(model, modelViewTransform);

    const particleLayer = new Node();
    const particleNodes = new Map<Particle, ParticleNode>();
    const addParticleNode = (particle: Particle): void => {
      const node = new ParticleNode(particle, model, modelViewTransform);
      particleNodes.set(particle, node);
      particleLayer.addChild(node);
    };
    const removeParticleNode = (particle: Particle): void => {
      const node = particleNodes.get(particle);
      if (node) {
        particleLayer.removeChild(node);
        node.dispose();
        particleNodes.delete(particle);
      }
    };
    model.particles.forEach(addParticleNode);
    model.particles.elementAddedEmitter.addListener(addParticleNode);
    model.particles.elementRemovedEmitter.addListener(removeParticleNode);

    // ── Bottom play/step controls ────────────────────────────────────────────
    const a11y = StringManager.getInstance().getElectricFieldOfDreamsA11yStrings();
    const chargeCountUtterance = new Utterance();
    model.particles.lengthProperty.lazyLink(() => {
      chargeCountUtterance.alert = describeCharges(model.particles);
      this.addAccessibleContextResponse(chargeCountUtterance);
    });
    const playPauseButton = new PlayPauseButton(model.timer.isPlayingProperty, {
      radius: 22,
      startPlayingAccessibleName: a11y.controls.playPauseStartStringProperty,
      endPlayingAccessibleName: a11y.controls.playPauseEndStringProperty,
    });
    const stepForwardButton = new StepForwardButton({
      radius: 18,
      enabledProperty: DerivedProperty.not(model.timer.isPlayingProperty),
      listener: () => model.stepOnce(),
      accessibleName: a11y.controls.stepForwardStringProperty,
    });
    const playbackControls = new HBox({
      spacing: 16,
      align: "center",
      children: [playPauseButton, stepForwardButton],
    });

    const resetAllButton = new ResetAllButton({
      ...FLAT_RESET_ALL_BUTTON_OPTIONS,
      listener: () => {
        this.interruptSubtreeInput();
        model.reset();
        particleControlPanel.reset();
      },
      right: layoutBounds.maxX - MARGIN,
      bottom: layoutBounds.maxY - MARGIN,
      tandem: providedOptions.tandem.createTandem("resetAllButton"),
      accessibleName: a11y.controls.resetAllStringProperty,
    });

    // ── Positioning ──────────────────────────────────────────────────────────
    particleControlPanel.right = layoutBounds.maxX - MARGIN;
    particleControlPanel.top = MARGIN;
    externalFieldControlPanel.right = layoutBounds.maxX - MARGIN;
    externalFieldControlPanel.top = particleControlPanel.bottom + MARGIN;
    fieldDensityPanel.right = layoutBounds.maxX - MARGIN;
    fieldDensityPanel.top = externalFieldControlPanel.bottom + MARGIN;

    playbackControls.centerX = playAreaCenterX;
    playbackControls.bottom = layoutBounds.maxY - MARGIN;

    // Tells students why an arrow close to a charge can disagree with the charges' motion.
    const arrowsNoteStringProperty = StringManager.getInstance().getFieldDensityStrings().arrowsNoteStringProperty;
    const arrowsNote = new RichText(arrowsNoteStringProperty, {
      font: new PhetFont(ARROWS_NOTE_FONT_SIZE),
      fill: ElectricFieldOfDreamsColors.foregroundColorProperty,
      lineWrap: ARROWS_NOTE_WIDTH,
      maxHeight: BOTTOM_CONTROLS_HEIGHT,
      accessibleParagraph: arrowsNoteStringProperty,
    });
    arrowsNote.localBoundsProperty.link(() => {
      arrowsNote.left = playbackControls.right + 2 * MARGIN;
      arrowsNote.centerY = playbackControls.centerY;
    });

    this.children = [
      fieldGridNode,
      particleLayer,
      boundsNode,
      particleControlPanel,
      externalFieldControlPanel,
      fieldDensityPanel,
      playbackControls,
      arrowsNote,
      resetAllButton,
    ];

    // ── Accessibility: keyboard / reading traversal order ───────────────────────
    // Deterministic Tab/reading order: the draggable charges first, then the
    // control panels, playback controls, and Reset All last. ScreenView throws if
    // you set pdomOrder on itself, so use a wrapper Node.
    this.addChild(
      new Node({
        pdomOrder: [
          particleLayer,
          arrowsNote,
          particleControlPanel,
          externalFieldControlPanel,
          fieldDensityPanel,
          playbackControls,
          resetAllButton,
        ],
      }),
    );
  }

  private static createFieldDensityPanel(model: ElectricFieldOfDreamsModel): Panel {
    const strings = StringManager.getInstance().getFieldDensityStrings();
    const a11y = StringManager.getInstance().getElectricFieldOfDreamsA11yStrings();
    const font = new PhetFont(13);
    const control = new NumberControl(
      strings.titleStringProperty,
      model.fieldLatticeWidthProperty,
      Constants.DISCRETENESS_RANGE,
      {
        titleNodeOptions: { font, fill: ElectricFieldOfDreamsColors.foregroundColorProperty },
        numberDisplayOptions: { textOptions: { font }, decimalPlaces: 0 },
        sliderOptions: {
          trackSize: new Dimension2(120, 3),
          constrainValue: (value: number) => roundSymmetric(value),
          pdomCreateContextResponseAlert: () =>
            StringUtils.fillIn(a11y.responses.fieldDensityChangedStringProperty.value, {
              density: model.fieldLatticeWidthProperty.value,
            }),
        },
        delta: 1,
        accessibleName: a11y.controls.fieldDensityStringProperty,
        accessibleHelpText: a11y.controls.fieldDensityHelpStringProperty,
      },
    );
    return new ElectricFieldOfDreamsPanel(control);
  }

  public override step(_dt: number): void {
    // Repaint the field grid each frame so it tracks the moving charges.
    this.fieldGridNode.update();
  }
}
