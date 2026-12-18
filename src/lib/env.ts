import { z } from "zod";

const DEFAULT_DATABASE_URL =
  "postgresql://postgres:postgres@localhost:5432/prompt_fight?schema=public";

const OptionalNonEmptyStringSchema = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : undefined;
  });

// Parse string env flags explicitly because Boolean("false") evaluates to true.
const BooleanFlagSchema = z
  .string()
  .optional()
  .transform((value, ctx) => {
    const normalized = value?.trim().toLowerCase();
    if (!normalized || normalized === "false" || normalized === "0") {
      return false;
    }
    if (normalized === "true" || normalized === "1") {
      return true;
    }
    ctx.addIssue({
      code: "custom",
      message: 'Expected a boolean flag ("true", "false", "1", or "0")',
    });
    return z.NEVER;
  });

const AppUrlSchema = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : "http://localhost:3000";
  })
  .pipe(z.url("NEXT_PUBLIC_APP_URL must be a valid URL"));

const DatabaseUrlSchema = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_DATABASE_URL;
  })
  .pipe(
    z
      .url("DATABASE_URL must be a valid PostgreSQL URL")
      .refine(
        (value) =>
          value.startsWith("postgresql://") || value.startsWith("postgres://"),
        {
          message:
            "DATABASE_URL must use the postgresql:// or postgres:// protocol",
        }
      )
  );

const OptionalUrlSchema = OptionalNonEmptyStringSchema.pipe(
  z.url("Must be a valid URL").optional()
);

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  NEXT_PUBLIC_APP_URL: AppUrlSchema,
  AI_MOCK_MODE: BooleanFlagSchema,
  DATABASE_URL: DatabaseUrlSchema,
  BETTER_AUTH_SECRET: OptionalNonEmptyStringSchema,
  BETTER_AUTH_URL: OptionalUrlSchema,
  GOOGLE_CLIENT_ID: OptionalNonEmptyStringSchema,
  GOOGLE_CLIENT_SECRET: OptionalNonEmptyStringSchema,
  GITHUB_CLIENT_ID: OptionalNonEmptyStringSchema,
  GITHUB_CLIENT_SECRET: OptionalNonEmptyStringSchema,
  OPENAI_API_KEY: OptionalNonEmptyStringSchema,
  GEMINI_API_KEY: OptionalNonEmptyStringSchema,
  GOOGLE_GENERATIVE_AI_API_KEY: OptionalNonEmptyStringSchema,
  XAI_API_KEY: OptionalNonEmptyStringSchema,
  ANTHROPIC_API_KEY: OptionalNonEmptyStringSchema,
  OPENROUTER_API_KEY: OptionalNonEmptyStringSchema,
  OPENAI_MODEL: OptionalNonEmptyStringSchema,
  GEMINI_MODEL: OptionalNonEmptyStringSchema,
  XAI_MODEL: OptionalNonEmptyStringSchema,
  ANTHROPIC_MODEL: OptionalNonEmptyStringSchema,
  STRIPE_SECRET_KEY: OptionalNonEmptyStringSchema,
  STRIPE_WEBHOOK_SECRET: OptionalNonEmptyStringSchema,
  STRIPE_PRICE_STARTER_50: OptionalNonEmptyStringSchema,
  STRIPE_PRICE_MAIN_EVENT_120: OptionalNonEmptyStringSchema,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: OptionalNonEmptyStringSchema,
});

type AppEnv = z.infer<typeof EnvSchema>;

/**
 * Validates runtime environment variables with safe defaults for local builds and tests.
 */
export function getEnv(rawEnv: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = EnvSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const formattedIssues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formattedIssues}`);
  }

  return parsed.data;
}
