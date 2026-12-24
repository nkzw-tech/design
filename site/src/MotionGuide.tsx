import {
  Box,
  Button,
  Card,
  CopyButton,
  Dialog,
  Disclosure,
  Notification,
  Popover,
  SegmentedControl,
  Switch,
} from '@nkzw/design';
import { ArrowsLeftRightIcon } from '@phosphor-icons/react/ArrowsLeftRight';
import { useEffect, useState, type CSSProperties } from 'react';
import './motion-guide.css';

const durations = ['instant', 'fast', 'normal', 'press', 'lift', 'spring', 'enter'].map(
  (name) => '--nkzw-duration-' + name,
);
const curves = ['--nkzw-ease', '--nkzw-ease-out', '--nkzw-ease-enter', '--nkzw-ease-spring'];

function readValues() {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    [...durations, ...curves].map((token) => [token, style.getPropertyValue(token).trim()]),
  );
}

function formatValue(value: string) {
  if (value.endsWith('s')) {
    const ms = Number.parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
    return Math.round(ms) + ' ms';
  }
  return value.replaceAll(/(?<=[( ])\./g, '0.');
}

function Comparison({
  title,
  tokens,
  values,
}: {
  title: string;
  tokens: Array<string>;
  values: Record<string, string>;
}) {
  const [end, setEnd] = useState(false);
  return (
    <Box as="section" className="motion-comparison">
      <div className="nkzw-row nkzw-between">
        <h2>{title}</h2>
        <Button icon={<ArrowsLeftRightIcon />} onClick={() => setEnd(!end)}>
          Compare {title.toLowerCase()}
        </Button>
      </div>
      {tokens.map((token) => {
        const duration = token.startsWith('--nkzw-duration');
        const style = {
          '--track-duration': duration ? 'var(' + token + ')' : 'var(--nkzw-duration-enter)',
          '--track-ease': duration ? 'linear' : 'var(' + token + ')',
        } as CSSProperties;
        return (
          <div className="motion-row" key={token}>
            <div className="guide-copy">
              <code>{token}</code>
              <CopyButton iconOnly text={'var(' + token + ')'} variant="quiet">
                {'Copy ' + token}
              </CopyButton>
            </div>
            <div aria-hidden className="motion-track" data-end={end || undefined} style={style}>
              <span />
            </div>
            <span className="motion-value">{formatValue(values[token])}</span>
          </div>
        );
      })}
    </Box>
  );
}

export function MotionGuide({ appearance }: { appearance: string }) {
  const [values] = useState(readValues);
  const [speed, setSpeed] = useState('1');
  const [reduce, setReduce] = useState(false);
  const [preference] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'));
  const [systemReduced, setSystemReduced] = useState(preference.matches);
  const [open, setOpen] = useState(false);
  const [notification, setNotification] = useState(0);
  const [selected, setSelected] = useState('');
  const toggle = (motion: string) => setSelected(selected === motion ? '' : motion);
  const reduced = reduce || systemReduced;
  useEffect(() => {
    const update = () => setSystemReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, [preference]);
  const timing = Object.fromEntries(
    durations.map((token) => [
      token,
      reduced ? '0ms' : 'calc(' + values[token] + ' / ' + speed + ')',
    ]),
  );
  return (
    <>
      <div className="nkzw-row nkzw-between">
        <h1>Motion</h1>
        <div className="nkzw-row">
          <SegmentedControl
            disabled={reduced}
            label="Preview speed"
            onChange={setSpeed}
            options={['1', '0.5', '0.25'].map((value) => ({ label: value + '×', value }))}
            value={speed}
          />
          <Switch
            checked={reduced}
            disabled={systemReduced}
            label="Reduce motion"
            onChange={setReduce}
          />
        </div>
      </div>
      <div
        className="motion-guide"
        data-nkzw={appearance}
        data-reduced={reduced || undefined}
        style={timing}
      >
        <Comparison title="Durations" tokens={durations} values={values} />
        <Comparison title="Curves" tokens={curves} values={values} />
        <Box as="section" className="motion-interactions">
          <h2>Interactions</h2>
          <div className="nkzw-row">
            <Popover label="Open popover" title="Popover">
              <span>The fade finishes before the panel reaches full size.</span>
            </Popover>
            <Button onClick={() => setOpen(true)}>Open dialog</Button>
            <Button onClick={() => setNotification(notification + 1)}>Show notification</Button>
          </div>
          <div className="nkzw-row">
            <Button
              aria-pressed={selected === 'subtle'}
              motion="subtle"
              onClick={() => toggle('subtle')}
            >
              Subtle press
            </Button>
            <Button
              aria-pressed={selected === 'playful'}
              motion="playful"
              onClick={() => toggle('playful')}
            >
              Playful press
            </Button>
            <Card action={() => toggle('lift')} aria-pressed={selected === 'lift'} motion="lift">
              Card lift
            </Card>
          </div>
          <Disclosure title="Disclosure">
            The caret rotates while the content opens immediately.
          </Disclosure>
          <Dialog onOpenChange={setOpen} open={open} size="small" title="Dialog">
            The panel scales as the backdrop fades in.
          </Dialog>
          {notification > 0 && (
            <Notification key={notification} onDismiss={() => setNotification(0)}>
              Notification
            </Notification>
          )}
        </Box>
      </div>
    </>
  );
}
