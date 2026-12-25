import { Button, Card } from '@nkzw/design';
import { HeartIcon } from '@phosphor-icons/react/Heart';
import { createContext, use, useOptimistic, useState, type ReactNode } from 'react';
import kyoto from './assets/kyoto.jpg';

const Post = createContext<{ like: () => Promise<void>; likes: number } | null>(null);

// Keep the local post shared between the embedded deck and presentation mode.
export function PostProvider({ children }: { children: ReactNode }) {
  const [count, save] = useState(12);
  const [likes, preview] = useOptimistic(count);
  async function like() {
    preview(count + 1);
    await new Promise((resolve) => setTimeout(resolve, 650));
    save(count + 1);
  }
  return <Post value={{ like, likes }}>{children}</Post>;
}

export function FatePost({ interactive = false }: { interactive?: boolean }) {
  const { like, likes } = use(Post)!;
  return (
    <Card className="nkzw-fate-post">
      <img alt="" loading="lazy" src={kyoto} />
      <div>
        <strong>Kyoto at sunset</strong>
        <span>By Christoph Nakazawa</span>
        {interactive && (
          <div>
            <Button action={like} icon={<HeartIcon />}>
              Like
            </Button>
            <output>{likes} likes</output>
          </div>
        )}
      </div>
    </Card>
  );
}
