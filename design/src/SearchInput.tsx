import { MagnifyingGlassIcon } from '@phosphor-icons/react/MagnifyingGlass';
import { XCircleIcon } from '@phosphor-icons/react/XCircle';
import type { ReactNode } from 'react';
import { Button } from './react.js';

export function SearchInput({
  children,
  clearLabel = 'Clear search',
  icon = true,
  onClear,
}: {
  children: ReactNode;
  clearLabel?: string;
  icon?: boolean;
  onClear?: () => void;
}) {
  return (
    <span className="nkzw-search-input">
      {icon && <MagnifyingGlassIcon aria-hidden size={17} />}
      {children}
      {onClear && (
        <Button
          aria-label={clearLabel}
          className="nkzw-search-clear"
          icon={<XCircleIcon weight="fill" />}
          iconOnly
          onClick={onClear}
          onPointerDown={(event) => event.preventDefault()}
          variant="quiet"
        />
      )}
    </span>
  );
}
