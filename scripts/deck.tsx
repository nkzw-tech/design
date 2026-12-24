import { render } from '@nkzw/design/remdx';

void render(
  document.getElementById('app'),
  Promise.resolve({
    default: [
      {
        Component: () => (
          <div data-nkzw="dark">
            <h1>Start</h1>
            <span className="nkzw-round">A</span>
          </div>
        ),
        data: { theme: 'default', transition: 'none' },
      },
      { Component: () => <h1>Finish</h1>, data: { theme: 'custom', transition: 'instant' } },
    ],
    Themes: { custom: { color: 'rebeccapurple' } },
    Transitions: { instant: {} },
  }),
  { appearance: 'dark', appearancePicker: false },
);
