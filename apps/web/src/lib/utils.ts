import type { ClassValue } from "clsx"
import { clsx } from "clsx"
import { extendTailwindMerge, twMerge as baseTwMerge } from "tailwind-merge"

// cn() merges Tailwind classes, and it must know the utilities a design system's tokens add, or
// tailwind-merge reads them as a text colour / font family and drops one class of a pair
// (cn("text-caption", "text-primary") lost the size). The design system's tokens are CSS variables
// on :root (src/index.css), and tailwind.config.js maps each to a utility: --font-size-<k> to
// text-<k> (numeric and moved stock keys to text-ds-<k>), --font-weight-<k> to font-<k>,
// --line-height-<k> to leading-<k>, --spacing-<k> to p-<k> / p-ds-<n>, --radius(-<k>) to
// rounded(-<k>), --shadow(-<k>) to shadow(-<k>), --border-width-<k> to border-<k>, each also in the
// token's authored casing and kebab form (bodyLarge, body-large). So cn reads those variable names
// from the page's stylesheets and teaches tailwind-merge the real class names, compared without case
// or dashes. It re-checks the stylesheets at most once a second (and rescans only when they changed);
// without a document (SSR, tests) it keeps the static ds- rules below. A tailwind-merge that cannot
// be extended (1.x) would drop design-system classes, so cn then just joins them.

type Merge = (classes: string) => string
type TokenKeys = Record<"size" | "weight" | "leading" | "spacing" | "radius" | "shadow" | "border" | "color", Set<string>>
type StyleSource = { sheets: CSSStyleSheet[]; signature: string }

const isDsScale = (value: string) => /^ds-([0-9]+([.][0-9]+)?|xs|sm|base|md|lg|[0-9]?xl)$/.test(value)
const isDsSpacing = (value: string) => /^ds-[0-9]+([.][0-9]+)?$/.test(value)
// The keys tailwind.config.js may rename to ds-<k>: a numeric key, and a size or radius under a
// stock Tailwind name. No other key has a ds- class.
const hasDsName = (key: string) => /^([0-9]+([.][0-9]+)?|none|xs|sm|base|md|lg|[0-9]?xl|full)$/i.test(key)
const isNumericWeight = (value: string) => /^[1-9]00$/.test(value)
const WEIGHT_NAMES = ["regular", "book", "roman", "demibold", "heavy", "hairline", "ultralight", "ultrabold"]
const PREFIXES: Array<[string, keyof TokenKeys]> = [
  ["--font-size-", "size"],
  ["--font-weight-", "weight"],
  ["--line-height-", "leading"],
  ["--spacing-", "spacing"],
  ["--radius-", "radius"],
  ["--shadow-", "shadow"],
  ["--border-width-", "border"],
]
const RECHECK_MS = 1000

// One spelling for a token key and every alias of it: lowercase, no dashes.
const norm = (value: string) => value.toLowerCase().split("-").join("")

function isTokenRoot(selector: string): boolean {
  return selector.split(",").some(part => {
    const s = part.trim()
    return (
      s === ":root" || s === "html" || s === ".dark" || s === ":root.dark" || s === "html.dark" ||
      s.startsWith("[data-theme") || s.startsWith(":root[data-theme") || s.startsWith("html[data-theme")
    )
  })
}

// A stylesheet that is rewritten in place (a hot-reloaded <style>) becomes a new sheet object, so
// each sheet's identity is part of the change signature.
const sheetIds = new WeakMap<object, number>()
let nextSheetId = 1
function sheetId(sheet: object): number {
  let id = sheetIds.get(sheet)
  if (!id) {
    id = nextSheetId++
    sheetIds.set(sheet, id)
  }
  return id
}

function styleSource(): StyleSource | null {
  if (typeof document === "undefined") return null
  const adopted = (document as Document & { adoptedStyleSheets?: CSSStyleSheet[] }).adoptedStyleSheets || []
  const sheets = [...Array.from(document.styleSheets), ...Array.from(adopted)]
  const parts: string[] = []
  for (const sheet of sheets) {
    let rules = -1
    try {
      rules = sheet.cssRules.length
    } catch {
      // Cross-origin: unreadable, and it holds no tokens.
    }
    parts.push(sheetId(sheet) + ":" + rules + ":" + ((sheet.ownerNode && sheet.ownerNode.textContent) || "").length)
  }
  return { sheets, signature: parts.join(",") }
}

function readTokenKeys(source: StyleSource | null): TokenKeys | null {
  if (!source) return null
  const keys: TokenKeys = {
    size: new Set(), weight: new Set(), leading: new Set(), spacing: new Set(),
    radius: new Set(), shadow: new Set(), border: new Set(), color: new Set(),
  }
  const visit = (rules: CSSRuleList | undefined, depth: number) => {
    if (!rules || depth > 4) return
    for (const rule of Array.from(rules)) {
      const style = (rule as CSSStyleRule).style
      if (style && isTokenRoot((rule as CSSStyleRule).selectorText || "")) {
        for (let i = 0; i < style.length; i++) {
          const prop = style[i]
          if (!prop.startsWith("--")) continue
          const hit = PREFIXES.find(([p]) => prop.startsWith(p))
          if (hit) keys[hit[1]].add(prop.slice(hit[0].length))
          else if (prop === "--radius") keys.radius.add("DEFAULT")
          else if (prop === "--shadow") keys.shadow.add("DEFAULT")
          else keys.color.add(prop.slice(2))
        }
      }
      visit((rule as CSSGroupingRule).cssRules, depth + 1)
    }
  }
  for (const sheet of source.sheets) {
    try {
      visit(sheet.cssRules, 0)
    } catch {
      // A cross-origin stylesheet (a font CDN) cannot be read; it holds no tokens.
    }
  }
  return keys
}

function buildMerge(keys: TokenKeys | null): Merge {
  const colors = new Set(Array.from(keys ? keys.color : []).map(norm))
  // A validator matching a token's class value in any of its spellings, and in its ds- name only
  // when the theme may give it one (hasDsName): a size caption has no text-ds-caption, which is
  // the class of a colour ds-caption. Colours also make text-, shadow- and border- classes, so
  // there (sharesColor) a value a colour also uses is left to tailwind-merge's colour reading;
  // font-, leading-, p- and rounded- classes are never colours.
  const matcher = (set: Set<string> | undefined, alsoDs: boolean, sharesColor = false) => {
    const known = new Set<string>()
    for (const k of Array.from(set || [])) {
      if (k === "DEFAULT") continue
      for (const value of alsoDs && hasDsName(k) ? [norm(k), "ds" + norm(k)] : [norm(k)]) {
        if (!sharesColor || !colors.has(value)) known.add(value)
      }
    }
    return (value: string) => known.has(norm(value))
  }
  const config = {
    extend: {
      theme: { spacing: [matcher(keys?.spacing, true), isDsSpacing] },
      classGroups: {
        "font-size": [{ text: [matcher(keys?.size, true, true), isDsScale] }],
        "font-weight": [{ font: [...WEIGHT_NAMES, matcher(keys?.weight, false), isNumericWeight] }],
        leading: [{ leading: [matcher(keys?.leading, false)] }],
        rounded: [{ rounded: [matcher(keys?.radius, true), ...(keys?.radius.has("DEFAULT") ? ["ds"] : [])] }],
        shadow: [{ shadow: [matcher(keys?.shadow, false, true)] }],
        "border-w": [{ border: [matcher(keys?.border, false, true)] }],
      },
    },
  }
  const join: Merge = (classes: string) => classes
  let merge: Merge
  try {
    merge = extendTailwindMerge(config as unknown as Parameters<typeof extendTailwindMerge>[0]) as Merge
  } catch {
    merge = (classes: string) => baseTwMerge(classes)
  }
  // A tailwind-merge that ignored the extension (1.x) drops a ds size next to a colour, which a
  // plain join never did: then join.
  try {
    return merge("text-ds-14 text-primary") === "text-ds-14 text-primary" ? merge : join
  } catch {
    return join
  }
}

let cached: { signature: string; checkedAt: number; merge: Merge } | null = null

function currentMerge(): Merge {
  const now = Date.now()
  if (cached && now - cached.checkedAt < RECHECK_MS) return cached.merge
  const source = styleSource()
  const signature = source ? source.signature : "none"
  if (cached && cached.signature === signature) {
    cached.checkedAt = now
    return cached.merge
  }
  cached = { signature, checkedAt: now, merge: buildMerge(readTokenKeys(source)) }
  return cached.merge
}

export function cn(...inputs: ClassValue[]) {
  const classes = clsx(inputs)
  try {
    return currentMerge()(classes)
  } catch {
    return classes
  }
}
