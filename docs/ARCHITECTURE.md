# Architecture sketch

The first architecture separates four kinds of state so that every point does not carry the entire world.

## 1. Cartesian fields

Dense or chunked arrays hold environmental values such as temperature, pressure, pH, species activities, flow, or experimental information channels. Local neighborhoods are implicit in grid coordinates rather than stored as per-cell lists.

## 2. Sparse material/interface state

Detailed state exists only where matter or an active interface requires it. A cell or surface element may hold compact identifiers for phase, orientation, composition, birth event, and object membership.

Uniform interiors and empty space should be chunked, run-length encoded, or represented by an adaptive tree rather than expanded point by point.

## 3. Object/contact graph

Persistent geological relationships live at the object level:

- nucleated-on;
- impinged-with;
- enclosed;
- replaced;
- inherited-surface-from;
- fractured-from.

Ephemeral proximity is calculated spatially. Only relationships that carry meaning through time become graph edges.

## 4. Shared event DAG

Many cells may point to one immutable event record. A million sites produced by one growth pulse do not duplicate its chemistry or ancestry.

An event minimally records:

- operation and rule version;
- time or interval;
- inputs and parent events;
- environmental field reference;
- affected region or selection rule;
- output object or phase identifiers;
- uncertainty and evidence class.

The history is a directed acyclic graph rather than an expanded expression copied into every point.

## Intrinsic addresses

Informational predicates should normally use coordinates intrinsic to the parent surface, lattice, object, or event graph. A specimen translated one voxel in world space should not change its mineralogy unless an external world field intentionally makes position causal.

## Query contract

Every durable geometric feature should eventually answer:

```text
why(feature_id) -> event lineage + governing predicates + source state
```

The answer must distinguish stored evidence from derived interpretation and unavailable history.
