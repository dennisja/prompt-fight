"use client";

import { useState } from "react";

import {
  Button,
  Card,
  Dialog,
  Input,
  PillTag,
  Search,
  Tabs,
  Textarea,
  type TabItem,
} from "@/ui";

const TEXT = {
  formsHeading: "Forms, Overlays & Navigation",
  formsSubtitle:
    "Accessible inputs with word counters, toggleable PillTags, Tooltips, modal Dialogs, and keyboard Tabs.",
  inputLabel: "Stage Alias",
  inputHelper: "Displayed beneath your human judge gavel.",
  inputPlaceholder: "Captain Punchline",
  errorInputLabel: "Third-Party Target Check",
  errorInputDefault: "Roast @coworker",
  errorInputMessage: "Self-roasts must stay first-person ('I am a...').",
  textareaLabel: "Self-Roast Prompt",
  textareaHelper: "Keep prompts punchy for rapid-fire 35-word rounds.",
  textareaDefault:
    "I am a product manager who color-codes weekend grocery runs in Jira.",
  quickPicksLabel: "Prompt Quick-Picks",
  dialogTrigger: "Open Stage Rules Dialog",
  dialogTitle: "Backstage House Rules",
  dialogDescription:
    "Three masked models enter; the 4th independent provider judges blind.",
  dialogBody:
    "In Mode 2 you take the Judge's gavel for free—every 3 rounds judged earns +1 Fight Credit.",
  dialogConfirm: "Got It, Let's Brawl",
  tabsAriaLabel: "Arena rules preview",
} as const;

const QUICK_PICK_TAGS = [
  { id: "self-roast", label: "Roast Me" },
  { id: "hot-take", label: "Barbershop Hot-Take" },
  { id: "reviewer-2", label: "Reviewer #2" },
  { id: "eli5", label: "Explain Like I'm 5" },
] as const;

const ARENA_RULE_TABS: readonly TabItem[] = [
  {
    id: "comedy",
    label: "Comedy Club",
    content:
      "35-word cap. Punchlines are scored on specificity, surprise, and callback wit.",
  },
  {
    id: "sports",
    label: "Sports Desk",
    content:
      "40-word cap. Pundits trade escalating hot-takes while defending absurd box-score stats.",
  },
  {
    id: "academia",
    label: "Peer Review",
    content:
      "45-word cap. Tenured Reviewer #2 rewards dry footnotes and surgical methodological burns.",
  },
];

export default function UiFormsOverlaysShowcase() {
  const [selectedTags, setSelectedTags] = useState<string[]>(["self-roast"]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  function toggleTag(tagId: string): void {
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((item) => item !== tagId)
        : [...prev, tagId]
    );
  }

  return (
    <Card
      as="section"
      variant="elevated"
      padding="lg"
      className="flex flex-col gap-6"
    >
      <div>
        <h2 className="font-[family-name:var(--pf-font-display)] text-xl font-bold">
          {TEXT.formsHeading}
        </h2>
        <p className="mt-1 text-sm text-[var(--pf-muted)]">
          {TEXT.formsSubtitle}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={TEXT.inputLabel}
          helperText={TEXT.inputHelper}
          placeholder={TEXT.inputPlaceholder}
          maxWords={5}
          leftAddon={<Search className="h-4 w-4" />}
        />
        <Input
          label={TEXT.errorInputLabel}
          defaultValue={TEXT.errorInputDefault}
          errorMessage={TEXT.errorInputMessage}
        />
      </div>

      <Textarea
        label={TEXT.textareaLabel}
        helperText={TEXT.textareaHelper}
        defaultValue={TEXT.textareaDefault}
        maxWords={35}
        rows={3}
      />

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">{TEXT.quickPicksLabel}</span>
        <div className="flex flex-wrap gap-2">
          {QUICK_PICK_TAGS.map((tag) => (
            <PillTag
              key={tag.id}
              isSelected={selectedTags.includes(tag.id)}
              onSelectedChange={() => toggleTag(tag.id)}
            >
              {tag.label}
            </PillTag>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          items={ARENA_RULE_TABS}
          defaultValue="comedy"
          ariaLabel={TEXT.tabsAriaLabel}
          className="max-w-xl"
        />
        <Button variant="primary" onClick={() => setIsDialogOpen(true)}>
          {TEXT.dialogTrigger}
        </Button>
      </div>

      <Dialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        title={TEXT.dialogTitle}
        description={TEXT.dialogDescription}
        footer={
          <Button variant="primary" onClick={() => setIsDialogOpen(false)}>
            {TEXT.dialogConfirm}
          </Button>
        }
      >
        <p>{TEXT.dialogBody}</p>
      </Dialog>
    </Card>
  );
}
