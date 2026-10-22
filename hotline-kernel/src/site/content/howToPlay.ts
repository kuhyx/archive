import type { Route } from '../routes.js';

export const HOW_TO_PLAY: Route = {
  slug: 'how-to-play/',
  nav: 'How to play',
  title: 'How to play Combat kernel',
  description: 'Controls, the goal of each room, the enemies and their tells, and how to use the live tuning rig.',
  blocks: [
    { kind: 'h2', text: 'The goal' },
    {
      kind: 'p',
      text: 'Each room is a small open floor plan full of enemies. Clear every enemy and the next room loads at once: no menu, no score card. '
        + 'Everything dies in one hit, you included. Die and the same room restarts a moment later. Your kill chain carries across rooms and breaks only when you die.',
    },
    { kind: 'h2', text: 'Controls' },
    {
      kind: 'table',
      head: ['Input', 'Action'],
      rows: [
        ['W A S D', 'Move'],
        ['Mouse', 'Look (click the view first to lock the pointer)'],
        ['Left arrow / Right arrow', 'Turn, when the browser refuses pointer lock'],
        ['Click or Space', 'Fire the weapon you are holding'],
        ['V', 'Melee: silent, and works with an empty gun'],
        ['E', 'Take the weapon off a nearby body'],
      ],
    },
    { kind: 'h2', text: 'Reading a threat' },
    {
      kind: 'ul',
      items: [
        'Enemies show as silhouettes through walls at all times. A silhouette turns white the instant that enemy commits to an attack.',
        'Only a few enemies may wind up an attack at once. Taking that commit slot is the tell: you see it, hear it, or both.',
        'A wind-up always ends in a shot, and losing sight of it does not reset it. Breaking line of sight buys you nothing.',
        'Melee enemies make footsteps that grow louder as they close in, then fall silent when they commit.',
        'Gunfire alerts the room; melee does not. Ammo comes only off bodies, so the gun that lets you camp is the one that runs dry.',
      ],
    },
    { kind: 'h2', text: 'The enemies' },
    {
      kind: 'table',
      head: ['Enemy', 'Weapon', 'Base wind-up'],
      rows: [
        ['Pistol grunt', 'Pistol, medium range', '1000 ms'],
        ['Shotgunner', 'Shotgun, short range', '1200 ms'],
        ['Rifleman', 'Rifle, long range', '1400 ms'],
        ['Melee rusher', 'Fists', '500 ms'],
        ['Fast melee (hound)', 'Fists', '350 ms'],
      ],
    },
    { kind: 'h2', text: 'The tuning rig' },
    {
      kind: 'p',
      text: 'The panel beside the view is a live tuning rig. Every contested number is a slider or a toggle, and changes apply on the next frame: '
        + 'the commit token caps, the stagger between grants, each enemy wind-up, player speed, field of view, and the three information channels '
        + '(through-wall silhouettes, peripheral threat arcs and audio commit tells). The fairness log counts how each death was announced. '
        + 'Reset log and run restores the defaults and starts over.',
    },
  ],
};
