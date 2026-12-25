# Localizing Apollo

Use `DesignProvider` from `@nkzw/design/locale` inside your app’s language boundary. Set the document language and direction in the host, including during server rendering. Use the same locale and translations when hydrating.

```tsx
import { CopyButton } from '@nkzw/design';
import { DesignProvider, type DesignMessages } from '@nkzw/design/locale';

const messages = {
  copy: 'Kopieren',
  copied: 'Kopiert',
  selectAllRows: 'Alle auswählen',
  selectRow: (name) => name + ' auswählen',
} satisfies Partial<DesignMessages>;

export function Example() {
  return (
    <section data-nkzw="auto" lang="de" dir="ltr">
      <DesignProvider locale="de-DE" messages={messages}>
        <CopyButton text="Hallo" />
      </DesignProvider>
    </section>
  );
}
```

Explicit labels take precedence. Nested providers inherit the nearest translations and locale. Missing messages fall back to English. The default locale is `en-US` on both server and client.

The locale controls number formatting in charts and file sizes. The host supplies translated copy, including content, column headings and units. Native date pickers follow browser settings. Use `useLocale()` to access the active locale and messages in custom components.

Translations for dynamic text are functions that return the entire phrase. Keep the interpolation arguments in the order specified by the English message. Reorder them in your output as the language requires. Use plain strings for accessible names.

## Using fbtee

If your app already renders a `LocaleProvider` from fbtee 7, put this boundary inside it. The adapter uses the current runtime for both rendering and hydration. No global language setting is needed.

```tsx
import { useFbtee } from '@nkzw/design/fbtee';
import { DesignProvider } from '@nkzw/design/locale';
import type { ReactNode } from 'react';

export function ApolloLocale({ children }: { children: ReactNode }) {
  const locale = useFbtee();
  return <DesignProvider {...locale}>{children}</DesignProvider>;
}
```

Include Apollo's source alongside your own files in the existing extraction step. Keep your other source paths and flags.

```sh
pnpm exec fbtee collect --src src node_modules/@nkzw/design/dist/fbtee.source.ts
```

Run your usual translation preparation and dictionary build. Apollo includes the English source phrases, not finished translations. For integrations that consume a prebuilt collection, use `@nkzw/design/fbtee/strings.json` instead of extracting the same phrases twice.

If you manage the fbtee runtime directly, pass `locale={runtime.locale}` and `messages={createFbteeMessages(runtime)}` to `DesignProvider`. Import `createFbteeMessages` from `@nkzw/design/fbtee`. For a few app-specific overrides, nest a second provider with only those messages.

## Standalone reports

Pass the document language and direction to `renderReport`. Give the offline controls plain strings in `messages`. For dynamic labels, use the named placeholders from the English catalog in the order your language needs.

```js
import { renderReport } from '@nkzw/design/reports';

const html = await renderReport({
  title: 'Änderungen',
  locale: 'de-DE',
  dir: 'ltr',
  messages: { copy: 'Kopieren', copied: 'Kopiert', remove: '{item} entfernen' },
  body: '<p id="summary">Schnellerer Start</p><span data-nkzw-copy="summary"></span>',
});
```

The generated HTML includes the selected translations. It works offline without a translation runtime or a request to a server.
