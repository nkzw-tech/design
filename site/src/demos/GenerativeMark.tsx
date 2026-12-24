import { GenerativeMark } from '@nkzw/design/generative-mark';
export function Demo(props: {
  seed: string;
  size: number;
  variant: 'orbit' | 'engraved' | 'petals';
}) {
  return <GenerativeMark color="var(--nkzw-accent)" label="Edition seal" {...props} />;
}
