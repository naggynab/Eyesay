import { UserProfile } from './types';

export function speak(text: string, profile: UserProfile) {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = profile.language;
  utterance.rate = profile.rate;
  utterance.pitch = profile.pitch;
  utterance.volume = profile.volume;
  if (profile.voiceName) {
    const voice = window.speechSynthesis.getVoices().find((item) => item.name === profile.voiceName);
    if (voice) utterance.voice = voice;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}
