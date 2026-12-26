import { Button, Dialog, Field, Settings, Select, Slider, Switch } from '@nkzw/design';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { GitDiffIcon } from '@phosphor-icons/react/GitDiff';
import { MoonIcon } from '@phosphor-icons/react/Moon';
import { TrayIcon } from '@phosphor-icons/react/Tray';
import { useState, type ReactNode } from 'react';

export const reviewDefaults = {
  branches: true,
  context: true,
  font: 'Fira Code',
  hideReviewed: false,
  highlight: true,
  layout: 'Inline',
  numbers: true,
  order: 'Newest first',
  size: 13,
  tree: true,
};
export type ReviewOptions = typeof reviewDefaults;

function Setting({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<string>;
  value: string;
}) {
  return (
    <Field label={label} layout="inline">
      {(props) => (
        <Select {...props} onChange={onChange} value={value}>
          {options.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
      )}
    </Field>
  );
}

export function ReviewSettings({
  change,
  inbox,
  onOpenChange,
  open,
  options,
  preview,
}: {
  change: (patch: Partial<ReviewOptions>) => void;
  inbox: ReactNode;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  options: ReviewOptions;
  preview: ReactNode;
}) {
  const [section, setSection] = useState('Appearance');
  return (
    <Dialog onOpenChange={onOpenChange} open={open} size="wide" title="Codiff settings">
      <Settings
        actions={
          <Button
            icon={<ArrowCounterClockwiseIcon />}
            onClick={() => change(reviewDefaults)}
            variant="quiet"
          >
            Reset all
          </Button>
        }
        label="Codiff settings sections"
        onChange={setSection}
        sections={[
          { icon: <MoonIcon />, label: 'Appearance', value: 'Appearance' },
          { icon: <GitDiffIcon />, label: 'Diffs', value: 'Diffs' },
          { icon: <TrayIcon />, label: 'Inbox', value: 'Inbox' },
        ]}
        value={section}
      >
        <div className="reviewPreferences">
          {section === 'Appearance' ? (
            <>
              <Setting
                label="Code font"
                onChange={(font) => change({ font })}
                options={['Fira Code', 'System mono']}
                value={options.font}
              />
              <Slider
                label="Font size"
                max={18}
                min={11}
                numberField="number"
                onChange={(size) => change({ size })}
                unit="px"
                value={options.size}
              />
              <Switch
                checked={options.numbers}
                label="Show line numbers"
                onChange={(numbers) => change({ numbers })}
              />
              <Switch
                checked={options.highlight}
                label="Syntax highlighting"
                onChange={(highlight) => change({ highlight })}
              />
            </>
          ) : section === 'Diffs' ? (
            <>
              <Setting
                label="Diff layout"
                onChange={(layout) => change({ layout })}
                options={['Inline', 'Split']}
                value={options.layout}
              />
              <Switch
                checked={options.tree}
                label="Show file tree"
                onChange={(tree) => change({ tree })}
              />
              <Switch
                checked={options.context}
                label="Show unchanged lines"
                onChange={(context) => change({ context })}
              />
            </>
          ) : (
            <>
              <Setting
                label="Sort by"
                onChange={(order) => change({ order })}
                options={['Newest first', 'Oldest first', 'Title']}
                value={options.order}
              />
              <Switch
                checked={options.branches}
                label="Show branch names"
                onChange={(branches) => change({ branches })}
              />
              <Switch
                checked={options.hideReviewed}
                label="Hide reviewed pull requests"
                onChange={(hideReviewed) => change({ hideReviewed })}
              />
            </>
          )}
          <div className="reviewPreview">{section === 'Inbox' ? inbox : preview}</div>
        </div>
      </Settings>
    </Dialog>
  );
}
