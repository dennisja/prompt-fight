"use client";

import {
  useId,
  useState,
  type ChangeEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from "react";

const TEXT = {
  requiredIndicator: "*",
  wordCount: (current: number, max: number) => `${current}/${max} words`,
  charCount: (current: number, max: number) => `${current}/${max}`,
} as const;

const CONTAINER_CLASSES = "flex w-full flex-col gap-1.5";

const LABEL_CLASSES = "text-sm font-semibold text-[var(--pf-ink)]";

const TEXTAREA_BASE_CLASSES =
  "w-full rounded-[var(--pf-radius)] bg-[var(--pf-surface)] px-3 py-2.5 text-sm leading-relaxed text-[var(--pf-ink)] placeholder:text-[var(--pf-muted)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] transition-shadow duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none";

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
  value: TextareaHTMLAttributes<HTMLTextAreaElement>["value"]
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

export type TextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "title"
> & {
  label?: ReactNode;
  helperText?: ReactNode;
  errorMessage?: string;
  counterText?: string;
  maxWords?: number;
  showCharCount?: boolean;
  containerClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export default function Textarea({
  id,
  label,
  helperText,
  errorMessage,
  counterText,
  maxWords,
  showCharCount = false,
  containerClassName,
  className,
  rows = 4,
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
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const counterId = `${textareaId}-counter`;
  const errorId = `${textareaId}-error`;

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

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>): void {
    if (!isControlled) {
      setUncontrolledText(event.target.value);
    }
    onChange?.(event);
  }

  const textareaClassName = joinClasses(
    TEXTAREA_BASE_CLASSES,
    hasError
      ? "border-[color:var(--pf-danger)]"
      : "border-[color:var(--pf-border-color)]",
    className
  );

  return (
    <div className={joinClasses(CONTAINER_CLASSES, containerClassName)}>
      {label ? (
        <label htmlFor={textareaId} className={LABEL_CLASSES}>
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-[var(--pf-danger)]">
              {TEXT.requiredIndicator}
            </span>
          ) : null}
        </label>
      ) : null}

      <textarea
        {...restProps}
        ref={ref}
        id={textareaId}
        rows={rows}
        disabled={disabled}
        required={required}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        aria-invalid={hasError ? true : ariaInvalidProp}
        aria-describedby={describedByIds || undefined}
        data-invalid={hasError || undefined}
        className={textareaClassName}
      />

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
