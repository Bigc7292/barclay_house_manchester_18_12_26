/** A saved history pose outranks preset/route camera framing. Without one,
 * a selected destination owns its ordinary route frame; otherwise use preset.
 */
export function resolveMapHistoryCamera<T>(saved:T|undefined,hasRoute:boolean,preset:T):
  {kind:'saved'|'preset';camera:T}|{kind:'route'} {
  if(saved)return {kind:'saved',camera:saved};
  if(hasRoute)return {kind:'route'};
  return {kind:'preset',camera:preset};
}
