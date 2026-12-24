/// <reference types="fbtee/ReactTypes.d.ts" />

import { Button, Card, Field, Select, TextField } from '@nkzw/design';
import { CodeBlock } from '@nkzw/design/code-block';
import { type FbteeRuntime, createFbteeRuntime, LocaleProvider, useFbt } from 'fbtee';
import { useState } from 'react';
import { WarpSurface } from './Background.js';
import { greet } from './Greeting.js';
import source from './Greeting.tsx?raw';
import translations from './translations.json' with { type: 'json' };
import './fbtee.css';

const languages = new Map([
  ['en-US', 'English'],
  ['fr-FR', 'Français'],
  ['ja-JP', '日本語'],
  ['ar', 'العربية'],
  ['de-DE', 'Deutsch'],
  ['es-419', 'Español'],
  ['he-IL', 'עברית'],
  ['it-IT', 'Italiano'],
  ['ru-RU', 'Русский'],
  ['de-AT', 'Österreichisch'],
  ['fb-HX', 'Pirate'],
]);
const greetings = [
  ['fr-FR', 'Bonjour !'],
  ['ja-JP', 'こんにちは！'],
  ['es-419', '¡Hola!'],
];

function fieldLabels({ fbt }: FbteeRuntime) {
  return {
    language: fbt('Language', 'Example language field'),
    name: fbt('Name', 'Visitor name field'),
  };
}

function Preview({ change }: { change: (locale: string) => void }) {
  const runtime = useFbt();
  const { locale } = runtime;
  const labels = fieldLabels(runtime);
  const [name, setName] = useState('Ada');
  return (
    <div
      className="translation"
      dir={locale === 'ar' || locale === 'he-IL' ? 'rtl' : 'ltr'}
      lang={locale === 'fb-HX' ? 'en' : locale}
    >
      <output data-long={name.length > 9 || undefined}>
        {greet(runtime, name.trim() || 'Ada')}
      </output>
      <div className="translationInputs">
        <Field label={labels.name}>
          {(props) => (
            <TextField
              {...props}
              dir="auto"
              maxLength={18}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ada"
              value={name}
            />
          )}
        </Field>
        <Field label={labels.language}>
          {(props) => (
            <Select {...props} onChange={change} value={locale}>
              {Array.from(languages, ([id, language]) => (
                <option key={id} value={id}>
                  {language}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
    </div>
  );
}

export default function Fbtee() {
  const [runtime, setRuntime] = useState(() =>
    createFbteeRuntime({ locale: 'fr-FR', translations }),
  );
  function change(locale: string) {
    setRuntime(createFbteeRuntime({ locale, translations }));
  }
  return (
    <div className="fbteeDemo">
      <div className="fbteeRibbon" dir="ltr">
        <WarpSurface
          className="ribbonInk"
          shader={{
            colors: ['#5a30ee', '#44c3ff', '#5145fa', '#bfa6ff', '#9347ff'],
            distortion: 0.33,
            maxPixelCount: 800_000,
            shape: 'stripes',
            shapeScale: 0.35,
            softness: 0.65,
            speed: 0.65,
            swirl: 0.55,
            swirlIterations: 7,
          }}
        />
        {greetings.map(([id, text]) => (
          <Button
            aria-pressed={id === runtime.locale}
            className="greetingButton"
            key={id}
            lang={id}
            motion="playful"
            onClick={() => change(id)}
          >
            {text}
          </Button>
        ))}
      </div>
      <Card className="translator">
        <LocaleProvider runtime={runtime}>
          <Preview change={change} />
        </LocaleProvider>
        <CodeBlock code={source.trim()} name="Greeting.tsx" />
      </Card>
    </div>
  );
}
