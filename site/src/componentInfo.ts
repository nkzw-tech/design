import type { ExampleName } from './source.js';

export const label = (name: string) => {
  if (name === 'autoGrow') {
    return 'Auto-grow';
  }
  if (name === 'GitHub' || name === 'github') {
    return 'GitHub';
  }
  const title = name.replaceAll(/[A-Z]/g, (letter) => ' ' + letter.toLowerCase()).trim();
  return title[0].toUpperCase() + title.slice(1);
};

const titles: Partial<Record<ExampleName, string>> = {
  Breadcrumbs: 'Links and breadcrumbs',
  ChangeChart: 'Before and after',
  DatePicker: 'Date and range picker',
  Disclosure: 'Disclosure and accordion',
  Image: 'Image and fallback',
  MarkdownEditor: 'Text editing',
  PageHeader: 'Page header and divider',
  Pagination: 'Pagination and load more',
  SideSheet: 'Side sheet and sidebar',
  Slider: 'Slider and number field',
  VStack: 'VStack',
};

export function componentInfo(name: ExampleName) {
  const slug = name.replaceAll(/[A-Z]/g, (letter) => '-' + letter.toLowerCase()).slice(1);
  return {
    slug: name === 'MarkdownEditor' ? 'text-editing' : name === 'VStack' ? 'vstack' : slug,
    title: titles[name] ?? label(name),
  };
}
