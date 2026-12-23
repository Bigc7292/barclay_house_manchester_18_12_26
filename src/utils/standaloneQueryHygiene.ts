export type StandaloneViewer = 'building' | 'lowergf' | 'interior';
/** Standalone post-serialization hygiene only. Never call for the native Maps viewer.
 *  Clone rather than mutate caller-owned URL state; never alter camera, mode state or history policy.
 */
export function standaloneQueryHygiene(input:URLSearchParams,viewer:StandaloneViewer,touring:boolean):URLSearchParams {
  const q=new URLSearchParams(input);
  if(viewer!=='building')q.delete('water');
  if(viewer==='building')for(const key of ['walk','unit','walls','cut','sun'])q.delete(key);
  if(viewer==='interior')for(const key of ['unit','walls'])q.delete(key);
  if(viewer!=='building'&&q.has('walk')&&!['0','1'].includes(q.get('walk')??''))q.delete('walk');
  // Presentation owns the visible mode; copied URLs describe the static current view, not autoplay.
  if(touring)for(const key of ['mode','walls','cut','sun'])q.delete(key);
  return q;
}
