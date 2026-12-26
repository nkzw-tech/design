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
  value: number;
}) {
  return <Progress label={label} showValue={showValue} value={indeterminate ? undefined : value} />;
}
