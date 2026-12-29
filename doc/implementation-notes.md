# Electric Field of Dreams — Implementation Notes

See the [model](model.md) for the force and field scales and the order of integration.

## Architecture

`ElectricFieldOfDreamsModel` owns the observable particle array, external field, lattice
width and a `TimeModel` whose play state gates integration. `ElectricFieldOfDreamsScreenView`
maps additions and removals to `ParticleNode` instances. Sign and mass selections live
in `ParticleControlPanel` and affect only future particles, so Reset All resets that panel
as well as the model.

## Key design decisions

- Preserve the order in `applyLaws`. Clear acceleration, reflect centres outside the box
  (north, east, west, south), add external then Coulomb accelerations, cap the updated
  velocity and use it to advance position. All branches reverse the
  normal velocity without changing the speed and move the centre 1.2 units inside. The visible particle radius plays no role.
  Walls are checked again after the move so that no particle is displayed outside the box.
- Only active particles integrate. Keep the full source array for the pair sum, including
  held particles. `coulombForce` uses source minus target, hence the leading minus sign.
  Its nonfinite multiplier guard also handles the target's own entry.
- A 35 ms wall-clock slice advances 0.15 model seconds. Accumulated time is capped
  at five slices. `stepOnce()` applies the laws directly without consuming a slice or
  advancing the timer.
- `ChargeFieldCalculator` sums the true field of every source; `getFieldArrowAt` then
  caps the length of the total. Never cap the sources: it changes arrow directions. `FieldGridNode` samples cell centres
  in the y-down transform, drawing a dot when both absolute view components are below
  4 pixels. Sampling cost scales with particle count times lattice width squared.
- `fieldLatticeWidth` accepts an integer from 1 to 30 (default 6). The preference is a
  starting value ("Starting Field Density"): it feeds the screen property in one direction, and
  Reset restores it even if the screen density slider had a different value.

## Accessibility

The field pad supports tapping as well as dragging and announces the strength and direction on release.
Each charge is named by number, sign and mass, and announces its position when a move ends.
The particle's `RichDragListener` clamps pointer and keyboard motion to the same box.
Remove it from the node before disposing it so keyboard bindings release the particle.

## Testing

`tests/electric-field-of-dreams/model/ElectricFieldOfDreamsModel.test.ts` covers setup,
reset, pause and acceleration of a unit charge. `tests/electric-field-of-dreams/view/ParticleNode.test.ts`
checks listener removal and repeated add/remove cycles. To check integration order,
step a stationary isolated charge once in a weak external field. It should already
have moved by (q/m) **E** Δt². Also check that a dragged charge still deflects its neighbour.
