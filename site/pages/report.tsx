import { ExamplePage } from '../src/examples/ExamplePage.js';
import Report from '../src/examples/Report.js';
import code from '../src/examples/Report.tsx?raw';
import style from '../src/examples/report.css?raw';

export default function Page() {
  return (
    <ExamplePage
      example="report"
      files={[
        { code, name: 'Report.tsx' },
        { code: style, language: 'css', name: 'report.css' },
      ]}
      title="Streaming in fate"
    >
      <Report />
    </ExamplePage>
  );
}
