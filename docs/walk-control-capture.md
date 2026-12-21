# Walk control capture handoff

The Lower Ground and Two Bed viewers share the same pointer-ownership rules. Changing room, switching Walk/Orbit, or losing window focus releases the active joystick and look/turn captures, clears held input, and re-centres the joystick. A release from a cancelled or different turn press cannot stop or trigger a new press. The existing keyboard/accessibility turn path, camera presets and zoom limits stay unchanged.

This change is based on the protected realism preview, not the separate production base. It introduces no assets, visual changes, Maps changes or new permissions. Revert this commit to restore the earlier input handling.
