import type { ReviewManifest } from './externalFirstReview';

type ManifestModule={default:ReviewManifest};
type ManifestLoader=()=>Promise<ManifestModule>;
type ManifestLoaders={base:ManifestLoader;west:ManifestLoader};

// The base/rollback JSON is deliberately *not* a static import from Exterior.
// The default west manifest already contains its own exact complete masks.
export const loadBaseReviewManifest:ManifestLoader=()=>import('./externalGeometryV3Manifest.json');
export const loadWestReviewManifest:ManifestLoader=()=>import('./westCornerReviewManifest.json');
const defaults:ManifestLoaders={base:loadBaseReviewManifest,west:loadWestReviewManifest};

/** Start only the requested verified package's manifest in parallel with the
 * existing transfers. No review means neither manifest. Failure still reaches
 * the same consumer's existing fallback; never silently switch while pending. */
export function startExteriorReviewManifest(reviewEnabled:boolean,westRequested:boolean,loaders:ManifestLoaders=defaults) {
 return reviewEnabled?(westRequested?loaders.west():loaders.base()):null;
}

