import type { Block } from './blocks.js';
import { ABOUT } from './content/about.js';
import { HOW_TO_PLAY } from './content/howToPlay.js';

/**
 * The site's single source of truth. Every page, mirror, sitemap entry,
 * llms.txt line and catalog entry is generated from this table, so a new
 * route updates every artifact without another edit.
 */
export interface Route {
  /** Path below the base url: '' for the game, otherwise `name/`. */
  readonly slug: string;
  /** Short link label used in the navigation. */
  readonly nav: string;
  readonly title: string;
  readonly description: string;
  readonly blocks: readonly Block[];
}

export const SITE_NAME = 'Combat kernel';

export const SITE_SUMMARY = 'A first-person, one-hit-kill combat prototype that runs in the browser: '
  + "Hotline Miami's loop in 3D, with every contested number on a live tuning rig.";

/** The game itself. Vite builds its page; the blocks are the no-JS text under the mount point. */
export const HOME: Route = {
  slug: '',
  nav: 'Play',
  title: SITE_NAME,
  description: 'Play the one-hit-kill first-person combat prototype in your browser.',
  blocks: [
    { kind: 'p', text: SITE_SUMMARY },
    {
      kind: 'p',
      text: 'Clear each small open-plan room; everything dies in one hit, you included, but every attack is announced first by sight or sound. '
        + 'The game needs JavaScript and a keyboard and mouse. The pages linked below work without either.',
    },
    { kind: 'h2', text: 'Controls' },
    {
      kind: 'ul',
      items: ['W A S D: move', 'Mouse, or the left and right arrows: look and turn', 'Click or Space: fire', 'V: melee', 'E: take a weapon off a body'],
    },
  ],
};

export const ROUTES: readonly Route[] = [HOME, HOW_TO_PLAY, ABOUT];

/** Served by the host for every missing path; never listed anywhere. */
export const NOT_FOUND: Route = {
  slug: '404.html',
  nav: 'Not found',
  title: 'Page not found',
  description: 'There is no page at this address.',
  blocks: [
    { kind: 'p', text: 'The page you asked for is not here. It may have moved, or the link may be mistyped.' },
    { kind: 'p', text: 'Combat kernel has only a few pages: the game itself, how to play it, and what it is for. Pick one from the links on this page.' },
  ],
};
