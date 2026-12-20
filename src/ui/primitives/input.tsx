"use client";

import {
  useId,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

const TEXT = {
  requiredIndicator: "*",
  wordCount: (current: number, max: number) => `${current}/${max} words`,
  charCount: (current: number, max: number) => `${current}/${max}`,
} as const;

const CONTAINER_CLASSES = "flex w-full flex-col gap-1.5";

const LABEL_CLASSES = "text-sm font-semibold text-[var(--pf-ink)]";

const INPUT_WRAPPER_BASE_CLASSES =
  "flex min-h-10 w-full items-center gap-2 rounded-[var(--pf-radius)] bg-[var(--pf-surface)] px-3 py-2 text-[var(--pf-ink)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] transition-shadow duration-150 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--pf-accent)] motion-reduce:transition-none";

const INPUT_ELEMENT_CLASSES =
  "w-full min-w-0 bg-transparent text-sm text-[var(--pf-ink)] placeholder:text-[var(--pf-muted)] focus:outline-none disabled:cursor-not-allowed";

function joinClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function countWords(value: string): number {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

function toTextValue(
  value: InputHTMLAttributes<HTMLInputElement>["value"]
): string {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.join(" ");
  }
  return "";
}

export type InputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "title"
> & {
  label?: ReactNode;
  helperText?: ReactNode;
  errorMessage?: string;
  counterText?: string;
  maxWords?: number;
  showCharCount?: boolean;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
  containerClassName?: string;
  ref?: Ref<HTMLInputElement>;
};

export default function Input({
  id,
  label,
  helperText,
  errorMessage,
  counterText,
  maxWords,
  showCharCount = false,
  leftAddon,
  rightAddon,
  containerClassName,
  className,
  disabled,
  required,
  maxLength,
  value,
  defaultValue,
  onChange,
  "aria-describedby": ariaDescribedByProp,
  "aria-invalid": ariaInvalidProp,
  ref,
  ...restProps
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const counterId = `${inputId}-counter`;
  const errorId = `${inputId}-error`;

  const [uncontrolledText, setUncontrolledText] = useState<string>(() =>
    toTextValue(defaultValue)
  );

  const isControlled = value !== undefined;
  const currentText = isControlled ? toTextValue(value) : uncontrolledText;
  const trimmedError = errorMessage?.trim() ?? "";
  const hasError = trimmedError.length > 0;

  const currentWords = maxWords !== undefined ? countWords(currentText) : 0;
  const isOverWordLimit = maxWords !== undefined && currentWords > maxWords;
  const isOverCharLimit =
    showCharCount &&
    typeof maxLength === "number" &&
    currentText.length > maxLength;
  const isOverLimit = isOverWordLimit || isOverCharLimit;

  let resolvedCounter: string | undefined = counterText;
  if (resolvedCounter === undefined && maxWords !== undefined) {
    resolvedCounter = TEXT.wordCount(currentWords, maxWords);
  } else if (
    resolvedCounter === undefined &&
    showCharCount &&
    typeof maxLength === "number"
  ) {
    resolvedCounter = TEXT.charCount(currentText.length, maxLength);
  }

  const describedByIds = joinClasses(
    ariaDescribedByProp,
    Boolean(helperText) && helperId,
    resolvedCounter !== undefined && counterId,
    hasError && errorId
  );

  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    if (!isControlled) {
      setUncontrolledText(event.target.value);
    }
    onChange?.(event);
  }

  const wrapperClassName = joinClasses(
    INPUT_WRAPPER_BASE_CLASSES,
    hasError
      ? "border-[color:var(--pf-danger)]"
      : "border-[color:var(--pf-border-color)]",
    Boolean(disabled) && "cursor-not-allowed opacity-60"
  );

  return (
    <div className={joinClasses(CONTAINER_CLASSES, containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className={LABEL_CLASSES}>
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-[var(--pf-danger)]">
              {TEXT.requiredIndicator}
            </span>
          ) : null}
        </label>
      ) : null}

      <div className={wrapperClassName} data-invalid={hasError || undefined}>
        {leftAddon ? (
          <span
            className="inline-flex shrink-0 items-center text-[var(--pf-muted)]"
            aria-hidden="true"
          >
            {leftAddon}
          </span>
        ) : null}

        <input
          {...restProps}
          ref={ref}
          id={inputId}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          aria-invalid={hasError ? true : ariaInvalidProp}
          aria-describedby={describedByIds || undefined}
          className={joinClasses(INPUT_ELEMENT_CLASSES, className)}
        />

        {rightAddon ? (
          <span className="inline-flex shrink-0 items-center text-[var(--pf-muted)]">
            {rightAddon}
          </span>
        ) : null}
      </div>

      {helperText || resolvedCounter !== undefined ? (
        <div className="flex items-center justify-between gap-3 text-xs">
          {helperText ? (
            <p id={helperId} className="text-[var(--pf-muted)]">
              {helperText}
            </p>
          ) : (
            <span />
          )}
          {resolvedCounter !== undefined ? (
            <span
              id={counterId}
              data-over-limit={isOverLimit ? "true" : undefined}
              className={joinClasses(
                "shrink-0 font-medium tabular-nums",
                isOverLimit
                  ? "text-[var(--pf-danger)]"
                  : "text-[var(--pf-muted)]"
              )}
            >
              {resolvedCounter}
            </span>
          ) : null}
        </div>
      ) : null}

      {hasError ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-semibold text-[var(--pf-danger)]"
        >
          {trimmedError}
        </p>
      ) : null}
    </div>
  );
}
