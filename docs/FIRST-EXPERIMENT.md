# First experiment: the keyed plane

## Question

Can a minimal causal solid grow a visible pattern from an intrinsic mathematical compatibility rule while retaining a complete, compact lineage?

## Initial state

- one planar substrate with intrinsic integer coordinates `(u,v)`;
- one time-varying broth key;
- one candidate deposited phase;
- no fluid dynamics and no claim of mineralogical realism.

## Gate

Use a deliberately legible rule, for example:

```text
surface_class(u,v) = (u + 2*v) mod 4
key_class(t)       = t mod 4
allowed(u,v,t)     = surface_class(u,v) == key_class(t)
```

At each step, deposition is allowed only at matching sites adjacent to the existing solid.

## Required outputs

1. rendered geometry after each step;
2. compact event DAG;
3. query from any deposited cell to the exact rule, time, parent surface, and key state that permitted it;
4. memory measurement comparing shared event references with duplicated per-cell history;
5. translation test proving that intrinsic-coordinate behavior is unchanged when the object moves in world space;
6. negative control with the compatibility gate disabled.

## Success boundary

Success demonstrates an inspectable information-gated causal solid. It does not establish geological validity, computational scalability, or a relation to real crystal epitaxy.
