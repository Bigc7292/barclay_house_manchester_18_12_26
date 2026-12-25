export type TvChannelId = 'off' | 'ambient' | 'canal' | 'weather' | 'music' | 'welcome';

export const TV_CHANNEL_ORDER: readonly TvChannelId[] = ['off', 'ambient', 'canal', 'weather'];

export const TV_CHANNEL_LABELS: Record<TvChannelId, string> = {
  off: 'Off (Standby)',
  music: 'Local audio',
  welcome: 'Welcome',
  ambient: 'Ch 1 · Gallery Warm',
  canal: 'Ch 2 · Rochdale Canal',
  weather: 'Ch 3 · Barclay M1 5NG',
};

export const TV_CHANNEL_SHORT_LABELS: Record<TvChannelId, string> = {
  off: 'Off',
  music: 'Music',
  welcome: 'On',
  ambient: 'Ch 1',
  canal: 'Ch 2',
  weather: 'Ch 3',
};

export function nextTvChannel(current: TvChannelId): TvChannelId {
  const idx = TV_CHANNEL_ORDER.indexOf(current);
  return TV_CHANNEL_ORDER[(idx + 1) % TV_CHANNEL_ORDER.length];
}

export type WindowViewSide = 'canal' | 'street';

/**
 * Resolves the fixed real-world exterior view for a given floor-plan wall or window node
 * from Howard & Seddon Drawing 12,982 / 4001A and Two Bed Apt 02 plan:
 * - North angled facade (`ext_north_canal`, `Window_0`, `Window_2`) faces Rochdale Canal ONLY.
 * - West / East street facades (`ext_west_wall`, `Window_3`) face Whitworth Street / Street ONLY.
 */
export function resolveWindowBackdropSide(windowOrWallId: string): WindowViewSide {
  if (/ext_north_canal|Window_0|Window_2/i.test(windowOrWallId)) {
    return 'canal';
  }
  return 'street';
}

export type InteractivePropKind = 'tv' | 'lamp' | 'curtain';

export function classifyInteractiveUserData(
  userData: Record<string, unknown> | null | undefined
): InteractivePropKind | null {
  if (!userData) return null;

  const explicit = userData.interactiveKind;
  if (explicit === 'tv' || explicit === 'lamp' || explicit === 'curtain') {
    return explicit;
  }

  const assetKey = userData.assetKey;
  if (assetKey === 'tv_display' || assetKey === 'tv_console') {
    return 'tv';
  }
  if (
    assetKey === 'bedside_lamp' ||
    assetKey === 'floor_lamp' ||
    assetKey === 'dining_pendant'
  ) {
    return 'lamp';
  }
  if (assetKey === 'sheer_curtains' || assetKey === 'window_blinds_twobed') {
    return 'curtain';
  }

  return null;
}

export function resolveLowerGfUnitAtX(x: number, activePreset: string): 'g13' | 'g12' | 'g11' | 'all' {
  if (activePreset === 'lgf_all') return 'all';
  if (activePreset.startsWith('g13_')) return 'g13';
  if (activePreset.startsWith('g12_')) return 'g12';
  if (activePreset.startsWith('g11_')) return 'g11';
  if (x < -2.6) return 'g13';
  if (x > 2.6) return 'g11';
  return 'g12';
}
