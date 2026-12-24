import { TextField, type TextFieldProps } from './TextField.js';

export type NumberInputProps = Omit<
  TextFieldProps,
  'inputMode' | 'max' | 'min' | 'pattern' | 'step' | 'type'
> & {
  decimal?: boolean;
  signed?: boolean;
};

export function NumberInput({ decimal, signed, ...props }: NumberInputProps) {
  const digits = decimal ? '(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)' : signed ? '[0-9]+' : '[0-9]*';
  return (
    <TextField
      {...props}
      inputMode={signed ? 'text' : decimal ? 'decimal' : 'numeric'}
      pattern={signed ? '-?' + digits : digits}
      type="text"
    />
  );
}
