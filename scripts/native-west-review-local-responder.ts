import { nativeWestReviewAsset, nativeWestReviewSelection, verifyNativeWestReviewFullBody } from '../src/utils/nativeWestReview';

/** Pure local-only response adapter for an eventual QA request interceptor.
 * The caller uses the authorized local GLB file, not a deployed asset or external transfer.
 * All unrelated requests return undefined (caller leaves them alone).
 */
export async function createNativeWestLocalResponder(origin:string, bytes:ArrayBuffer) {
  if(nativeWestReviewSelection({origin,search:'?nativeWestReview=1'})!=='review')throw Error('Local QA origin required');
  await verifyNativeWestReviewFullBody(bytes);
  // Snapshot verified bytes so mutation by a caller cannot alter a later SDK response.
  const body=bytes.slice(0),url=new URL(nativeWestReviewAsset.path,origin).href;
  const common={'Content-Type':'model/gltf-binary','Accept-Ranges':'bytes','Cache-Control':'no-store, no-transform'};
  return (request:{url:string;method:string;range?:string|null}):Response|undefined=>{
    if(request.url!==url)return undefined;
    if(request.method!=='GET')return new Response(null,{status:405});
    if(request.range==null)return new Response(body.slice(0),{status:200,headers:{...common,'Content-Length':String(body.byteLength)}});
    const range=/^bytes=(\d+)-(\d*)$/.exec(request.range);
    const start=range?Number(range[1]):NaN, end=range&&range[2]!==''?Number(range[2]):body.byteLength-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=body.byteLength||end<start)
      return new Response(null,{status:416,headers:{...common,'Content-Range':`bytes */${body.byteLength}`}});
    const last=Math.min(end,body.byteLength-1),part=body.slice(start,last+1);
    return new Response(part,{status:206,headers:{...common,'Content-Length':String(part.byteLength),'Content-Range':`bytes ${start}-${last}/${body.byteLength}`}});
  };
}
