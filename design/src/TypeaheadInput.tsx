import Typeahead, { type TypeaheadControls, type TypeaheadProps } from '@nkzw/typeahead';
import { type ReactNode, type Ref, type Touch, useCallback, useRef } from 'react';

function forwardControls(ref: Ref<TypeaheadControls> | undefined, value: TypeaheadControls | null) {
  if (typeof ref === 'function') {
    return ref(value);
  }
  if (ref) {
    ref.current = value;
  }
}

type Props<T> = Omit<TypeaheadProps<T>, 'renderInput'> & {
  renderInput?: (
    input: Parameters<NonNullable<TypeaheadProps<T>['renderInput']>>[0],
    clear: () => void,
  ) => ReactNode;
};

export function TypeaheadInput<T>({
  controlsRef,
  inputProps,
  renderInput,
  renderList,
  resultClassName,
  ...props
}: Props<T>) {
  const controls = useRef<TypeaheadControls>(null);
  const setControls = useCallback(
    (value: TypeaheadControls | null) => {
      controls.current = value;
      return forwardControls(controlsRef, value);
    },
    [controlsRef],
  );
  function clear() {
    controls.current?.focus();
    controls.current?.clear();
  }

  const touch = useRef<Touch | null>(null);
  const renderOptions: NonNullable<TypeaheadProps<T>['renderList']> = (
    results,
    { getOptionProps, isHighlighted, listProps, renderItem },
  ) => (
    <ul
      {...listProps}
      aria-label={inputProps?.['aria-label']}
      className={
        resultClassName ? 'nkzw-typeahead__results ' + resultClassName : 'nkzw-typeahead__results'
      }
      onTouchCancel={() => {
        touch.current = null;
      }}
      onTouchMove={(event) => {
        const start = touch.current;
        const point = event.touches[0];
        if (
          start &&
          Math.hypot(point.clientX - start.clientX, point.clientY - start.clientY) > 10
        ) {
          touch.current = null;
        }
      }}
      onTouchStart={(event) => {
        touch.current = event.touches.length === 1 ? event.touches[0] : null;
      }}
    >
      {results.map((entry, index) => {
        const option = getOptionProps(index);
        return (
          <li
            {...option}
            className="nkzw-typeahead__option"
            key={entry.value}
            onPointerMove={(event) => {
              if (event.pointerType !== 'touch') {
                option.onPointerMove();
              }
            }}
            onTouchEnd={(event) => {
              // Commit before blur can dismiss the results, and suppress the follow-up click.
              const start = touch.current;
              touch.current = null;
              if (
                start &&
                !event.defaultPrevented &&
                !event.touches.length &&
                event.changedTouches[0].identifier === start.identifier
              ) {
                event.preventDefault();
                option.onClick();
              }
            }}
          >
            {renderItem(entry, isHighlighted(index))}
          </li>
        );
      })}
    </ul>
  );

  return (
    <Typeahead
      {...props}
      controlsRef={setControls}
      inputProps={{
        ...inputProps,
        onClick(event) {
          inputProps?.onClick?.(event);
          // The field stays focused after a pick, so a second tap won't fire focus again.
          if (
            !event.defaultPrevented &&
            event.currentTarget.getAttribute('aria-expanded') === 'false'
          ) {
            controls.current?.dispatch('next');
          }
        },
      }}
      renderInput={renderInput && ((input) => renderInput(input, clear))}
      renderList={renderList ?? renderOptions}
    />
  );
}
