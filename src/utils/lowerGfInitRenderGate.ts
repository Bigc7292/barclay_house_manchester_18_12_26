/** Setup-time callbacks may fire synchronously before the renderer scheduler's lexical bindings exist. */
export function createLowerGfInitRenderGate(isReady: () => boolean, render: () => void): () => void {
  return () => {
    // Do not invoke the late-bound closure at all before readiness. The normal first render is explicit.
    if (isReady()) render();
  };
}
