import { codeToHtml, codeToTokens, isSupportedLanguage } from '@pierre/highlights';
import dark from './themes/dunkel.json' with { type: 'json' };
import light from './themes/licht.json' with { type: 'json' };

const themes = { dark, light };
const decoder = new TextDecoder();

// Emit both palettes once. CSS selects the local color scheme, even in nested previews.
/** @param {string} source */
export function highlightCode(source, language = 'text') {
  const lang = isSupportedLanguage(language) ? language : 'text';
  return decoder.decode(codeToHtml(source, { defaultColor: false, lang, themes }));
}

// Offsets refer to the original UTF-16 source, so an editor can decorate it without parsing HTML.
/** @param {string} source */
export function highlightCodeTokens(source, language = 'text') {
  if (!isSupportedLanguage(language)) {
    return [];
  }
  return codeToTokens(source, { defaultColor: false, lang: language, themes }).tokens;
}
