import { hostMatches, visitKey } from "./url";
import type { TriggerContext, TriggerWhen } from "./types";

export function matchesWhen(when: TriggerWhen, ctx: TriggerContext): boolean {
  if (when.raw !== undefined) {
    if (typeof when.raw === "string") {
      if (ctx.raw.trim() !== when.raw) return false;
    } else if (!when.raw.test(ctx.raw)) {
      return false;
    }
  }
  if (when.scheme !== undefined && ctx.url?.scheme !== when.scheme) return false;
  if (when.host !== undefined) {
    const host = ctx.url?.host ?? "";
    if (!hostMatches(host, when.host)) return false;
  }
  if (when.path !== undefined && !when.path.test(ctx.url?.path ?? "")) return false;
  if (when.visitsAtLeast !== undefined) {
    const key = ctx.url ? visitKey(ctx.url) : "raw:" + ctx.raw;
    if ((ctx.visits[key] ?? 0) < when.visitsAtLeast) return false;
  }
  if (when.hasFlag !== undefined && !ctx.flags[when.hasFlag]) return false;
  if (when.missingFlag !== undefined && ctx.flags[when.missingFlag]) return false;
  if (when.typed !== undefined && !when.typed.test(ctx.typed)) return false;
  if (when.idleMs !== undefined && ctx.idleMs < when.idleMs) return false;
  if (when.beatAtLeast !== undefined && ctx.beat < when.beatAtLeast) return false;
  return true;
}
