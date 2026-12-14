const TEXT = {
  eyebrow: "Live AI Showdown",
  heading: "PromptFight",
  tagline:
    "Three masked frontier models step up to the mic across escalating short-form rounds while an independent fourth model — or you — holds the score paddles.",
} as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-sm font-semibold tracking-wide uppercase">
        {TEXT.eyebrow}
      </p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        {TEXT.heading}
      </h1>
      <p className="max-w-xl text-base leading-relaxed sm:text-lg">
        {TEXT.tagline}
      </p>
    </main>
  );
}
