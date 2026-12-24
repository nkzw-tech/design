import { SegmentedControl } from '@nkzw/design';
import { DesktopIcon } from '@phosphor-icons/react/Desktop';
import { MoonIcon } from '@phosphor-icons/react/Moon';
import { SunIcon } from '@phosphor-icons/react/Sun';
import { useStoredValue } from '../src/useStoredValue.js';

const appearances = [
  { icon: DesktopIcon, label: 'System', value: 'auto' },
  { icon: SunIcon, label: 'Light', value: 'light' },
  { icon: MoonIcon, label: 'Dark', value: 'dark' },
] as const;
type Appearance = (typeof appearances)[number]['value'];
export function useAppearance(appearanceKey: string) {
  const [saved, changeAppearance] = useStoredValue(appearanceKey);
  const appearance: Appearance = saved === 'light' || saved === 'dark' ? saved : 'auto';
  const picker = (
    <SegmentedControl
      className="appearance-picker"
      label="Appearance"
      onChange={changeAppearance}
      options={appearances.map(({ icon: Icon, label, value }) => ({
        ariaLabel: label,
        label: (
          <>
            <Icon aria-hidden size={16} />
            <span>{label}</span>
          </>
        ),
        value,
      }))}
      value={appearance}
    />
  );
  return { appearance, picker };
}
