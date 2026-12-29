import { IconifyJSON, addCollection } from 'iconify-icon';
import collections from './icons.json';

/** The icons come with the app: no page asks Iconify's server for one. `scripts/icons.mjs` writes the file. */
export function registerIcons(): void {
  for (const collection of collections as unknown as IconifyJSON[]) addCollection(collection);
}
