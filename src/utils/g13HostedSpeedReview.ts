/** Dedicated protected-preview selector. No project settings, secrets or runtime fallback. */
export const G13_REVIEW_BRANCH='review/g13-hosted-slot-exchange-2026-12-24';
const projectId='prj_BjJh30oxlsHsdbzpBmG4Qr9mleb6';
const productionHost='barclayhousemanchestergf.vercel.app';
const excludedHosts=new Set([productionHost,'barclayhousemanchester181226-colin-loaders-projects.vercel.app','barclayhousemanchester181226-git-main-colin-loaders-projects.vercel.app']);
/** Called ONLY by Vite at build time. Embeds the exact system-generated branch host, not an env object. */
export function hostedReviewBuildHost(env:Readonly<Record<string,string|undefined>>):string {
  if(env.VERCEL!=='1'||env.VERCEL_ENV!=='preview'||env.VERCEL_TARGET_ENV!=='preview'||env.VERCEL_PROJECT_ID!==projectId||
    env.VERCEL_PROJECT_NAME!=='barclay_house_manchester_18_12_26'||env.VERCEL_GIT_PROVIDER!=='github'||env.VERCEL_GIT_REPO_OWNER!=='Bigc7292'||
    env.VERCEL_GIT_REPO_SLUG!=='barclay_house_manchester_18_12_26'||env.VERCEL_GIT_COMMIT_REF!==G13_REVIEW_BRANCH||
    !/^[a-f0-9]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA??'')||env.VERCEL_PROJECT_PRODUCTION_URL!==productionHost)return '';
  const host=env.VERCEL_BRANCH_URL??'';
  // Syntax sanity only: exact runtime equality to this build-supplied branch host is mandatory.
  if(!/^barclayhousemanchester181226-git-[a-z0-9][a-z0-9-]*-colin-loaders-projects\.vercel\.app$/.test(host)||excludedHosts.has(host))return '';
  return host;
}
const route={space:'lowergf',unit:'g13',preset:'g13_lounge',walk:'1',model:'project',tod:'noon',g13SpeedReview:'1'} as const;
export function exactHostedG13Entry(href:string,host:string):boolean {
  if(!host||excludedHosts.has(host))return false;
  try {
    const u=new URL(href),authority=href.match(/^https:\/\/([^/?#]+)/)?.[1];
    if((authority!==host&&authority!==host+':443')||u.protocol!=='https:'||u.hostname!==host||u.port!==''||u.username||u.password||u.pathname!=='/'||u.hash)return false;
    const parts=u.search.slice(1).split('&'),seen=new Set<string>();
    if(parts.length!==Object.keys(route).length)return false;
    for(const part of parts){const fields=part.split('=');if(fields.length!==2)return false;const [key,value]=fields;
      // Raw canonical ASCII names and values only; encoded/duplicate/unknown keys fail closed.
      if(seen.has(key)||!Object.hasOwn(route,key)||route[key as keyof typeof route]!==value)return false;seen.add(key);
    }
    return seen.size===Object.keys(route).length;
  }catch{return false;}
}
export interface HostedG13Lease {check:(href:string,semantic:boolean)=>boolean;revoke:()=>void;}
/** One attempt per document, captured BEFORE React canonicalizes query keys. Retains only host+boolean. */
export function createHostedG13EntryGate(){
  let captured=false,initialEligible=false,consumed=false,host='';
  return {
    capture(href:string,allowedHost:string){if(captured)return;captured=true;host=allowedHost;initialEligible=exactHostedG13Entry(href,host);},
    claim(href:string,semantic:boolean):HostedG13Lease|null{
      if(!captured||consumed||!initialEligible)return null;consumed=true;
      if(!semantic||!exactHostedG13Entry(href,host))return null;
      let active=true;
      return {check(next,scope){if(!active||!scope||!exactHostedG13Entry(next,host)){active=false;return false;}return true;},revoke(){active=false;}};
    },
  };
}
declare const __BH_G13_HOSTED_REVIEW_HOST__:string;
const entry=createHostedG13EntryGate();
export function captureHostedG13InitialEntry(href:string){
  const host=typeof __BH_G13_HOSTED_REVIEW_HOST__==='string'?__BH_G13_HOSTED_REVIEW_HOST__:'';
  entry.capture(href,host);
}
export function claimHostedG13Entry(href:string,scope:boolean){return entry.claim(href,scope);}
