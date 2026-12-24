import "server-only";
import { registry, type RegistryEntry } from "@/components/library/registry";
import { isDatabaseConfigured, publicClient } from "@/lib/supabase/server";

/** Fields the admin can override per component. */
export interface ComponentOverride {
  slug: string;
  name?: string;
  description?: string;
  hidden?: boolean;
  featured?: boolean;
  order?: number;
}

export type ResolvedEntry = RegistryEntry & {
  hidden: boolean;
  featured: boolean;
  order: number;
};

const TABLE = "component_settings";

interface SettingsRow {
  slug: string;
  name: string | null;
  description: string | null;
  hidden: boolean | null;
  featured: boolean | null;
  sort_order: number | null;
}

/** After a failed read, skip the database for this long so pages don't wait on it. */
const RETRY_AFTER = 60_000;
const TIMEOUT = 2_500;
const state = globalThis as unknown as { __settingsDownUntil?: number };

/** Public read (RLS allows select for the publishable key). */
export async function getOverrides(): Promise<Record<string, ComponentOverride>> {
  if (!isDatabaseConfigured()) return {};
  if ((state.__settingsDownUntil ?? 0) > Date.now()) return {};
  try {
    const { data, error } = await publicClient()
      .from(TABLE)
      .select("slug,name,description,hidden,featured,sort_order")
      .abortSignal(AbortSignal.timeout(TIMEOUT));
    if (error) throw new Error(error.message);
    return Object.fromEntries(
      (data as SettingsRow[]).map((r) => [
        r.slug,
        {
          slug: r.slug,
          name: r.name ?? undefined,
          description: r.description ?? undefined,
          hidden: r.hidden ?? undefined,
          featured: r.featured ?? undefined,
          order: r.sort_order ?? undefined,
        },
      ])
    );
  } catch (error) {
    state.__settingsDownUntil = Date.now() + RETRY_AFTER;
    const cause = error instanceof Error ? ((error.cause as Error | undefined)?.message ?? error.message) : String(error);
    console.warn(`[component-settings] database unreachable (${cause}); using defaults, retrying in ${RETRY_AFTER / 1000}s`);
    return {};
  }
}

/** Registry merged with the saved overrides, sorted. */
export async function getResolvedRegistry({ includeHidden = false } = {}): Promise<ResolvedEntry[]> {
  const overrides = await getOverrides();
  const featuredDefault = new Set(["hold-to-confirm", "receipt-printer", "liquid-glass-logo"]);

  return registry
    .map((entry, index): ResolvedEntry => {
      const o = overrides[entry.slug];
      return {
        ...entry,
        name: o?.name?.trim() || entry.name,
        description: o?.description?.trim() || entry.description,
        hidden: o?.hidden ?? false,
        featured: o?.featured ?? featuredDefault.has(entry.slug),
        order: o?.order ?? index,
      };
    })
    .filter((e) => includeHidden || !e.hidden)
    .sort((a, b) => a.order - b.order);
}
