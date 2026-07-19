# Dead Link

A narrative exploration game set inside an abandoned digital world. Each playthrough generates a different history; every clue is projected from a truth-first graph so contradictions stay motivated and consistent.

## Play

```bash
npm install
npm run dev
```

Then open the local Vite URL. Start a **New Excavation**, walk the backbone corridor, jack into portal screens, archive clues, pin them on the **Caseboard**, and submit a reconstruction.

Optional: enter a seed on the title screen to share or replay a history.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local game server |
| `npm run build` | Production build |
| `npm test` | Consistency + scoring tests |
| `npm run preview` | Preview production build |

## How generation works

1. A seed builds a **TruthGraph** (archetype, cast, claims, motivated contradictions).
2. **Projectors** emit website, chat, profile, game, and AI clues from those claims.
3. A **ConsistencyValidator** rejects orphan or unmotivated false evidence.
4. The caseboard scores the player’s linked theory against the spine claims.
