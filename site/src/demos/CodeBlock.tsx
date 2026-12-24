import { CodeBlock } from '@nkzw/design/code-block';

export function Demo({
  files,
  ligatures,
}: {
  files: 'multiple' | 'single' | 'plain';
  ligatures: boolean;
}) {
  const code = 'const title = "Studio";';
  return (
    <CodeBlock
      {...(files === 'multiple'
        ? {
            files: [
              { code, name: 'main.tsx' },
              { code: 'export const save = () => true;', name: 'save.ts' },
            ] as const,
          }
        : { code, name: files === 'single' ? 'main.tsx' : undefined })}
      ligatures={ligatures}
    />
  );
}
