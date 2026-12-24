import { Menu } from '@base-ui/react/menu';
import { accents, type Accent, Box, CopyButton, TextField } from '@nkzw/design';
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { useLayoutEffect, useRef, useState } from 'react';
import './guide.css';

const styles = [
  ['title', 'Page title', 'Project settings'],
  ['heading', 'Section heading', 'Team access'],
  ['body', 'Body text', 'Invite people to view or edit this project.'],
  ['label', 'Field label', 'Email address'],
  ['hint', 'Helper text', 'Use your work email to join the team.'],
  ['mono', 'Code', 'const access = "read";'],
] as const;

const px = (value: string) => Math.round(Number.parseFloat(value) * 10) / 10;

function Specimen({ name, role, sample }: { name: string; role: string; sample: string }) {
  const element = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState('');
  useLayoutEffect(() => {
    const node = element.current!;
    function measure() {
      const style = getComputedStyle(node);
      setMetrics(
        `${style.fontFamily.split(',')[0].replaceAll('"', '')} · ${px(style.fontSize)} / ${px(style.lineHeight)} px · ${style.fontWeight}`,
      );
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, []);
  const selector = '.nkzw-' + name;
  return (
    <div className="specimen">
      <div>
        <strong>{role}</strong>
        <div className="nkzw-hint">{metrics}</div>
      </div>
      <div className={selector.slice(1)} ref={element}>
        {sample}
      </div>
      <div className="guide-copy">
        <code>{selector}</code>
        <CopyButton iconOnly text={selector} variant="quiet">
          {'Copy ' + role.toLowerCase() + ' selector'}
        </CopyButton>
      </div>
    </div>
  );
}

export function TextGuide() {
  const [text, setText] = useState('');
  return (
    <>
      <h1>Text styles</h1>
      <p className="guide-summary">
        Each style shows the font, size, line height and weight at this window width.
      </p>
      <TextField
        aria-label="Preview text"
        className="guide-input"
        onChange={(event) => setText(event.currentTarget.value)}
        placeholder="Try your own text"
        type="search"
        value={text}
      />
      <Box className="style-guide">
        {styles.map(([name, role, sample]) => (
          <Specimen key={name} name={name} role={role} sample={text || sample} />
        ))}
      </Box>
    </>
  );
}

type AccentProps = {
  accent: Accent;
  onChange: (accent: Accent) => void;
};

export function AccentPicker({ accent, onChange }: AccentProps) {
  const container = useRef<HTMLDivElement>(null);
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={'Accent color, ' + accent}
        className="nkzw-button accent-trigger"
        title="Accent color"
      >
        <span className="accent-chip" />
        <CaretDownIcon aria-hidden size={12} weight="bold" />
      </Menu.Trigger>
      <div className="nkzw-portal" ref={container} />
      <Menu.Portal className="nkzw-portal" container={container}>
        <Menu.Positioner
          align="end"
          className="nkzw-positioner"
          positionMethod="fixed"
          sideOffset={6}
        >
          <Menu.Popup aria-label="Accent color" className="nkzw-popup nkzw-menu">
            <Menu.RadioGroup onValueChange={onChange} value={accent}>
              {accents.map((value) => (
                <Menu.RadioItem className="nkzw-menu-item" closeOnClick key={value} value={value}>
                  <span className="accent-chip" data-nkzw-accent={value} />
                  {value[0].toUpperCase() + value.slice(1)}
                  <Menu.RadioItemIndicator className="accent-check">
                    <CheckIcon aria-hidden size={16} weight="bold" />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
