// These compositions live only in the gallery. The playground and its copyable
// source use the smaller standalone examples.
import {
  Button,
  Checkbox,
  CopyButton,
  MultiSelect,
  RadioGroup,
  SegmentedControl,
  Select,
  SplitButton,
  TabList,
  Tabs,
  Toolbar,
  type SegmentedControlProps,
} from '@nkzw/design';
import { AnimatedNumber } from '@nkzw/design/animated-number';
import { Scrubber } from '@nkzw/design/scrubber';
import { TextBIcon } from '@phosphor-icons/react/TextB';
import { TextItalicIcon } from '@phosphor-icons/react/TextItalic';
import { TextUnderlineIcon } from '@phosphor-icons/react/TextUnderline';
import { useState } from 'react';

export function FormattingToolbar() {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  return (
    <Toolbar align="between" label="Text formatting">
      <span
        style={{
          fontStyle: italic ? 'italic' : 'normal',
          fontWeight: bold ? 700 : 400,
          textDecoration: underline ? 'underline' : 'none',
        }}
      >
        Studio
      </span>
      <div className="nkzw-row">
        <Button
          aria-label="Bold"
          aria-pressed={bold}
          icon={<TextBIcon />}
          iconOnly
          onClick={() => setBold(!bold)}
          variant={bold ? undefined : 'quiet'}
        />
        <Button
          aria-label="Italic"
          aria-pressed={italic}
          icon={<TextItalicIcon />}
          iconOnly
          onClick={() => setItalic(!italic)}
          variant={italic ? undefined : 'quiet'}
        />
        <Button
          aria-label="Underline"
          aria-pressed={underline}
          icon={<TextUnderlineIcon />}
          iconOnly
          onClick={() => setUnderline(!underline)}
          variant={underline ? undefined : 'quiet'}
        />
      </div>
    </Toolbar>
  );
}

export function SharingToolbar() {
  const [destination, setDestination] = useState('mockup');
  return (
    <Toolbar align="end" label="Sharing">
      <Select aria-label="Example" onChange={setDestination} value={destination}>
        <option value="mockup">Mockup</option>
        <option value="report">Report</option>
      </Select>
      <CopyButton text={'https://design.nakazawa.tech/' + destination}>Copy link</CopyButton>
    </Toolbar>
  );
}

export function DeliveryButton() {
  const [sent, setSent] = useState('');
  return (
    <div style={{ position: 'relative' }}>
      <SplitButton
        action={() => setSent('Sent')}
        items={[
          { label: 'Send later', value: 'Scheduled' },
          { label: 'Save draft', value: 'Saved' },
        ]}
        label="Send"
        menuLabel="Delivery options"
        onSelect={setSent}
      />
      <output
        className="nkzw-hint"
        style={{
          bottom: 'calc(100% + var(--nkzw-space-4))',
          insetInline: 0,
          position: 'absolute',
          textAlign: 'center',
        }}
      >
        {sent}
      </output>
    </div>
  );
}

function options(labels: Array<string>) {
  return labels.map((label) => ({ label, value: label }));
}
export function ViewTabs({
  label,
  views,
  wide = false,
}: {
  label: string;
  views: Array<string>;
  wide?: boolean;
}) {
  const [active, setActive] = useState(views[0]);
  return (
    <TabList items={options(views)} label={label} onChange={setActive} value={active} wide={wide} />
  );
}
export function ChannelTabs() {
  const [muted, setMuted] = useState(false);
  return (
    <Tabs
      items={[
        {
          content: <Checkbox checked={muted} label="Mute for an hour" onChange={setMuted} />,
          label: 'Alerts',
          value: 'alerts',
        },
        { content: 'Hana, Jun and Mina', label: 'Members', value: 'members' },
      ]}
      label="Channel"
      variant="underline"
    />
  );
}
export function ReleaseTabs() {
  return (
    <Tabs
      items={[
        {
          content: (
            <div className="nkzw-row">
              <code>vp add @nkzw/design</code>
              <CopyButton iconOnly text="vp add @nkzw/design">
                Copy command
              </CopyButton>
            </div>
          ),
          label: 'Install',
          value: 'install',
        },
        {
          content: <code>{"import { Button } from '@nkzw/design';"}</code>,
          label: 'Import',
          value: 'import',
        },
      ]}
      label="Release"
      wide={false}
    />
  );
}

export function ChoiceStrip({
  items,
  label,
  variant,
  wide,
}: {
  items: Array<string>;
  label: string;
  variant?: SegmentedControlProps<string>['variant'];
  wide?: boolean;
}) {
  const [active, setActive] = useState(items[0]);
  return (
    <SegmentedControl
      label={label}
      onChange={setActive}
      options={options(items)}
      value={active}
      variant={variant}
      wide={wide}
    />
  );
}
export function Resolution() {
  const [quality, setQuality] = useState('Original');
  return (
    <RadioGroup
      label="Image quality"
      onChange={setQuality}
      options={options(['Original', 'High', 'Standard'])}
      value={quality}
    />
  );
}
export function Reviewers() {
  const [people, setPeople] = useState<Array<string>>(['Mina']);
  return (
    <MultiSelect
      label="Reviewers"
      onChange={setPeople}
      options={options(['Jun', 'Mina', 'Hana', 'Alex'])}
      searchable
      value={people}
    />
  );
}

export function Quantity({ seats = false }: { seats?: boolean }) {
  const [value, setValue] = useState(seats ? 3 : 75);
  return (
    <Scrubber
      label={seats ? 'Seats' : 'Opacity'}
      max={seats ? 20 : 100}
      min={seats ? 1 : 0}
      onChange={setValue}
      unit={seats ? ' seats' : '%'}
      value={value}
      variant={seats ? 'stepper' : 'underline'}
    />
  );
}
export function AnimatedReading({ temperature = false }: { temperature?: boolean }) {
  const [next, setNext] = useState(false);
  return (
    <div className="nkzw-stack" style={{ alignItems: 'center' }}>
      <strong style={{ fontSize: 36, letterSpacing: '-0.06em' }}>
        {temperature ? (
          <AnimatedNumber
            format={(n) => Math.round(n) + ' °C'}
            value={next ? 24 : 18}
            variant="fade"
          />
        ) : (
          <AnimatedNumber
            format={(n) => Math.round(n) + '%'}
            value={next ? 100 : 64}
            variant="slide"
          />
        )}
      </strong>
      <Button onClick={() => setNext(!next)}>
        {temperature ? 'Change city' : 'Change progress'}
      </Button>
    </div>
  );
}

export function MenuChoice({
  items,
  label,
  variant,
}: {
  items: Array<string>;
  label: string;
  variant: 'filled' | 'quiet';
}) {
  const [choice, setChoice] = useState(items[0]);
  return (
    <Select aria-label={label} onChange={setChoice} value={choice} variant={variant}>
      {items.map((item) => (
        <option key={item}>{item}</option>
      ))}
    </Select>
  );
}
