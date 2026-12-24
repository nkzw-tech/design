import { accents } from './accents.js';
import { shapes } from './shapes.js';

export const densities = ['compact', 'default', 'large', 'touch'] as const;
export const projects = ['existing', 'new'] as const;
export const options = { accent: accents, density: densities, project: projects, shape: shapes };
export type Preferences = { [K in keyof typeof options]: (typeof options)[K][number] };
export const defaults: Preferences = {
  accent: 'blue',
  density: 'default',
  project: 'existing',
  shape: 'default',
};
export const shapeNames = {
  default: 'Squircle',
  rectangular: 'Rectangular',
  rounded: 'Rounded',
  softer: 'Softer squircle',
  tighter: 'Tighter squircle',
};

export function setupPlan({ accent, density, project, shape }: Preferences) {
  const attributes =
    `data-nkzw="auto" data-nkzw-accent="${accent}" data-nkzw-shape="${shape}"` +
    (density === 'default' ? '' : ` data-density="${density}"`);
  const isNew = project === 'new';
  const name = "**Nakazawa Tech's Design System Apollo**";
  const prompt = [
    isNew
      ? `Create a React app with ${name}. Use the requested starter or run \`vp create fate\`.`
      : `Use ${name} in this app. Start with one representative screen and preserve its behavior.`,
    [
      '- Run `pnpm add @nkzw/design` in the app directory.',
      '- Follow the $design skill or read `node_modules/@nkzw/design/skills/design/SKILL.md`.',
      '- Import React components from `@nkzw/design`' +
        (isNew ? '.' : ' or use `@nkzw/design/apollo.css` for plain HTML.'),
      '- Set `' + attributes + '` on the app root.',
    ].join('\n'),
    'Show me the result in both light and dark mode on desktop and mobile.',
  ].join('\n\n');
  return {
    attributes,
    command: `pnpx @nkzw/design setup --project ${project} --accent ${accent} --shape ${shape} --density ${density} --yes`,
    prompt,
  };
}
