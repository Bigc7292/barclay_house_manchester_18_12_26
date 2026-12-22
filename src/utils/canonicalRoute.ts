export function useCanonicalExterior(search:string){
 // Exact explicit rollback and malformed/duplicate rollback flags fail to original.
 return !new URLSearchParams(search).has('canonicalOriginal');
}
export function canonicalPoster(search:string){
 return useCanonicalExterior(search)?'/startup/barclay-canonical-front.webp':'/startup/barclay-v4-front.webp';
}
