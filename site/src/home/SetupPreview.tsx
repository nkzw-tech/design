import { Markdown } from '@nkzw/design/markdown';

export function Prompt({ text }: { text: string }) {
  return (
    <div aria-label="Agent prompt" className="promptText setupPrompt" role="region">
      <Markdown>{text}</Markdown>
    </div>
  );
}

export function Terminal({ command }: { command: string }) {
  const [start, ...flags] = command.split(/ (?=--)/);
  const [runner, packageName, task] = start.split(' ');
  return (
    <code className="promptText setupCommand" tabIndex={0}>
      <span>
        <b>{runner}</b> <span className="packageName">{packageName}</span> {task}
      </span>
      {flags.map((arg) => {
        const [flag, value] = arg.split(' ');
        return (
          <span key={flag}>
            {' '}
            <span className="flag">{flag}</span>
            {value && (
              <>
                {' '}
                <span className="value">{value}</span>
              </>
            )}
          </span>
        );
      })}
    </code>
  );
}
