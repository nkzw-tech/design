import type { FbteeRuntime } from 'fbtee';

export function greet({ fbt }: FbteeRuntime, name: string) {
  return fbt(
    ['Hello, ', fbt.param('name', <bdi dir="auto">{name}</bdi>), '!'],
    'Greeting a visitor by name',
  );
}
