import { Tabs } from '@base-ui/react/tabs';
import { FileCodeIcon } from '@phosphor-icons/react/FileCode';
import { FileTsIcon } from '@phosphor-icons/react/FileTs';
import { FileTsxIcon } from '@phosphor-icons/react/FileTsx';
import { createHighlighter, isSupportedLanguage } from '@pierre/highlights/core';
import tsx from '@pierre/highlights/langs/tsx';
import { useEffect, useRef, useState } from 'react';
import { CopyButton } from './CopyButton.js';
import { useMessages } from './locale.js';
import dark from './themes/dunkel.json' with { type: 'json' };
import light from './themes/licht.json' with { type: 'json' };
import '#styles/layout';
import '#styles/style';
import '#styles/code-block';

let highlighter: ReturnType<typeof createHighlighter> | undefined;
const decoder = new TextDecoder();

// Keep the common TSX path small. Load the full language set only for other fences.
async function highlight(code: string, language: string) {
  if (!Object.hasOwn(tsx.aliases, language)) {
    const { highlightCode } = await import('./code.js');
    return highlightCode(code, language);
  }
  highlighter ??= createHighlighter({ langs: [tsx], themes: [light, dark] });
  const engine = await highlighter;
  return decoder.decode(
    engine.codeToHtml(code, { defaultColor: false, lang: language, themes: { dark, light } }),
  );
}

function Highlight({ code, language = 'tsx' }: { code: string; language?: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{ code: string; html: string; language: string }>();
  useEffect(() => {
    if (language === 'text' || language === 'plaintext' || !isSupportedLanguage(language)) {
      return;
    }
    let active = true;
    void highlight(code, language)
      .then((html) => {
        if (active) {
          setResult({ code, html, language });
        }
      })
      .catch(() => {
        if (language === 'tsx') {
          highlighter = undefined;
        }
      });
    return () => {
      active = false;
    };
  }, [code, language]);
  const html = result?.code === code && result.language === language ? result.html : undefined;
  useEffect(() => {
    // Highlighting replaces the pre. Observe its stable container and update
    // keyboard access outside resize delivery, after layout has settled.
    const container = wrapper.current!;
    let frame: number;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const pre = container.querySelector('pre');
        if (!pre) {
          return;
        }
        if (pre.scrollWidth > pre.clientWidth || pre.scrollHeight > pre.clientHeight) {
          pre.tabIndex = 0;
        } else {
          pre.removeAttribute('tabindex');
        }
      });
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [html, code]);
  return html ? (
    <div dangerouslySetInnerHTML={{ __html: html }} ref={wrapper} />
  ) : (
    <div ref={wrapper}>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

type SourceFile = { code: string; language?: string; name: string };

function FileLabel({ name }: { name: string }) {
  const Icon = name.endsWith('.tsx')
    ? FileTsxIcon
    : name.endsWith('.ts')
      ? FileTsIcon
      : FileCodeIcon;
  return (
    <span className="nkzw-file-label">
      <Icon aria-hidden size={18} weight="duotone" />
      {name}
    </span>
  );
}

function CopyCode({ code }: { code: string }) {
  const m = useMessages();

  return (
    <CopyButton iconOnly text={code} variant="quiet">
      {m.copyCode}
    </CopyButton>
  );
}

export function CodeBlock(
  props: { ligatures?: boolean } & (
    | { code: string; language?: string; name?: string }
    | { files: readonly [SourceFile, ...Array<SourceFile>] }
  ),
) {
  const m = useMessages();

  const [active, setActive] = useState(0);
  if (!('files' in props) || props.files.length === 1) {
    const { code, language, name } = 'files' in props ? props.files[0] : props;
    return (
      <div
        className="nkzw-code-block"
        data-nkzw-ligatures={props.ligatures}
        data-plain={!name || undefined}
      >
        <div className="nkzw-code-toolbar">
          {name && <FileLabel name={name} />}
          <CopyCode code={code} />
        </div>
        <Highlight code={code} language={language} />
      </div>
    );
  }
  const { files } = props;
  const selected = active < files.length ? active : 0;
  return (
    <Tabs.Root
      className="nkzw-code-block"
      data-nkzw-ligatures={props.ligatures}
      onValueChange={setActive}
      value={selected}
    >
      <div className="nkzw-code-toolbar">
        <Tabs.List activateOnFocus aria-label={m.sourceFiles}>
          {files.map(({ name }, index) => (
            <Tabs.Tab key={name} value={index}>
              <FileLabel name={name} />
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <CopyCode code={files[selected].code} />
      </div>
      <div className="nkzw-code-files">
        {files.map(({ code, language, name }, index) => (
          <Tabs.Panel keepMounted key={name} value={index}>
            <Highlight code={code} language={language} />
          </Tabs.Panel>
        ))}
      </div>
    </Tabs.Root>
  );
}
