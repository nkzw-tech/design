import { SliderControl, type RangeProps } from './Inputs.js';
import { useMessages } from './locale.js';
import { Scrubber } from './Scrubber.js';

export type SliderProps = RangeProps & {
  // Existing callers can still pass true for number and false for default.
  numberField?: 'default' | 'number' | 'scrubber' | boolean;
};

export function Slider({ numberField = 'default', ...props }: SliderProps) {
  const m = useMessages();
  return (
    <SliderControl {...props} numberField={numberField === 'number' || numberField === true}>
      {numberField === 'scrubber' && !props.inline ? (
        <Scrubber
          disabled={props.disabled}
          label={m.valueLabel(props.label)}
          max={props.max}
          min={props.min}
          onChange={props.onChange}
          step={props.step}
          unit={props.unit}
          value={props.value}
        />
      ) : null}
    </SliderControl>
  );
}
