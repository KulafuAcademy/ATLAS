// Dispatched on window when a pronunciation check starts, so any other check
// on the page (the pair card's steps, the word pop-up) cancels its pending
// countdown and only one microphone session runs at a time.
export const stopPronunciationCheckEvent = "atlas:stop-pronunciation-check";
