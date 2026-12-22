export function useCanonicalExterior(search:string){
 // Exact explicit rollback and malformed/duplicate rollback flags fail to original.
 return !new URLSearchParams(search).has('canonicalOriginal');
}
