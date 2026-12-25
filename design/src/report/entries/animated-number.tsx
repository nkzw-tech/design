import { AnimatedNumber } from '../../AnimatedNumber.js';
import { numberOption } from '../numberOption.js';
import { createReportRoot } from '../root.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-nkzw-animated-number]')) {
  const { digits, nkzwAnimatedNumber, offset, reserve, scale, variant } = element.dataset;
  const source = document.getElementById(nkzwAnimatedNumber ?? '');
  if (!source) {
    continue;
  }
  const root = createReportRoot(element);
  const format = (n: number) => n.toFixed(Math.max(0, Math.min(12, numberOption(digits, 0))));
  const update = () => {
    const raw =
      source.localName === 'input'
        ? (source as HTMLInputElement).value
        : (source.dataset.value ?? source.textContent);
    const value = numberOption(raw, Number.NaN) * numberOption(scale, 1) + numberOption(offset, 0);
    if (Number.isFinite(value)) {
      root.render(
        <AnimatedNumber
          format={format}
          reserve={numberOption(reserve, 0)}
          value={value}
          variant={variant === 'slide' || variant === 'fade' ? variant : 'count'}
        />,
      );
    }
  };
  source.addEventListener('input', update);
  update();
}
