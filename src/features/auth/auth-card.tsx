"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { authClient } from "@/lib/auth/client";
import type { SocialProviderId } from "@/lib/auth/server";
import {
  Badge,
  Button,
  Card,
  Input,
  StageThemePicker,
  Tabs,
  type TabItem,
} from "@/ui";
import { AlertCircle, Coins, Lock, ShieldCheck, Sparkles } from "@/ui/icons";

const TEXT = {
  eyebrow: "Backstage Pass",
  heading: "Step Into the PromptFight Arena",
  starterCreditsBadge: "Sign up for 3 free AI Fight Credits",
  subtitle:
    "Sign in to host masked AI showdowns, judge live rounds to earn free credits, and unmask the models.",
  tabsAriaLabel: "Authentication mode",
  tabs: {
    signIn: "Sign In",
    signUp: "Create Account",
  },
  fields: {
    nameLabel: "Stage Name",
    namePlaceholder: "e.g. Judge Whiskers",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "At least 8 characters",
    passwordHelper: "Use at least 8 characters to keep your credits safe.",
  },
  submit: {
    signIn: "Enter the Arena",
    signInLoading: "Checking pass...",
    signUp: "Claim 3 Free Credits",
    signUpLoading: "Printing pass...",
  },
  socialDivider: "Or continue backstage with",
  socialButton: (label: string) => `Continue with ${label}`,
  socialLoading: (label: string) => `Connecting to ${label}...`,
  socialProviders: {
    google: "Google",
    github: "GitHub",
  },
  validation: {
    nameRequired: "Stage name must be at least 2 characters.",
    emailInvalid: "Enter a valid email address.",
    passwordTooShort: "Password must be at least 8 characters.",
  },
  errors: {
    signInFailed: "Unable to sign in. Check your email and password.",
    signUpFailed: "Unable to create your account. Try another email.",
    socialFailed: "Unable to start social sign-in. Please try again.",
    unexpected: "Something went wrong backstage. Please try again.",
  },
  footerNote: "Starter credits are added automatically the moment you join.",
} as const;

const MIN_PASSWORD_LENGTH = 8;

const SignInSchema = z.object({
  email: z.email(TEXT.validation.emailInvalid),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, TEXT.validation.passwordTooShort),
});

const SignUpSchema = SignInSchema.extend({
  name: z.string().trim().min(2, TEXT.validation.nameRequired),
});

export type AuthTabId = "sign-in" | "sign-up";

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
};

const AUTH_TAB_ITEMS: readonly TabItem<AuthTabId>[] = [
  { id: "sign-in", label: TEXT.tabs.signIn },
  { id: "sign-up", label: TEXT.tabs.signUp },
];

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 31 || code === 127) {
      return true;
    }
  }
  return false;
}

/**
 * Restricts post-auth redirects to safe relative paths to prevent open redirects.
 */
export function sanitizeRedirectPath(
  nextPath: string | null | undefined
): string {
  const trimmed = nextPath?.trim();
  if (!trimmed) {
    return "/";
  }
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    hasControlCharacter(trimmed)
  ) {
    return "/";
  }
  return trimmed;
}

function mapZodErrors(error: z.ZodError): FieldErrors {
  const nextErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (
      (field === "name" || field === "email" || field === "password") &&
      !nextErrors[field]
    ) {
      nextErrors[field] = issue.message;
    }
  }
  return nextErrors;
}

export type AuthCardProps = {
  enabledSocialProviders?: readonly SocialProviderId[];
  nextPath?: string;
  initialTab?: AuthTabId;
};

export default function AuthCard({
  enabledSocialProviders = [],
  nextPath,
  initialTab = "sign-in",
}: AuthCardProps) {
  const router = useRouter();
  const safeRedirectPath = sanitizeRedirectPath(nextPath);

  const [activeTab, setActiveTab] = useState<AuthTabId>(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingSocial, setPendingSocial] = useState<SocialProviderId | null>(
    null
  );

  const isSignUp = activeTab === "sign-up";
  const isBusy = isSubmitting || pendingSocial !== null;

  function handleTabChange(nextTab: AuthTabId): void {
    setActiveTab(nextTab);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();
    setFormError(null);

    const parsed = isSignUp
      ? SignUpSchema.safeParse({ name, email: email.trim(), password })
      : SignInSchema.safeParse({ email: email.trim(), password });

    if (!parsed.success) {
      setFieldErrors(mapZodErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = isSignUp
        ? await authClient.signUp.email({
            name: (parsed.data as z.infer<typeof SignUpSchema>).name,
            email: parsed.data.email,
            password: parsed.data.password,
          })
        : await authClient.signIn.email({
            email: parsed.data.email,
            password: parsed.data.password,
          });

      if (result.error) {
        setFormError(
          result.error.message ??
            (isSignUp ? TEXT.errors.signUpFailed : TEXT.errors.signInFailed)
        );
        return;
      }

      router.push(safeRedirectPath);
      router.refresh();
    } catch {
      setFormError(TEXT.errors.unexpected);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSocialSignIn(provider: SocialProviderId): Promise<void> {
    setFormError(null);
    setPendingSocial(provider);

    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: safeRedirectPath,
      });

      if (result.error) {
        setFormError(result.error.message ?? TEXT.errors.socialFailed);
      }
    } catch {
      setFormError(TEXT.errors.socialFailed);
    } finally {
      setPendingSocial(null);
    }
  }

  return (
    <Card
      as="section"
      variant="stage"
      padding="lg"
      className="flex w-full max-w-md flex-col gap-6"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge
            variant="accent"
            size="sm"
            icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {TEXT.eyebrow}
          </Badge>
          <StageThemePicker size="sm" />
        </div>

        <Badge
          variant="gold"
          size="md"
          icon={<Coins className="h-4 w-4" aria-hidden="true" />}
          className="w-fit"
        >
          {TEXT.starterCreditsBadge}
        </Badge>

        <div className="flex flex-col gap-1">
          <h1 className="font-[family-name:var(--pf-font-display)] text-2xl font-black tracking-tight text-[var(--pf-ink)]">
            {TEXT.heading}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--pf-muted)]">
            {TEXT.subtitle}
          </p>
        </div>
      </div>

      <Tabs
        items={AUTH_TAB_ITEMS}
        value={activeTab}
        onValueChange={handleTabChange}
        ariaLabel={TEXT.tabsAriaLabel}
        isFullWidth
      />

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--pf-radius)] border border-[color:var(--pf-danger)] bg-[var(--pf-surface)] px-3 py-2.5 text-sm font-medium text-[var(--pf-danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {isSignUp ? (
          <Input
            name="name"
            type="text"
            autoComplete="name"
            label={TEXT.fields.nameLabel}
            placeholder={TEXT.fields.namePlaceholder}
            value={name}
            onChange={(event) => setName(event.target.value)}
            errorMessage={fieldErrors.name}
            disabled={isBusy}
            required
          />
        ) : null}

        <Input
          name="email"
          type="email"
          autoComplete="email"
          label={TEXT.fields.emailLabel}
          placeholder={TEXT.fields.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          errorMessage={fieldErrors.email}
          disabled={isBusy}
          required
        />

        <Input
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          label={TEXT.fields.passwordLabel}
          placeholder={TEXT.fields.passwordPlaceholder}
          helperText={isSignUp ? TEXT.fields.passwordHelper : undefined}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          errorMessage={fieldErrors.password}
          leftAddon={<Lock className="h-4 w-4" aria-hidden="true" />}
          disabled={isBusy}
          required
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSubmitting}
          loadingText={
            isSignUp ? TEXT.submit.signUpLoading : TEXT.submit.signInLoading
          }
          disabled={isBusy}
          className="mt-1 w-full"
        >
          {isSignUp ? TEXT.submit.signUp : TEXT.submit.signIn}
        </Button>
      </form>

      {enabledSocialProviders.length > 0 ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 text-xs font-semibold text-[var(--pf-muted)]">
            <span className="h-px flex-1 bg-[var(--pf-border-color)]" />
            <span>{TEXT.socialDivider}</span>
            <span className="h-px flex-1 bg-[var(--pf-border-color)]" />
          </div>

          <div className="flex flex-col gap-2">
            {enabledSocialProviders.map((provider) => {
              const label = TEXT.socialProviders[provider];
              return (
                <Button
                  key={provider}
                  type="button"
                  variant="secondary"
                  size="md"
                  isLoading={pendingSocial === provider}
                  loadingText={TEXT.socialLoading(label)}
                  disabled={isBusy}
                  onClick={() => handleSocialSignIn(provider)}
                  className="w-full"
                >
                  {TEXT.socialButton(label)}
                </Button>
              );
            })}
          </div>
        </div>
      ) : null}

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--pf-muted)]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{TEXT.footerNote}</span>
      </p>
    </Card>
  );
}
