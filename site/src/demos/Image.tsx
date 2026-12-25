import { Image } from '@nkzw/design';
import portrait from '../../examples/avatar.jpg';
export function Demo({
  alt,
  aspectRatio,
  caption,
  fit,
  missing,
}: {
  alt: string;
  aspectRatio: '16 / 9' | '1 / 1' | '4 / 3';
  caption: boolean;
  fit: 'cover' | 'contain';
  missing: boolean;
}) {
  return (
    <Image
      alt={alt}
      aspectRatio={aspectRatio}
      caption={caption ? alt : undefined}
      fallback="Preview unavailable"
      fit={fit}
      src={missing ? '' : portrait}
    />
  );
}
