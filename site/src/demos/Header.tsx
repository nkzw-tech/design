import { Header } from '@nkzw/design/site';
import { SunHorizonIcon } from '@phosphor-icons/react/SunHorizon';

export function Demo({ align, github }: { align: 'start' | 'center' | 'end'; github: boolean }) {
  return (
    <Header
      align={align}
      brand={
        <a href="/">
          <SunHorizonIcon size={26} weight="duotone" />
          Apollo
        </a>
      }
      github={github ? 'https://github.com/nkzw-tech/design' : undefined}
    >
      <a href="/#start">Get started</a>
      <a aria-current="page" href="/components">
        Components
      </a>
      <a href="/#examples">Examples</a>
    </Header>
  );
}
