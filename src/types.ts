export type CategoryId = 'needs' | 'people' | 'feelings' | 'pain' | 'activities' | 'emergency';
export type InputMode = 'touch' | 'gaze';

export interface CommunicationButton {
  id: string;
  label: string;
  speech: string;
  emoji: string;
  category: CategoryId;
  color?: string;
  requiresConfirmation?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  language: string;
  voiceName?: string;
  rate: number;
  pitch: number;
  volume: number;
  dwellMs: number;
  textScale: number;
  highContrast: boolean;
  reducedMotion: boolean;
  buttons: CommunicationButton[];
}

export interface AppPreferences {
  activeProfileId: string;
  inputMode: InputMode;
  confirmMessages: boolean;
  caregiverPin: string;
  privacyMode: boolean;
}

export const categories: Array<{ id: CategoryId; label: string; emoji: string }> = [
  { id: 'needs', label: 'Needs', emoji: '🧡' },
  { id: 'people', label: 'People', emoji: '👋' },
  { id: 'feelings', label: 'Feelings', emoji: '💛' },
  { id: 'pain', label: 'Health', emoji: '🩺' },
  { id: 'activities', label: 'Activities', emoji: '🎵' },
  { id: 'emergency', label: 'Emergency', emoji: '🆘' },
];

export const defaultButtons: CommunicationButton[] = [
  { id: 'water', label: 'I want water', speech: 'I want water.', emoji: '💧', category: 'needs', color: 'blue' },
  { id: 'food', label: 'I am hungry', speech: 'I am hungry.', emoji: '🍎', category: 'needs', color: 'orange' },
  { id: 'bathroom', label: 'Bathroom', speech: 'I need the bathroom.', emoji: '🚻', category: 'needs', color: 'teal' },
  { id: 'break', label: 'I need a break', speech: 'I need a break.', emoji: '🌿', category: 'needs', color: 'green' },
  { id: 'mother', label: 'I want my mother', speech: 'I want my mother.', emoji: '🤍', category: 'people', color: 'rose' },
  { id: 'caregiver', label: 'Please come here', speech: 'Please come here.', emoji: '🫶', category: 'people', color: 'purple' },
  { id: 'happy', label: 'I feel happy', speech: 'I feel happy.', emoji: '😊', category: 'feelings', color: 'yellow' },
  { id: 'sad', label: 'I feel sad', speech: 'I feel sad.', emoji: '😢', category: 'feelings', color: 'indigo' },
  { id: 'pain', label: 'I am in pain', speech: 'I am in pain.', emoji: '⚠️', category: 'pain', color: 'red' },
  { id: 'sick', label: 'I feel sick', speech: 'I feel sick.', emoji: '🤢', category: 'pain', color: 'red' },
  { id: 'music', label: 'I want music', speech: 'I want music.', emoji: '🎶', category: 'activities', color: 'pink' },
  { id: 'outside', label: 'I want to go outside', speech: 'I want to go outside.', emoji: '🌳', category: 'activities', color: 'green' },
  { id: 'unsafe', label: 'I feel unsafe', speech: 'I feel unsafe.', emoji: '🛡️', category: 'emergency', color: 'red', requiresConfirmation: true },
  { id: 'help', label: 'I need help', speech: 'I need help. Please come here.', emoji: '🆘', category: 'emergency', color: 'red', requiresConfirmation: true },
];

export const defaultProfile: UserProfile = {
  id: 'main',
  name: 'My communication',
  language: 'en-US',
  rate: 0.95,
  pitch: 1,
  volume: 1,
  dwellMs: 1100,
  textScale: 1,
  highContrast: false,
  reducedMotion: false,
  buttons: defaultButtons,
};

export const defaultPreferences: AppPreferences = {
  activeProfileId: defaultProfile.id,
  inputMode: 'touch',
  confirmMessages: true,
  caregiverPin: '1234',
  privacyMode: true,
};
