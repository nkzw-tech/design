import { Footer } from '@nkzw/design/site';
import { SunHorizonIcon } from '@phosphor-icons/react/SunHorizon';

export function Demo({
  github,
  layout,
}: {
  github: boolean;
  layout: 'inline' | 'center' | 'columns';
}) {
  return (
    <Footer
      brand={
        <a href="/">
          <SunHorizonIcon size={26} weight="duotone" />
          Apollo
        </a>
      }
      credit={<a href="https://nakazawa.tech">© Nakazawa Tech</a>}
      github={github ? 'https://github.com/nkzw-tech/design' : undefined}
      layout={layout}
      secondary={
        <>
          <a href="/#agent-skills">Skills</a>
          <a href="/#examples">Examples</a>
        </>
      }
    >
      <a href="/#start">Get started</a>
      <a href="/components">Components</a>
    </Footer>
  );
}
