import { siteHead } from '../src/siteHead.js';

export const head = siteHead(
  'Components · Apollo',
  'Explore Apollo components, change their props and copy the code into your app.',
  // Fragments never reach the server. Keep the default catalog out of a deep link's first paint.
  `if (location.hash && location.hash !== '#components') document.documentElement.classList.add('opening-component')`,
);
