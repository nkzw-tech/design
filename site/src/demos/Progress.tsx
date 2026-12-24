import { Progress } from '@nkzw/design';

export function Demo({
  indeterminate,
  label,
  showValue,
  value,
}: {
  indeterminate: boolean;
  label: string;
  showValue: boolean;
  value: 65 | 0 | 25 | 50 | 100;
}) {
  return <Progress label={label} showValue={showValue} value={indeterminate ? undefined : value} />;
}
