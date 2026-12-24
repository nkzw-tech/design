import { Holo } from '@nkzw/design';
import { useId, type CSSProperties } from 'react';
import './logo.css';

const body = 'M1 57 28 12C34 2 49 4 51 16L59 57H46L39 18 16 57Z';
const accent = 'M24 55C29 34 46 44 63 28 58 46 43 39 24 55Z';
const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${body}"/><path d="${accent}"/></svg>`;

export function ApolloLogo() {
  const id = useId();
  return (
    <span
      aria-label="Apollo"
      className="apollo-logo"
      role="img"
      style={
        {
          '--nkzw-mark-mask': `url("data:image/svg+xml,${encodeURIComponent(mask)}")`,
        } as CSSProperties
      }
    >
      <svg aria-hidden="true" fill="currentColor" height={32} viewBox="0 0 64 64" width={32}>
        <defs>
          <linearGradient id={id} x1="0%" x2="100%" y1="80%" y2="20%">
            <stop stopColor="#368bff" />
            <stop offset=".55" stopColor="#9055fa" />
            <stop offset="1" stopColor="#da43e9" />
          </linearGradient>
        </defs>
        <path d={body} />
        <path d={accent} fill={`url(#${id})`} />
      </svg>
      <Holo>pollo</Holo>
    </span>
  );
}
