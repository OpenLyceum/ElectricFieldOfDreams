# Electric Field of Dreams — Model

See the [implementation notes](implementation-notes.md) for timing, sampling and drag behaviour.

## Overview

The box starts empty and running, with no external field. Choose a sign and mass, then add
a particle at rest at a random position. Remove takes the most recently added particle.
Students can drag a charge, set a uniform external field with the arrow pad, pause and
step through the motion, and vary the density of the field arrows independently of the forces.

## Quantities and units

All quantities use scaled simulation units. The square runs from 50 to 350 along both
axes, with positive y downward.

| Quantity | Setting |
|---|---|
| Charge q | +1 initially, or −1 |
| Mass m | Light (1) initially, or heavy (5) |
| Lattice size | 1–30 samples per axis, initially 6 unless configured |
| Speed limit | 100 distance units per model second |
| Time step Δt | 0.15 model seconds |

## Forces and motion

For displacement **r** from source j to target i, the pair force on i is
**F**ᵢⱼ = 100000 qᵢqⱼ **r** / |**r**|³. Like charges repel and unlike charges attract.
The model skips self-force and gives exactly coincident particles zero pair force.
It sums all pair forces and qᵢ **E**ₑₓₜ, then divides by mᵢ.

Each step first corrects particles beyond the walls and computes acceleration. The
velocity update precedes the position update (semi-implicit Euler).

```text
v′ = v + a Δt      (rescale to speed 100 if faster)
x′ = x + v′ Δt
```

Dragging prescribes the particle's position while retaining its velocity for release.
It still acts as a source for the moving particles.

## Reading the arrows

For each lattice centre, the contribution from a charge is 100000 q **r** / |**r**|³,
where **r** now points to the sample. A charge exactly on the sample contributes zero there. The
external field is added to the sum, so an arrow has the direction of the force on a
positive test charge. Only its length is limited, to 25 plus the external field's
magnitude: close to a charge, compare arrow directions, not lengths. Small arrows
appear as dots. Arrows are clipped at the wall.

## Simplifications and assumptions

The motion is planar. There are no collisions between the drawn disks, magnetic forces,
radiation or drag. Wall crossings are corrected at the end of each step. The normal velocity
turns inward with unchanged magnitude at all four walls. The speed cap does not
conserve energy.

## References

- PhET Interactive Simulations, [Electric Field of Dreams](https://phet.colorado.edu/en/simulations/electric-field-of-dreams), for the sequence of motion rules. Unlike the original, this version does not cap each
  charge's field separately, uses one Coulomb constant for forces and arrows, and adds no
  speed at the right wall.
