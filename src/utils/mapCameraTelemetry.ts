interface StartupActivity {
  guarded: boolean;
  hasNavigation: boolean;
  motionActive?: boolean;
  hasLandmark: boolean;
  flyActive: boolean;
  presetNonce: number;
}

/** Only suppress passive telemetry while the initial project is covered.
 * Explicit camera activity always bypasses this optimization. */
export function deferPassiveStartupTelemetry(activity: StartupActivity) {
  return activity.guarded && !activity.hasNavigation && !activity.motionActive &&
    !activity.hasLandmark && !activity.flyActive && activity.presetNonce === 0;
}

interface CameraTelemetryOptions {
  deferred: boolean;
  schedule: (callback: () => void, delay: number) => number;
  cancel: (handle: number) => void;
  emitStats: () => void;
  capturePose: () => void;
}

/** Preserve normal 120 ms stats throttle/160 ms share-pose debounce, but do
 * not create timers for passive hidden-startup events. A resumed controller
 * publishes the latest valid native state once; it never writes the camera. */
export function createCameraTelemetryQueue({deferred,schedule,cancel,emitStats,capturePose}: CameraTelemetryOptions) {
  let stats: number|null=null, pose: number|null=null, active=true;
  function queue() {
    if (!active || deferred) return;
    if (pose !== null) cancel(pose);
    pose = schedule(()=>{pose=null;if(active)capturePose();},160);
    if (stats === null) stats=schedule(()=>{stats=null;if(active)emitStats();},120);
  }
  return {
    queue,
    initial(resumed: boolean) {
      if (!active || deferred) return;
      emitStats();
      if (resumed) capturePose();
    },
    animationEnd() {
      if (!active || deferred) return;
      if (stats !== null) cancel(stats);
      stats=null;
      emitStats();
      queue();
    },
    dispose() {
      active=false;
      if (stats !== null) cancel(stats);
      if (pose !== null) cancel(pose);
      stats=pose=null;
    },
  };
}
