import scene from '../src/examples/BusyPort.tsx?raw';
import { ExamplePage } from '../src/examples/ExamplePage.js';
import Mockup from '../src/examples/Mockup.js';
import code from '../src/examples/Mockup.tsx?raw';
import style from '../src/examples/port.css?raw';
import art from '../src/examples/scene.css?raw';

export default function Page() {
  return (
    <ExamplePage
      example="mockup"
      files={[
        { code, name: 'Mockup.tsx' },
        { code: scene, name: 'BusyPort.tsx' },
        { code: art, language: 'css', name: 'scene.css' },
        { code: style, language: 'css', name: 'port.css' },
      ]}
      title="Athena Crisis Zero"
    >
      <Mockup embedded={false} />
    </ExamplePage>
  );
}
