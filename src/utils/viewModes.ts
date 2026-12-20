export type Mode = 'explore' | 'professional' | 'presentation';

export function viewModeFor(touring:boolean, professional:boolean): Mode {
  return touring ? 'presentation' : professional ? 'professional' : 'explore';
}
