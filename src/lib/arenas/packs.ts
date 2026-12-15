import { ACADEMIA_PACK } from "./packs/academia";
import { COMEDY_PACK } from "./packs/comedy";
import { SPORTS_PACK } from "./packs/sports";
import {
  ARENA_IDS,
  FORMAT_IDS,
  type ArenaFormatConfig,
  type ArenaId,
  type ArenaPackConfig,
  type FormatId,
} from "./types";

export const ARENA_PACKS: Record<ArenaId, ArenaPackConfig> = {
  comedy: COMEDY_PACK,
  sports: SPORTS_PACK,
  academia: ACADEMIA_PACK,
};

export const ARENA_PACK_LIST: readonly ArenaPackConfig[] = ARENA_IDS.map(
  (id) => ARENA_PACKS[id]
);

export const ARENA_FORMATS: Record<FormatId, ArenaFormatConfig> =
  ARENA_PACK_LIST.flatMap((pack) => pack.formats).reduce(
    (acc, format) => {
      acc[format.id] = format;
      return acc;
    },
    {} as Record<FormatId, ArenaFormatConfig>
  );

export function getArenaPack(id: ArenaId): ArenaPackConfig {
  return ARENA_PACKS[id];
}

export function getArenaFormat(formatId: FormatId): ArenaFormatConfig {
  return ARENA_FORMATS[formatId];
}

export function listFormatsForArena(
  arenaId: ArenaId
): readonly ArenaFormatConfig[] {
  return ARENA_PACKS[arenaId].formats;
}

export function isArenaId(value: unknown): value is ArenaId {
  return (
    typeof value === "string" &&
    (ARENA_IDS as readonly string[]).includes(value)
  );
}

export function isFormatId(value: unknown): value is FormatId {
  return (
    typeof value === "string" &&
    (FORMAT_IDS as readonly string[]).includes(value)
  );
}
