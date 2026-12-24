import { FileUpload } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  accept,
  disabled,
  label,
}: {
  accept: 'all' | 'images';
  disabled: boolean;
  label: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  return (
    <FileUpload
      accept={accept === 'images' ? 'image/*' : undefined}
      disabled={disabled}
      label={label}
      onChange={setFile}
      value={file}
    />
  );
}
