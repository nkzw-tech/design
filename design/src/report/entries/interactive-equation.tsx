import { useState } from 'react';
import { InteractiveEquation } from '../../InteractiveEquation.js';
import { Scrubber } from '../../Scrubber.js';
import { numberOption } from '../numberOption.js';
import { createReportRoot } from '../root.js';
import { samples } from '../table.js';

type Samples = NonNullable<ReturnType<typeof samples>>;
function Equation({ data, element }: { data: Samples; element: HTMLElement }) {
  const { axis, labels, series } = data;
  const { format, name, values } = series[0];
  const [index, setIndex] = useState(
    Math.min(labels.length - 1, Math.max(0, Math.round(numberOption(element.dataset.index, 0)))),
  );
  const curve = element.dataset.variant === 'curve';
  const target = numberOption(element.dataset.target, Number.NaN);
  const inputs = labels.map(Number);
  const step = inputs[1] - inputs[0];
  const regular =
    step > 0 &&
    inputs.every((n, i) => Number.isFinite(n) && Math.abs(n - inputs[0] - i * step) < step * 1e-8);
  const input = regular ? (
    <Scrubber
      label={axis}
      max={inputs.at(-1)}
      min={inputs[0]}
      onChange={(next) => setIndex(Math.round((next - inputs[0]) / step))}
      step={step}
      value={inputs[index]}
      variant="underline"
    />
  ) : (
    <strong>{labels[index]}</strong>
  );
  return (
    <InteractiveEquation
      axis={axis}
      format={format}
      index={index}
      labels={labels}
      name={name}
      onChange={setIndex}
      target={Number.isFinite(target) ? target : undefined}
      values={values}
      variant={curve ? 'curve' : 'inline'}
    >
      {curve ? (
        <>
          <div>
            <div className="nkzw-muted" style={{ fontSize: 14 }}>
              {axis}
            </div>
            {input}
          </div>
          {series.map((metric) => (
            <div key={metric.name}>
              <div className="nkzw-muted" style={{ fontSize: 14 }}>
                {metric.name}
              </div>
              <strong>{metric.format(metric.values[index])}</strong>
            </div>
          ))}
        </>
      ) : (
        <>
          {axis} {input} → {name} <strong>{format(values[index])}</strong>
        </>
      )}
    </InteractiveEquation>
  );
}

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-interactive-equation]')) {
  const data = samples(element.dataset.nkzwInteractiveEquation);
  if (data) {
    createReportRoot(element).render(<Equation data={data} element={element} />);
  }
}
