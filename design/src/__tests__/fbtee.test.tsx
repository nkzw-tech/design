import { createFbteeRuntime, LocaleProvider } from 'fbtee';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vite-plus/test';
import { createFbteeMessages, useFbtee } from '../../dist/fbtee.js';
import { DesignProvider, useMessages } from '../locale.js';
import { templates } from '../messages.js';

function Labels() {
  const messages = useMessages();
  return (
    <span>
      {messages.copy} · {messages.selectRow('Test')}
    </span>
  );
}
function Localized() {
  const props = useFbtee();
  return (
    <DesignProvider {...props}>
      <Labels />
    </DesignProvider>
  );
}
test('the optional adapter resolves static and parameterized fbtee strings per request', () => {
  // These two hashes are from the fbtee translate output for the published catalog.
  const translations = { 'de-DE': { KxcJ8: 'Kopieren', vxtDk: '{row} auswählen' } };
  const german = createFbteeRuntime({ locale: 'de-DE', translations });
  const english = createFbteeRuntime({ locale: 'en-US', translations: {} });
  expect(Object.keys(createFbteeMessages(english)).sort()).toEqual(Object.keys(templates).sort());
  const render = (runtime: typeof german) =>
    renderToStaticMarkup(
      <LocaleProvider runtime={runtime}>
        <Localized />
      </LocaleProvider>,
    );
  expect(render(german)).toContain('Kopieren · Test auswählen');
  expect(render(english)).toContain('Copy · Select Test');
  expect(render(german)).toContain('Kopieren · Test auswählen');
});
