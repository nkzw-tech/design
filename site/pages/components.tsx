import { useHead, useNavigation } from '@void/react';
import type { ReactNode } from 'react';
import Library from '../src/main.js';
import { SiteHeader } from '../src/SiteNavigation.js';

function PageTitle({ title }: { title: string }) {
  useHead({ title });
  return null;
}

function LibraryHeader({ children }: { children: ReactNode }) {
  return <SiteHeader page="components">{children}</SiteHeader>;
}

export default function Components() {
  const { location } = useNavigation();
  const destinationHash = location?.pathname === '/components' ? location.hash : undefined;
  return <Library destinationHash={destinationHash} Header={LibraryHeader} PageTitle={PageTitle} />;
}
