/** Public release defaults, with individual =0 rollback and a global safety switch.
 * Existing strict experimental query gates remain unchanged. */
export function releasedInteriorFeature(search:string,key:string):boolean {
  const q = new URLSearchParams(search);
  return !q.has(key) && q.get('interiorRelease') !== '0';
}
export const releasedG13Room = (search:string,key:string,preset:string) =>
  /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset) && releasedInteriorFeature(search,key);
