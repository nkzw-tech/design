import { useHead } from '@void/react';
import { ApolloLogo } from '../src/Logo.js';
import Library from '../src/main.js';
import { SiteLink } from '../src/SiteLink.js';

function PageTitle({ title }: { title: string }) {
  useHead({ title });
  return null;
}

export default function Components() {
  return (
    <Library
      homeLink={
        <SiteLink aria-label="Apollo home" className="library-brand" href="/">
          <ApolloLogo />
        </SiteLink>
      }
      PageTitle={PageTitle}
    />
  );
}
