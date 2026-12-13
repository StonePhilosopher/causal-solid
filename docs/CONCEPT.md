# Concept

## Definition

A **causal solid** is a spatial object whose present geometry is the evaluated result of an explicit, queryable causal history.

The history is not commentary attached after the mesh is made. It participates in producing the geometry. A present surface may be evaluated from nested operations such as:

```text
lineCavity(
  precipitateCerussite(
    dissolveCore(
      growCalciteShell(earlyCalcite, fluid_1),
      fluid_2,
      aperture),
    fluid_3),
  hostRock)
```

The parentheses are causal strata. Each operation wraps, transforms, or constrains an earlier state rather than silently replacing it.

## Cartesian geology

Descartes made geometry writable as algebra. Causal Solid asks for the bridge in both directions and through time: equations produce geometry, and the resulting geometry retains the ancestry of their evaluation.

An evolving implicit surface may be written schematically as:

```text
F(x, y, z, t) = 0
```

Deposition moves the surface outward; dissolution moves it inward. Contact, perforation, enclosure, branching, and inheritance change both the body and its lineage.

## Lock, key, and click

Let a surface patch expose a derived lock signature `L(p,t)`, and let the local environment carry a key signature `K(p,t)`. Growth is permitted when their compatibility predicate opens:

```text
growth_rate(p,t) = physical_rate(p,t)
                 * compatibility(L(p,t), K(p,t))
```

The compatibility term can be continuous, probabilistic, or Boolean. Ordinary physical examples include saturation, acidity, temperature, and epitaxial fit. Deliberately informational experiments may use symmetry class, modular arithmetic, topology, or causal ancestry.

Agreement means rule-governed complementarity, not necessarily equality.

## The resulting object

The finished object is simultaneously:

1. a geometry;
2. a material state;
3. an event graph;
4. a record of successful environmental encounters.

Its form can be inspected as evidence: the world writes into the solid only where their codes agree.
