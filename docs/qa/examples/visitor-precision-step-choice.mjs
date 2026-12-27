function createPrivatePrecisionStep(onMode) {
    const movement = new Set([
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowLeft',
        'ArrowDown',
        'ArrowRight'
    ]);
    const held = new Set();
    const quarantine = new Set();
    let enabled = false;
    let sizeMM = 10;
    function setMode(next, ordinaryHeld = [], requested = sizeMM) {
        if (requested !== 10 && requested !== 20) throw Error("Unsupported precision step size");
        if (next === enabled && requested === sizeMM) return;
        if (next && !enabled) quarantine.clear();
        for (const code of held)quarantine.add(code);
        held.clear();
        for (const code of ordinaryHeld)if (movement.has(code)) quarantine.add(code);
        enabled = next;
        sizeMM = requested;
        onMode(enabled, sizeMM);
    }
    function down(e, canStep, yaw, attempt) {
        if (!e.isTrusted || !movement.has(e.code)) return null;
        if (quarantine.has(e.code)) return 'quarantined';
        if (!enabled) return null;
        const alreadyHeld = held.size > 0;
        held.add(e.code);
        if (e.repeat) return 'repeat';
        if (alreadyHeld || quarantine.size > 0) return 'latched';
        if (!canStep || !Number.isFinite(yaw)) return 'unavailable';
        if (e.altKey || e.ctrlKey || e.metaKey) return 'modified';
        const step = sizeMM === 10 ? .009999999999 : .019999999999;
        const f = e.code === 'KeyW' || e.code === 'ArrowUp' ? 1 : e.code === 'KeyS' || e.code === 'ArrowDown' ? -1 : 0;
        const s = e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : e.code === 'KeyA' || e.code === 'ArrowLeft' ? -1 : 0;
        const dx = (s * Math.cos(yaw) - f * Math.sin(yaw)) * step;
        const dz = (-s * Math.sin(yaw) - f * Math.cos(yaw)) * step;
        return attempt(dx, dz) ? 'moved' : 'blocked';
    }
    function up(e) {
        if (!e.isTrusted || !movement.has(e.code)) return;
        held.delete(e.code);
        quarantine.delete(e.code);
    }
    return {
        enabled: ()=>enabled,
        size: ()=>sizeMM,
        setMode,
        down,
        up
    };
}

export {createPrivatePrecisionStep};
