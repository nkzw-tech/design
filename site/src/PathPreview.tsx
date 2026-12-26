import { Box, Button, Checkbox, CopyButton } from '@nkzw/design';
import type { PathProps } from '@nkzw/design/path';
import { GitDiffIcon } from '@phosphor-icons/react/GitDiff';
import { StarIcon } from '@phosphor-icons/react/Star';
import { useId, useState } from 'react';
import { Demo as Path } from './demos/Path.js';

export function Notebook({ shortening }: Pick<PathProps, 'shortening'>) {
  const path = '~/Projects/Studio/Documents/Design/Notes';
  return (
    <Box className="path-notebook">
      <svg aria-hidden viewBox="0 0 40 42" width="32">
        <g fill="currentColor">
          <rect
            height="34"
            opacity=".3"
            rx="7"
            transform="rotate(-10 20 21)"
            width="29"
            x="5"
            y="4"
          />
          <rect height="34" rx="6" width="28" x="8" y="5" />
        </g>
        <path d="M14 6v32" stroke="white" strokeOpacity=".55" />
        <path d="M19 12h12v4H19zM19 19h9v2H19z" fill="white" />
      </svg>
      <div>
        <strong>Studio</strong>
        <Path path={path} shortening={shortening} />
      </div>
      <CopyButton iconOnly size="small" text={path} variant="quiet">
        Copy path
      </CopyButton>
    </Box>
  );
}

export function PinFile() {
  const [pinned, setPinned] = useState(false);
  const path = '~/Projects/Studio/Notes.md';
  return (
    <Box className="path-pin">
      <Button aria-label={'Pin ' + path} aria-pressed={pinned} onClick={() => setPinned(!pinned)}>
        <StarIcon aria-hidden size={16} weight={pinned ? 'fill' : 'regular'} />
        <Path focusable={false} inline path={path} />
      </Button>
    </Box>
  );
}

function FileRow({ added, removed, ...props }: PathProps & { added: number; removed: number }) {
  const [included, setIncluded] = useState(true);
  const id = useId();
  const path = <Path {...props} />;
  return (
    <div className="path-file" data-included={included}>
      <Checkbox
        aria-label={'Include ' + props.path}
        checked={included}
        id={id}
        label={null}
        onChange={setIncluded}
      />
      {props.focusable === false ? <label htmlFor={id}>{path}</label> : path}
      <span className="path-counts">
        +{added} <span>−{removed}</span>
      </span>
    </div>
  );
}

export function ChangedFiles(props: PathProps) {
  return (
    <Box className="path-files">
      <strong>
        <GitDiffIcon size={17} weight="bold" />
        Changed files
      </strong>
      <FileRow {...props} added={42} removed={8} />
      <FileRow
        {...props}
        added={18}
        path="/Users/maya/Projects/studio/packages/search/src/SearchField.tsx"
        removed={4}
      />
      <FileRow {...props} added={6} path="~/src/useResults.ts" removed={2} />
    </Box>
  );
}
