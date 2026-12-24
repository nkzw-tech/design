import { Button, Field, Select, TextField } from '@nkzw/design';
import { CodeBlock } from '@nkzw/design/code-block';
import { PaperPlaneTiltIcon } from '@phosphor-icons/react/PaperPlaneTilt';
import { type FbteeRuntime, createFbteeRuntime, LocaleProvider, useFbt } from 'fbtee';
import { useState } from 'react';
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
  ['ar', 'مرحبًا!'],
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
      <div className="greeting">
        <output data-long={name.length > 9 || undefined}>
          {greet(runtime, name.trim() || 'Ada')}
        </output>
      </div>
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
  const [locale, change] = useState('fr-FR');
  const runtime = createFbteeRuntime({ locale, translations });
  return (
    <div className="fbteeDemo">
      <div className="planet">
        <div className="orbit" />
        <div className="sphere" />
        <div className="orbit front" />
        <PaperPlaneTiltIcon aria-hidden className="plane" weight="fill" />
        {greetings.map(([id, text]) => (
          <Button
            aria-pressed={id === locale}
            className="hello"
            key={id}
            lang={id}
            motion="playful"
            onClick={() => change(id)}
          >
            {text}
          </Button>
        ))}
      </div>
      <div className="translator">
        <LocaleProvider runtime={runtime}>
          <Preview change={change} />
        </LocaleProvider>
        <CodeBlock code={source.trim()} name="Greeting.tsx" />
      </div>
    </div>
  );
}
