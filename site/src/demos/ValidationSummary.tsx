import { ValidationSummary, Field, TextField, Button } from '@nkzw/design';
import { useState, useId, useRef } from 'react';
export function Demo({ requiredEmail, title }: { requiredEmail: boolean; title: string }) {
  const summary = useRef<HTMLDivElement>(null);
  const id = useId();
  const fields = requiredEmail ? ['Name', 'Email'] : ['Name'];
  const [values, setValues] = useState(['', '']);
  const [submitted, setSubmitted] = useState(true);
  const errors = fields.flatMap((field, i) =>
    values[i].trim()
      ? []
      : [{ id: id + i, message: i === 0 ? 'Enter a name' : 'Enter an email address' }],
  );
  return (
    <form
      className="nkzw-stack"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        requestAnimationFrame(() => summary.current?.focus());
      }}
      style={{ width: '100%' }}
    >
      <div style={{ minHeight: 122 }}>
        {submitted &&
          (errors.length ? (
            <ValidationSummary errors={errors} ref={summary} title={title} />
          ) : (
            <span role="status">Ready to invite</span>
          ))}
      </div>
      {fields.map((field, i) => (
        <div key={field} style={{ minHeight: 96 }}>
          <Field
            error={submitted ? errors.find((error) => error.id === id + i)?.message : undefined}
            id={id + i}
            label={field}
          >
            {(props) => (
              <TextField
                {...props}
                onChange={(e) => setValues(values.map((v, k) => (i === k ? e.target.value : v)))}
                value={values[i]}
              />
            )}
          </Field>
        </div>
      ))}
      <Button type="submit">Check invitation</Button>
    </form>
  );
}
