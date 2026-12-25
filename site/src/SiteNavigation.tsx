import { Holo } from '@nkzw/design';
import '@nkzw/design/nakazawa.css';
import { Footer, Header } from '@nkzw/design/site';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { ApolloLogo } from './Logo.js';
import { SiteLink } from './SiteLink.js';
import './navigation.css';

const repository = 'https://github.com/nkzw-tech/design';

function StudioLink() {
  return (
    <a className="nkzw-nakazawa" href="https://nakazawa.tech">
      <Holo variant="opal">Nakazawa Tech</Holo>
    </a>
  );
}

type Page = 'home' | 'components' | 'async-react';
const sections = ['start', 'agent-skills', 'components', 'examples'];

// Use the section under the header even when the last section is too short to reach it.
function usePosition(page: Page) {
  const [position, setPosition] = useState('');
  const header = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const home = page === 'home' ? header.current : null;
    const studio = home?.querySelector<HTMLElement>('.nkzw-nakazawa');
    const intro = home?.parentElement?.querySelector<HTMLElement>('.intro');
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    let distance = 0;
    let previous = -1;
    const targets = page === 'home' ? sections.map((id) => document.getElementById(id)) : [];
    let threshold = 0;
    function update() {
      const y = Math.max(0, window.scrollY);
      const active = targets.findLast(
        (target) => target && target.getBoundingClientRect().top <= threshold,
      );
      const atEnd =
        targets.length && y + window.innerHeight >= document.documentElement.scrollHeight - 10;

      // Change only the header while the title travels, without rendering on every scroll.
      const offset = Math.min(y, distance);
      if (home && studio && distance && offset !== previous) {
        previous = offset;
        const progress = offset / distance;
        const collapse = motion.matches ? progress : Math.floor(progress);
        home.style.setProperty('--expanded', String(1 - collapse));
        studio.style.visibility = collapse >= 0.8 ? 'hidden' : '';
        if (!motion.matches) {
          home.style.setProperty('--title-scroll', offset < distance ? offset + 'px' : '0px');
        }
      }
      setPosition(!y ? '' : atEnd ? 'examples' : (active?.id ?? 'scrolled'));
    }
    function measure() {
      const first = targets[0];
      // Use the same anchor offset as the browser, allowing for subpixel rounding.
      if (first) {
        threshold = Number.parseFloat(getComputedStyle(first).scrollMarginTop) + 1;
      }
      if (home && intro) {
        // The intro reserves the full title and the gap above it.
        const space = Number.parseFloat(getComputedStyle(intro).paddingTop);
        distance = motion.matches ? (space + home.offsetHeight * 1.5) / 2 : space;
        previous = -1;
      }
      update();
    }
    measure();
    motion.addEventListener('change', measure);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      motion.removeEventListener('change', measure);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', measure);
    };
  }, [page]);
  return { header, position };
}

function SiteNavigation({ page, position }: { page: Page; position?: string }) {
  function section(id: string, label: string) {
    return page === 'home' ? (
      <a aria-current={position === id ? 'location' : undefined} href={'#' + id}>
        {label}
      </a>
    ) : (
      <SiteLink href={'/#' + id}>{label}</SiteLink>
    );
  }
  return (
    <>
      {section('start', 'Get started')}
      {section('agent-skills', 'Skills')}
      <SiteLink
        aria-current={
          page === 'components' ? 'page' : position === 'components' ? 'location' : undefined
        }
        href="/components"
      >
        Components
      </SiteLink>
      <SiteLink aria-current={page === 'async-react' ? 'page' : undefined} href="/async-react">
        Async React
      </SiteLink>
      {section('examples', 'Examples')}
    </>
  );
}

export function SiteHeader({ children, page = 'home' }: { children?: ReactNode; page?: Page }) {
  const { header, position } = usePosition(page);
  return (
    <Header
      actions={children}
      brand={
        page === 'home' ? (
          <>
            <StudioLink />
            <h1 aria-label="Apollo" className="homeTitle">
              <a aria-label="Apollo home" className="library-brand" href="#">
                <ApolloLogo />
              </a>
            </h1>
          </>
        ) : (
          <SiteLink aria-label="Apollo home" className="library-brand" href="/">
            <ApolloLogo />
          </SiteLink>
        )
      }
      className="apolloHeader"
      data-scrolled={!!position || undefined}
      github={repository}
      ref={header}
    >
      <SiteNavigation page={page} position={position} />
    </Header>
  );
}
export function SiteFooter({ page = 'home' }: { page?: Page }) {
  return (
    <Footer brand={<StudioLink />} github={repository}>
      <SiteNavigation page={page} />
    </Footer>
  );
}
