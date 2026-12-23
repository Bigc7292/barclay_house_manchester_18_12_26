/** Predeclared early-light opportunity and matched input-sequence policy. */
export function classifyEarlyWindow(state, hasRegistered) {
  if(!state?.progress)return 'pending';
  if(state.progress.allTerminal)return 'terminal';
  return hasRegistered(state)?'available':'pending';
}
export function earlyActionPolicy({candidate,exploratory,baselineOutcome}) {
  return candidate&&!exploratory&&baselineOutcome!=='observed'?'match-censored-baseline':'probe-real-window';
}
export function equalObservedEarlySequence(baseline,candidate) {
  const chosen=x=>['tv','lamp'].flatMap(k=>{const a=x?.early?.[k];return a?.outcome==='observed'||a?.executed?[k+':'+a.outcome]:[];});
  return JSON.stringify(chosen(baseline))===JSON.stringify(chosen(candidate));
}
