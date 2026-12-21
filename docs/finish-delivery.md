# Finish texture delivery

The desktop and mobile finish tile sets use lossless WebP. All eight packed RGB maps decode pixel-for-pixel identically to the original PNG files retained in commit 48fcd4e. This changes delivery only: scale, colour handling, lighting and the shader are unchanged. Desktop transfer weight falls from 7,479,552 to 4,900,790 bytes; mobile from 1,999,949 to 1,387,308 bytes. This is a byte count, not a frame-rate claim.

The shared furnishing finishing cache retains successful fetches. After a transient visibility or texture error, a later load may retry after 15 seconds; concurrent loads still share one attempt. Existing meshes remain usable with original materials on transport/decode failure.
