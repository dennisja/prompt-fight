export {
  DEFAULT_STAGE_THEME,
  getDefaultStageThemeForArena,
  isStageThemeId,
  STAGE_THEME_IDS,
  STAGE_THEME_LIST,
  STAGE_THEMES,
  type StageArenaDomain,
  type StageThemeIconName,
  type StageThemeId,
  type StageThemeMetadata,
  type StageThemeMetadata as StageThemeMeta,
} from "@/ui/tokens/stage-themes";

export {
  default as StageThemeProvider,
  useStageTheme,
  type StageThemeContextValue,
  type StageThemeProviderProps,
} from "@/ui/providers/stage-theme-provider";

export * from "@/ui/icons";

export {
  default as Badge,
  type BadgeProps,
  type BadgeSize,
  type BadgeVariant,
} from "@/ui/primitives/badge";
export {
  default as Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "@/ui/primitives/button";
export {
  default as Card,
  type CardElement,
  type CardPadding,
  type CardProps,
  type CardVariant,
} from "@/ui/primitives/card";
export {
  default as Dialog,
  type DialogProps,
  type DialogSize,
} from "@/ui/primitives/dialog";
export { default as Input, type InputProps } from "@/ui/primitives/input";
export {
  default as PillTag,
  type PillTagProps,
  type PillTagSize,
} from "@/ui/primitives/pill-tag";
export {
  default as Tabs,
  type TabItem,
  type TabsProps,
} from "@/ui/primitives/tabs";
export {
  default as Textarea,
  type TextareaProps,
} from "@/ui/primitives/textarea";
export {
  default as Tooltip,
  type TooltipProps,
  type TooltipSide,
} from "@/ui/primitives/tooltip";

export {
  default as MascotAvatar,
  isMascotId,
  MASCOT_IDS,
  MASCOT_LIST,
  MASCOTS,
  StagePropSvg,
  type MascotAvatarProps,
  type MascotAvatarSize,
  type MascotId,
  type MascotMetadata,
  type StagePropSize,
  type StagePropSvgProps,
} from "@/ui/stage/mascots";
export {
  default as StageFrame,
  type StageFrameProps,
} from "@/ui/stage/stage-frame";
export {
  default as StageThemePicker,
  type StageThemePickerProps,
  type StageThemePickerSize,
} from "@/ui/stage/stage-theme-picker";
export {
  default as ContestantSlot,
  type ContestantSlotProps,
} from "@/ui/stage/contestant-slot";
export {
  default as SpeechBubble,
  type SpeechBubbleProps,
} from "@/ui/stage/speech-bubble";
export {
  default as ScorePaddle,
  MIC_DROP_SCORE_THRESHOLD,
  type ScorePaddleProps,
  type ScorePaddleSize,
} from "@/ui/stage/score-paddle";
export {
  default as ReactionStamp,
  isReactionStampId,
  REACTION_STAMP_IDS,
  REACTION_STAMP_LIST,
  REACTION_STAMPS,
  type ReactionStampId,
  type ReactionStampMetadata,
  type ReactionStampProps,
  type ReactionStampSize,
  type ReactionStampTone,
} from "@/ui/stage/reaction-stamp";
