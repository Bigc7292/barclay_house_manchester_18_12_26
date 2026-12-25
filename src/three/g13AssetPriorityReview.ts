/** Local-only G.13 lounge initial asset-order experiment. No asset, pose, or renderer changes. */
export type AssetLoadPriorityLevel = 0 | 1 | 2 | 3;
export interface AssetLoadPriorityToken {
  level: AssetLoadPriorityLevel;
  active?: () => boolean;
  /** Set only by the queue while a model job is waiting, never while active. */
  waiting?: boolean;
  /** Separate strict single-room review: collect initial registrations before load admission. */
  deferAdmission?: () => boolean;
}

const exactEntry: Record<string, string> = {
  space: 'lowergf', unit: 'g13', preset: 'g13_lounge', walk: '1',
  mode: 'pro', tod: 'noon', model: 'project', g13AssetPriorityReview: '1',
};

/** Fail closed: no hosted invocation, duplicate/encoded/extra/conflicting query or other entry. */
export function g13AssetPriorityReviewRequested(href: string): boolean {
  try {
    const url = new URL(href);
    if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname) ||
        url.pathname !== '/' || url.username || url.password || url.hash) return false;
    const raw = url.search.slice(1).split('&');
    const expected = Object.entries(exactEntry).map(([key, value]) => `${key}=${value}`);
    return raw.length === expected.length && expected.every((entry) => raw.filter((part) => part === entry).length === 1);
  } catch {
    return false;
  }
}

const visibleG13Labels = new Set(['g13_living', 'G.13 Kitchen', 'G.13 Dining', 'G.13 Lounge']);

/** Only the documented G.13 slot/room IDs get priority. Others keep the original order. */
export function g13FurnishingPriority(
  active: (() => boolean) | undefined, slotId: string, roomLabel: string
): AssetLoadPriorityToken | undefined {
  if (!active || !slotId.startsWith('g13_')) return undefined;
  return { level: visibleG13Labels.has(roomLabel) ? 2 : 1, active };
}

/** Resolve dynamically; changing route/mode/unmount restores FIFO for pending jobs. */
export function effectiveAssetLoadPriority(token: AssetLoadPriorityToken | undefined): AssetLoadPriorityLevel {
  if (!token?.active || token.level === 0) return 0;
  try { return token.active() ? token.level : 0; } catch { return 0; }
}

export function effectiveAssetAdmission(token:AssetLoadPriorityToken|undefined):boolean {
 if(!token?.deferAdmission)return false;
 try{return token.deferAdmission();}catch{return false;}
}

/** Single-flight shared asset: only increase its waiting token; don't restart active loads. */
export function promoteAssetLoadPriority(current: AssetLoadPriorityToken, candidate: AssetLoadPriorityToken | undefined): void {
  if(current.waiting&&candidate&&effectiveAssetAdmission(candidate)&&!effectiveAssetAdmission(current))current.deferAdmission=candidate.deferAdmission;
  if (current.waiting && candidate && effectiveAssetLoadPriority(candidate) > effectiveAssetLoadPriority(current)) {
    current.level = candidate.level;
    current.active = candidate.active;
  }
}

/** Stable priority among WAITING tasks, strict original FIFO whenever no opt-in is active. */
export function takeNextAssetJob<T extends { priority?: AssetLoadPriorityToken }>(jobs: T[]): T | undefined {
  let selected = 0;
  let highest: AssetLoadPriorityLevel = 0;
  for (let i = 0; i < jobs.length; i++) {
    const level = effectiveAssetLoadPriority(jobs[i].priority);
    if (level > highest) { highest = level; selected = i; }
    if (highest === 3) break;
  }
  return selected === 0 ? jobs.shift() : jobs.splice(selected, 1)[0];
}
