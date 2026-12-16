// Browser globals missing from TypeScript's DOM lib.

interface Window {
  /** Older Safari exposes AudioContext only under this prefixed name. */
  webkitAudioContext?: typeof AudioContext;
}
