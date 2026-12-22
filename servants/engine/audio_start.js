'use strict';
// Acquire at most one silent device before parsing the large inline art.
// Nothing is connected, scheduled or resumed here. Some browsers only
// permit construction during input, so the ordinary gesture path remains.
let pendingAudioContext = null;
if (window.AudioContext?.prototype.suspend && window.AudioContext.prototype.resume) {
  try {
    const device = new AudioContext();
    pendingAudioContext = device;
    device.suspend().catch(() => {
      if (pendingAudioContext === device) {
        pendingAudioContext = null;
        device.close().catch(() => {});
      }
    });
  } catch {
    pendingAudioContext?.close?.();
    pendingAudioContext = null;
  }
}
