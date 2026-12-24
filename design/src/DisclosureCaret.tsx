import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';

export function DisclosureCaret({ position }: { position: 'start' | 'end' }) {
  const Caret = position === 'start' ? CaretRightIcon : CaretDownIcon;
  return <Caret aria-hidden size={14} weight="bold" />;
}
