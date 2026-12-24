import { Image } from '@nkzw/design';
import portrait from '../../examples/avatar.jpg';
export function Demo({
  alt,
  caption,
  fit,
  missing,
  ratio,
}: {
  alt: string;
  caption: boolean;
  fit: 'cover' | 'contain';
  missing: boolean;
  ratio: '16 / 9' | '1 / 1' | '4 / 3';
}) {
  return (
    <Image
      alt={alt}
      caption={caption ? alt : undefined}
      fallback="Preview unavailable"
      fit={fit}
      ratio={ratio}
      src={missing ? '' : portrait}
    />
  );
}
