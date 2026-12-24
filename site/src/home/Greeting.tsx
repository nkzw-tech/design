import type { FbteeRuntime } from 'fbtee';

export function greet({ fbt }: FbteeRuntime, name: string) {
  return (
    <fbt desc="Greeting a visitor by name">
      Hello,{' '}
      <fbt:param name="name">
        <bdi>{name}</bdi>
      </fbt:param>!
    </fbt>
  );
}
