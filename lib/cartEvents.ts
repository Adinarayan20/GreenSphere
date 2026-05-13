// lib/cartEvents.ts
// tiny in-memory event emitter for cart changes.
// Use emitCartChange() after any change to persisted cart and components that care can subscribe with onCartChange().

type Callback = () => void;
const listeners = new Set<Callback>();

export const onCartChange = (cb: Callback) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const emitCartChange = () => {
  listeners.forEach((cb) => {
    try { cb(); } catch (_) { /* ignore */ }
  });
};
