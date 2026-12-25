import { useState } from 'react';
import { ElasticBudget } from '../../ElasticBudget.js';
import { createReportRoot } from '../root.js';
import { samples } from '../table.js';

function Allocation({
  data,
  element,
}: {
  data: NonNullable<ReturnType<typeof samples>>;
  element: HTMLElement;
}) {
  const { format, name, values } = data.series[0];
  const [value, setValue] = useState<ReadonlyArray<number>>(values);
  return (
    <ElasticBudget
      format={format}
      items={data.labels.map((label) => ({ label }))}
      label={element.getAttribute('aria-label') || name}
      onChange={setValue}
      value={value}
      variant={element.dataset.variant === 'mix' ? 'mix' : 'sliders'}
    />
  );
}
for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-elastic-budget]')) {
  const data = samples(element.dataset.nkzwElasticBudget);
  if (
    data &&
    new Set(data.labels).size === data.labels.length &&
    data.series[0].values.every((n) => Number.isSafeInteger(n) && n >= 0) &&
    Number.isSafeInteger(data.series[0].values.reduce((a, b) => a + b, 0))
  ) {
    createReportRoot(element).render(<Allocation data={data} element={element} />);
  }
}
