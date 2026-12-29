# AGENTS.md — Electric Field of Dreams

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).

## Project

SceneryStack port of the PhET *Electric Field of Dreams* simulation. Place charged particles, observe Coulomb forces, and visualize the field with an adjustable uniform external field. The model fuses the original's `EFDSimulation` + `System` + its ordered list of "laws"/"propagators" into one `step` chain.

Physics for educators: `doc/model.md`. Architecture: `doc/implementation-notes.md`.

## Key files

| Area | Location |
|---|---|
| Screen | `src/electric-field-of-dreams/ElectricFieldOfDreamsScreen.ts` |
| Model | `model/ElectricFieldOfDreamsModel.ts` (laws + stepping), `Particle.ts`, `ChargeFieldCalculator.ts` (arrow-grid sampling), `src/ElectricFieldOfDreamsConstants.ts` (root of `src/`, not under `model/`) |
| View | `view/ElectricFieldOfDreamsScreenView.ts`, `ParticleNode.ts`, `FieldGridNode.ts` (arrow lattice), `ExternalFieldControlPanel.ts`, `ParticleControlPanel.ts`, `BoundsNode.ts`, `ElectricFieldOfDreamsScreenSummaryContent.ts` |
| Colors / strings | `ElectricFieldOfDreamsColors.ts`, `src/i18n/StringManager.ts` |
| Preferences / query params | `src/preferences/` (`fieldLatticeWidth` query param) |

## Model

`ElectricFieldOfDreamsModel implements TModel`. State lives in a small set of Properties + an observable particle array.

| Property | Type | Meaning |
|---|---|---|
| `particles` | `ObservableArray<Particle>` | every charge in the box; views add/remove nodes off this |
| `externalFieldProperty` | `Vector2Property` | uniform external field (set by the External Field arrow control) |
| `fieldLatticeWidthProperty` | `NumberProperty` | arrows per axis in the visualization lattice (density slider) |
| `isPlayingProperty` | `BooleanProperty` | play/pause |
| `Particle.{position,velocity,acceleration}Property` | `Vector2Property` | per-particle kinematics |
| `Particle.isDraggingProperty` | `BooleanProperty` | drag detaches the particle from integration |

The box is a `SYSTEM_WIDTH × SYSTEM_HEIGHT` (300×300) region at `(SYSTEM_MIN_X, SYSTEM_MIN_Y)`. **Model Y increases downward** (screen-style): "North" is `minY`.

### Stepping & numerics

- **Fixed timestep with a wall-clock accumulator.** `step(dt)` accumulates real time and runs whole slices of `FRAME_DURATION` (35 ms) each advancing `DT_PER_FRAME` (0.15) model-seconds; `MAX_CATCHUP_STEPS` (5) caps slices/frame so a stutter can't spiral. The Step button calls `stepOnce()` (one slice regardless of play state).
- **Six laws per slice, in the original order** (`applyLaws`): (1) reset acceleration, (2) bounce off the four walls (N→E→W→S), (3) uniform external field, (4) Coulomb inter-particle force, (5) velocity integration capped at `MAX_VELOCITY` (100), (6) position integration, followed by a second wall check so no particle is displayed past a wall (the next slice would make the same correction, so the motion is unchanged). Plain **explicit Euler**.
- `COULOMB_K` (100000) serves both the inter-particle forces and the arrow grid, so each arrow points along the force on a positive charge there.

## Accessibility

Follows the shared [OpenLyceum accessibility convention](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).
`ElectricFieldOfDreamsScreenView` registers `ElectricFieldOfDreamsScreenSummaryContent` (live
current-details: charge count and signs + external field + play state) via the `screenSummaryContent` super-option, and
orders the PDOM through a wrapper `Node`. `view/fieldDescriptions.ts` builds the charge, external-field
and position text shared by the summary and the context responses. A11y strings live under the top-level `a11y` key in each
locale JSON, via `StringManager.getElectricFieldOfDreamsA11yStrings()`.

## Compliance carve-outs

None.

## Testing

| Path | Purpose |
|---|---|
| `vitest.config.ts` | `happy-dom` environment, `setupFiles`, `execArgv: ["--expose-gc"]` |
| `tests/setup.ts` | Canvas / AudioContext mocks + `init({ name: "…" })` before SceneryStack imports |
| `tests/**/*.test.ts` | Model/physics unit tests — mirror `src/` under `tests/` |
| `tests/memory-leak.test.ts` | WeakRef + `forceGC` dispose regression (fleet pattern) |

Actual specs:

- `tests/electric-field-of-dreams/model/ElectricFieldOfDreamsModel.test.ts`
- `tests/memory-leak.test.ts` (model, TimeModel, FieldGridNode, and ParticleNode add/remove cycles against a live model; the focused-hotkey path of `ParticleNode` needs a browser)

Run `npm test`. CI runs the suite when a `test` script is present.

## Development notes

### Conventions & deliberate deviations

Three PhET behaviours were **dropped on purpose** (decided 2026-12-28) because they taught wrong physics; do not restore them:

- **Per-charge arrow cap.** The original capped each charge's contribution before summing, so an arrow between two like charges could vanish or point against the force. `ChargeFieldCalculator` now sums the true fields and `getFieldArrowAt` caps only the length of the total.
- **Separate arrow constant.** The original drew arrows with K = 120000 but moved charges with 100000, which skewed directions whenever the external field was on.
- **East-wall speed gain.** The original's east wall applied `vx = -|vx| - inset`, so an isolated charge sped up at every bounce. All four walls now keep the speed.

Other quirks are carried over **verbatim** from the PhET source — keep them unless porting fidelity changes:

- **Dragged particles** are excluded from integration (the original detached them) but still act as Coulomb sources on the others.
- `coulombForce` uses `direction = source − target` combined with a **negative** magnitude (`-COULOMB_K·q₁q₂ / r³`), so like charges repel / opposite attract; non-finite results are guarded to a zero vector.
- Object pools from the Backbone original are dropped — axon change notification via immutable vectors replaces them.
- Field arrows are recomputed from `getFieldAt(x, y)` (charges' field + external field) over a `fieldLatticeWidth²` grid; raising the density slider increases per-frame sampling cost.
