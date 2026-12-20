import type { ResolvedWalkingRoute, RouteTravelMode } from '../data/barclayGeo';

export function googleRouteFor(
  route: ResolvedWalkingRoute | null, id: string | undefined, mode: RouteTravelMode
) {
  return route?.source === 'google-routes' && route.landmarkId === id &&
    route.travelMode === mode && route.path.length > 1 &&
    Number.isFinite(route.durationMinutes) && Number.isFinite(route.distanceMeters)
    ? route : null;
}
