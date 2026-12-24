import { Field, Select } from '@nkzw/design';
import { options, defaults, shapeNames, type Preferences } from '@nkzw/design/setup';
import { useStoredValue } from './useStoredValue.js';

const storageKey = 'apollo-preferences';
function read(value: string | null) {
  try {
    const raw = JSON.parse(value ?? '{}');
    return {
      accent: options.accent.find((key) => key === raw?.accent) ?? defaults.accent,
      density: options.density.find((key) => key === raw?.density) ?? defaults.density,
      project: options.project.find((key) => key === raw?.project) ?? defaults.project,
      shape: options.shape.find((key) => key === raw?.shape) ?? defaults.shape,
    };
  } catch {
    return defaults;
  }
}

export function usePreferences() {
  const [value, save] = useStoredValue(storageKey);
  const preferences = read(value);
  function change(patch: Partial<Preferences>) {
    save(JSON.stringify({ ...preferences, ...patch }));
  }
  return { change, preferences };
}

export function StyleFields({ change, preferences }: ReturnType<typeof usePreferences>) {
  return (
    <>
      <Field label="Size" layout="inline">
        {(props) => (
          <Select
            {...props}
            onChange={(value) =>
              change({ density: options.density.find((item) => item === value) ?? 'default' })
            }
            value={preferences.density}
          >
            {options.density.map((key) => (
              <option key={key} value={key}>
                {key[0].toUpperCase() + key.slice(1)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Shape" layout="inline">
        {(props) => (
          <Select
            {...props}
            onChange={(value) =>
              change({ shape: options.shape.find((item) => item === value) ?? 'default' })
            }
            value={preferences.shape}
          >
            {options.shape.map((key) => (
              <option key={key} value={key}>
                {shapeNames[key]}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </>
  );
}
