import type { Route } from '../routes.js';

export const ABOUT: Route = {
  slug: 'about/',
  nav: 'About',
  title: 'About Combat kernel',
  description: 'Why the prototype exists: whether a first-person, one-hit-kill, aggression-forward game can be fair, and the four mechanisms it tests.',
  blocks: [
    { kind: 'h2', text: 'The question' },
    {
      kind: 'p',
      text: 'Combat kernel translates the Hotline Miami loop into first person and exposes every contested number on a live tuning rig. '
        + 'It is an instrument more than a game, built to answer one question: can a first-person, one-hit-kill, aggression-forward game be fair?',
    },
    {
      kind: 'p',
      text: 'A top-down camera shows every enemy and patrol route before you commit, and that near-total information is what makes instant death feel fair. '
        + 'First person takes the information away. The usual escapes are to freeze time or to soften lethality. This prototype does neither.',
    },
    { kind: 'h2', text: 'Four mechanisms, all tunable' },
    {
      kind: 'ol',
      items: [
        'Permanent through-wall silhouettes: always on, not a pulse or a scan, and white the instant an enemy commits.',
        'Commit tokens: only a capped number of enemies may wind up at once, with separate pools for ranged and melee. The cap can be flat or scale with the living roster.',
        'Hybrid line of sight: enemies perceive you from any angle, but may only commit if you can see them or can hear a distinct, spatialised tell.',
        'Wind-ups, not softer damage: you still die in one hit, but you always get the tell first.',
      ],
    },
    { kind: 'h2', text: 'The invariant' },
    {
      kind: 'p',
      text: 'Under the hybrid rule, a death announced by neither channel must be impossible. The token grant snapshots the same two checks the eligibility gate uses, '
        + 'in field of view and audible, on the same tick and the same state, so an unannounced death cannot happen while the gate holds. '
        + 'The test suite proves the gate is load-bearing: tests that bypass it make the unannounced counter move.',
    },
    { kind: 'h2', text: 'Design rules' },
    {
      kind: 'ul',
      items: [
        'A wind-up always resolves into a shot, and never resets on lost line of sight.',
        'Deadlines may extend but never shorten.',
        'Killing the committed enemy frees its token; an interrupted wind-up does not.',
        'Grants are staggered by at least 150 ms, so two tells never land on one frame.',
        'Tell radius is weapon range: no enemy can shoot from where it cannot announce itself.',
      ],
    },
    { kind: 'h2', text: 'Built with' },
    {
      kind: 'p',
      text: 'TypeScript, React and Vite, with a raycaster renderer drawing on a 2D canvas, so the world is a floor plan with no verticality. '
        + 'The simulation is deterministic and seeded, and covered by tests at 100 percent. The source is MIT licensed at github.com/kuhyx/hotline-kernel.',
    },
  ],
};
