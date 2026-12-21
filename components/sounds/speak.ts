// onEnd runs once speech finishes, fails, or can't start at all. Some
// browsers never report the end of speech, so it also runs after a generous
// estimate of how long the text takes to say.
// Returns false when the browser has no speech synthesis.
export function speakWord(word: string, rate = 0.8, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return false;
  }

  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  utterance.rate = rate;
  if (onEnd) {
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      window.clearTimeout(watchdog);
      onEnd();
    };
    const watchdog = window.setTimeout(
      finish,
      3000 + (word.length * 150) / rate,
    );
    utterance.onend = finish;
    utterance.onerror = finish;
  }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return true;
}
