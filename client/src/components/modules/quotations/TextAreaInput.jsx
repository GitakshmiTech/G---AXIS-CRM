//==================================================================================================================
//    COMMON TEXTAREA INPUT COMPONENT
//    Standardized reusable multi-line text field used across client panel modules
// ==================================================================================================================
import { memo } from 'react';
import { FieldError } from '../../common/inputs/FieldError';

export const TextAreaInput = memo(({
  label,
  value,
  defaultValue,
  name,
  id,
  rows = 3,
  placeholder = '',
  disabled = false,
  readOnly = false,
  required = false,
  error = '',
  onChange,
  className = '',
  containerClassName = 'flex flex-col gap-1 w-full',
  labelClassName = 'text-xs font-semibold text-black-90',
  textareaClassName,
  inputClassName,
  ...props
}) => {
  const defaultClass = 'w-full min-h-[100px] p-3 bg-gray border-b-2 border-stroke/80 rounded-[7px] text-xs text-black-90 placeholder:text-black-90/40 placeholder:select-none font-normal focus:outline-none transition-all resize-y disabled:bg-gray disabled:cursor-not-allowed';
  const resolvedClass = textareaClassName || inputClassName || defaultClass;

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={id || name} className={labelClassName}>
          {label}
        </label>
      )}
      <textarea
        id={id || name}
        name={name}
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id || name}-error` : undefined}
        onChange={onChange}
        className={`${resolvedClass} ${className}`.trim()}
        {...props}
      />
      <FieldError name={id || name} error={error} />
    </div>
  );
});

export default TextAreaInput;
