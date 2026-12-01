import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CommunicationButton } from './components/CommunicationButton';
import { GazeController } from './components/GazeController';
import { speak } from './speech';
import { exportBackup, importBackup, loadPreferences, loadProfiles, savePreferences, saveProfiles } from './storage';
import { AppPreferences, categories, CommunicationButton as ButtonType, defaultButtons, defaultProfile, UserProfile } from './types';

type View = 'communicate' | 'settings';

function App() {
  const [profiles, setProfiles] = useState<UserProfile[]>(loadProfiles);
  const [preferences, setPreferences] = useState<AppPreferences>(loadPreferences);
  const [view, setView] = useState<View>('communicate');
  const [category, setCategory] = useState(categories[0].id);
  const [pending, setPending] = useState<ButtonType | null>(null);
  const [lastSpoken, setLastSpoken] = useState('Nothing spoken yet');
  const [status, setStatus] = useState('Ready to communicate');
  const [gazeTarget, setGazeTarget] = useState<string | null>(null);
  const [gazePoint, setGazePoint] = useState<{ x: number; y: number } | null>(null);
  const [settingsUnlocked, setSettingsUnlocked] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [phraseOpen, setPhraseOpen] = useState(false);
  const [phraseLabel, setPhraseLabel] = useState('');
  const [phraseSpeech, setPhraseSpeech] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profile = profiles.find((item) => item.id === preferences.activeProfileId) ?? profiles[0] ?? defaultProfile;
  const visibleButtons = useMemo(() => profile.buttons.filter((button) => button.category === category), [profile.buttons, category]);

  useEffect(() => saveProfiles(profiles), [profiles]);
  useEffect(() => savePreferences(preferences), [preferences]);

  const updateProfile = (changes: Partial<UserProfile>) => {
    setProfiles((items) => items.map((item) => item.id === profile.id ? { ...item, ...changes } : item));
  };

  const activateButton = (button: ButtonType) => {
    if (preferences.confirmMessages || button.requiresConfirmation) setPending(button);
    else finishSpeak(button);
  };

  const finishSpeak = (button: ButtonType) => {
    const didSpeak = speak(button.speech, profile);
    setLastSpoken(button.speech);
    setStatus(didSpeak ? `Spoke: ${button.speech}` : 'Speech is not available in this browser');
    setPending(null);
  };

  const emergency = () => {
    const button = profile.buttons.find((item) => item.id === 'help') ?? defaultButtons.find((item) => item.id === 'help')!;
    setPending(button);
  };

  const handleGazePoint = useCallback((point: { x: number; y: number } | null) => {
    setGazePoint(point);
    if (!point || preferences.inputMode !== 'gaze') return;
    const element = document.elementFromPoint(point.x * window.innerWidth, point.y * window.innerHeight) as HTMLElement | null;
    const target = element?.closest('[data-gaze-target="true"]') as HTMLElement | null;
    setGazeTarget(target?.dataset.buttonId ?? null);
  }, [preferences.inputMode]);

  const updatePreferences = (changes: Partial<AppPreferences>) => setPreferences((current) => ({ ...current, ...changes }));

  const goSettings = () => {
    if (settingsUnlocked) setView('settings');
    else { setPinInput(''); setPinError(''); setPinOpen(true); }
  };

  const submitPin = () => {
    if (pinInput === preferences.caregiverPin) {
      setSettingsUnlocked(true);
      setPinOpen(false);
      setView('settings');
    } else setPinError('That PIN is not correct.');
  };

  const addPhrase = () => {
    setPhraseLabel('');
    setPhraseSpeech('');
    setPhraseOpen(true);
  };

  const submitPhrase = () => {
    const label = phraseLabel.trim();
    if (!label) return;
    const newButton: ButtonType = { id: `custom-${Date.now()}`, label, speech: phraseSpeech.trim() || `${label}.`, emoji: '💬', category };
    updateProfile({ buttons: [...profile.buttons, newButton] });
    setPhraseOpen(false);
  };

  const removeButton = (id: string) => updateProfile({ buttons: profile.buttons.filter((button) => button.id !== id) });

  const downloadBackup = () => {
    const blob = new Blob([exportBackup(profiles, preferences)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rett-voice-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Backup downloaded');
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = importBackup(await file.text());
      setProfiles(imported.profiles);
      setPreferences(imported.preferences);
      setBackupMessage('Backup restored');
    } catch {
      setBackupMessage('That backup file could not be restored');
    }
    event.target.value = '';
  };

  const resetProfile = () => setResetOpen(true);

  return (
    <main className={`app-shell ${profile.highContrast ? 'high-contrast' : ''} ${profile.reducedMotion ? 'reduced-motion' : ''}`} style={{ ['--text-scale' as string]: profile.textScale }}>
      <header className="app-header">
        <div className="brand"><div className="brand-mark" aria-hidden="true">◉</div><div><h1>Rett Voice</h1><p>My words, my way</p></div></div>
        <div className="header-actions">
          <span className="offline-badge"><span className="status-dot" /> Works offline</span>
          <button className="icon-button" type="button" onClick={goSettings} aria-label="Open caregiver settings">⚙️</button>
        </div>
      </header>

      {view === 'communicate' ? (
        <>
          <section className="welcome-row">
            <div><p className="eyebrow">{profile.name}</p><h2>What would you like to say?</h2><p className="support-text">Look at a phrase, or tap it. You are in control.</p></div>
            <div className="profile-pill"><span className="avatar">{profile.name.slice(0, 1).toUpperCase()}</span><span>{profile.name}</span></div>
          </section>

          <section className="control-strip" aria-label="Communication controls">
            <button className={`mode-toggle ${preferences.inputMode === 'gaze' ? 'active' : ''}`} type="button" onClick={() => updatePreferences({ inputMode: preferences.inputMode === 'gaze' ? 'touch' : 'gaze' })}>
              {preferences.inputMode === 'gaze' ? '👁️ Eye gaze on' : '👆 Tap mode'}
            </button>
            <span className="live-status"><span className="status-dot" /> {status}</span>
            <button className="last-spoken" type="button" onClick={() => speak(lastSpoken, profile)} aria-label="Replay last message">🔊 Replay: {lastSpoken}</button>
          </section>

          <GazeController enabled={preferences.inputMode === 'gaze'} onPoint={handleGazePoint} onStatus={setStatus} />
          {gazePoint && preferences.inputMode === 'gaze' && <span className="gaze-cursor" style={{ left: `${gazePoint.x * 100}%`, top: `${gazePoint.y * 100}%` }} aria-hidden="true" />}

          <nav className="category-nav" aria-label="Message categories">
            {categories.map((item) => <button className={category === item.id ? 'selected' : ''} type="button" key={item.id} onClick={() => setCategory(item.id)}><span>{item.emoji}</span>{item.label}</button>)}
          </nav>

          <section className="message-grid" aria-label={`${category} messages`}>
            {visibleButtons.map((button) => <CommunicationButton key={button.id} button={button} dwellMs={profile.dwellMs} gazeMode={preferences.inputMode === 'gaze'} textScale={profile.textScale} reducedMotion={profile.reducedMotion} onActivate={activateButton} onTargetChange={setGazeTarget} />)}
            {!visibleButtons.length && <div className="empty-state"><span>💬</span><p>No phrases here yet.</p><button type="button" onClick={goSettings}>Ask a caregiver to add one</button></div>}
          </section>

          <section className="quick-actions">
            <button type="button" onClick={() => activateButton({ id: 'yes', label: 'Yes', speech: 'Yes.', emoji: '✅', category: 'needs', color: 'green' })}>✅ Yes</button>
            <button type="button" onClick={() => activateButton({ id: 'no', label: 'No', speech: 'No.', emoji: '❌', category: 'needs', color: 'red' })}>❌ No</button>
            <button type="button" onClick={() => speak('I am still thinking.', profile)}>⏳ Give me a moment</button>
            <button className="emergency-action" type="button" onClick={emergency}>🆘 Emergency help</button>
          </section>

          <footer className="app-footer"><span>Selected: <strong>{gazeTarget ? profile.buttons.find((item) => item.id === gazeTarget)?.label : 'None'}</strong></span><span>Communication is always available offline</span></footer>
        </>
      ) : (
        <SettingsView profile={profile} profiles={profiles} preferences={preferences} backupMessage={backupMessage} onBack={() => setView('communicate')} onProfileChange={(id) => updatePreferences({ activeProfileId: id })} onUpdateProfile={updateProfile} onUpdatePreferences={updatePreferences} onAddPhrase={addPhrase} onRemoveButton={removeButton} onDownload={downloadBackup} onImport={() => fileInputRef.current?.click()} onReset={resetProfile} />
      )}

      <input ref={fileInputRef} className="visually-hidden" type="file" accept="application/json" onChange={handleImport} />
      {pending && <div className="modal-backdrop" role="presentation"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><span className="modal-emoji">{pending.emoji}</span><h2 id="confirm-title">Speak this message?</h2><p>“{pending.speech}”</p><div className="modal-actions"><button type="button" onClick={() => setPending(null)}>Cancel</button><button className="primary-button" type="button" onClick={() => finishSpeak(pending)}>🔊 Speak</button></div></div></div>}
      {pinOpen && <div className="modal-backdrop"><div className="confirm-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="pin-title"><span className="modal-emoji">🔒</span><h2 id="pin-title">Caregiver settings</h2><p>Enter the caregiver PIN to continue.</p><input autoFocus type="password" inputMode="numeric" value={pinInput} onChange={(event) => setPinInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') submitPin(); }} aria-label="Caregiver PIN" />{pinError && <p className="error-message">{pinError}</p>}<div className="modal-actions"><button type="button" onClick={() => setPinOpen(false)}>Cancel</button><button className="primary-button" type="button" onClick={submitPin}>Unlock</button></div></div></div>}
      {phraseOpen && <div className="modal-backdrop"><div className="confirm-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="phrase-title"><span className="modal-emoji">💬</span><h2 id="phrase-title">Add a phrase</h2><label>Button label<input autoFocus value={phraseLabel} onChange={(event) => setPhraseLabel(event.target.value)} /></label><label>What should the device say?<input value={phraseSpeech} onChange={(event) => setPhraseSpeech(event.target.value)} placeholder="Optional" /></label><div className="modal-actions"><button type="button" onClick={() => setPhraseOpen(false)}>Cancel</button><button className="primary-button" type="button" onClick={submitPhrase}>Add phrase</button></div></div></div>}
      {resetOpen && <div className="modal-backdrop"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title"><span className="modal-emoji">↺</span><h2 id="reset-title">Reset starter phrases?</h2><p>Your custom phrases will be removed from this profile.</p><div className="modal-actions"><button type="button" onClick={() => setResetOpen(false)}>Cancel</button><button className="primary-button" type="button" onClick={() => { updateProfile({ buttons: defaultButtons }); setResetOpen(false); }}>Reset</button></div></div></div>}
    </main>
  );
}

interface SettingsProps {
  profile: UserProfile;
  profiles: UserProfile[];
  preferences: AppPreferences;
  backupMessage: string;
  onBack: () => void;
  onProfileChange: (id: string) => void;
  onUpdateProfile: (changes: Partial<UserProfile>) => void;
  onUpdatePreferences: (changes: Partial<AppPreferences>) => void;
  onAddPhrase: () => void;
  onRemoveButton: (id: string) => void;
  onDownload: () => void;
  onImport: () => void;
  onReset: () => void;
}

function SettingsView({ profile, profiles, preferences, backupMessage, onBack, onProfileChange, onUpdateProfile, onUpdatePreferences, onAddPhrase, onRemoveButton, onDownload, onImport, onReset }: SettingsProps) {
  const voices = 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
  return <section className="settings-view">
    <div className="settings-heading"><button className="back-button" type="button" onClick={onBack}>← Communication</button><div><p className="eyebrow">Caregiver settings</p><h2>Make this system fit the person</h2></div></div>
    <div className="settings-grid">
      <section className="settings-card"><h3>Profile</h3><label>Active profile<select value={profile.id} onChange={(event) => onProfileChange(event.target.value)}>{profiles.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Profile name<input value={profile.name} onChange={(event) => onUpdateProfile({ name: event.target.value })} /></label><label>Language<input value={profile.language} onChange={(event) => onUpdateProfile({ language: event.target.value })} placeholder="en-US" /></label></section>
      <section className="settings-card"><h3>Voice</h3><label>Voice<select value={profile.voiceName ?? ''} onChange={(event) => onUpdateProfile({ voiceName: event.target.value || undefined })}><option value="">Browser default</option>{voices.map((voice) => <option key={voice.name} value={voice.name}>{voice.name}</option>)}</select></label><label>Speaking speed <output>{profile.rate.toFixed(2)}×</output><input type="range" min="0.5" max="1.5" step="0.05" value={profile.rate} onChange={(event) => onUpdateProfile({ rate: Number(event.target.value) })} /></label><label>Volume <output>{Math.round(profile.volume * 100)}%</output><input type="range" min="0.2" max="1" step="0.05" value={profile.volume} onChange={(event) => onUpdateProfile({ volume: Number(event.target.value) })} /></label></section>
      <section className="settings-card"><h3>Access</h3><label className="switch-row">Input mode<select value={preferences.inputMode} onChange={(event) => onUpdatePreferences({ inputMode: event.target.value as AppPreferences['inputMode'] })}><option value="touch">Touch / mouse</option><option value="gaze">Experimental eye gaze</option></select></label><label>Dwell time <output>{profile.dwellMs} ms</output><input type="range" min="500" max="3000" step="100" value={profile.dwellMs} onChange={(event) => onUpdateProfile({ dwellMs: Number(event.target.value) })} /></label><label>Button size <output>{Math.round(profile.textScale * 100)}%</output><input type="range" min="0.8" max="1.5" step="0.05" value={profile.textScale} onChange={(event) => onUpdateProfile({ textScale: Number(event.target.value) })} /></label><label className="checkbox-row"><input type="checkbox" checked={profile.highContrast} onChange={(event) => onUpdateProfile({ highContrast: event.target.checked })} /> High contrast</label><label className="checkbox-row"><input type="checkbox" checked={profile.reducedMotion} onChange={(event) => onUpdateProfile({ reducedMotion: event.target.checked })} /> Reduce motion</label><label className="checkbox-row"><input type="checkbox" checked={preferences.confirmMessages} onChange={(event) => onUpdatePreferences({ confirmMessages: event.target.checked })} /> Confirm before speaking</label></section>
      <section className="settings-card phrase-card"><div className="card-heading"><div><h3>Phrase library</h3><p>Edit the words that appear on the communication screen.</p></div><button className="primary-button small" type="button" onClick={onAddPhrase}>+ Add phrase</button></div><div className="phrase-list">{profile.buttons.map((button) => <div className="phrase-row" key={button.id}><span className="phrase-icon">{button.emoji}</span><span><strong>{button.label}</strong><small>{button.speech} · {categories.find((item) => item.id === button.category)?.label}</small></span>{button.id !== 'help' && <button type="button" className="delete-button" aria-label={`Remove ${button.label}`} onClick={() => onRemoveButton(button.id)}>×</button>}</div>)}</div><button className="text-button" type="button" onClick={onReset}>Reset phrases to starter set</button></section>
      <section className="settings-card"><h3>Backup & privacy</h3><p className="card-copy">Core communication stays on this device. The camera is only used when experimental eye gaze is enabled.</p><div className="button-stack"><button type="button" onClick={onDownload}>⬇️ Download backup</button><button type="button" onClick={onImport}>⬆️ Restore backup</button></div>{backupMessage && <p className="success-message">{backupMessage}</p>}<label>Caregiver PIN<input type="password" value={preferences.caregiverPin} maxLength={12} onChange={(event) => onUpdatePreferences({ caregiverPin: event.target.value })} /></label><label className="checkbox-row"><input type="checkbox" checked={preferences.privacyMode} onChange={(event) => onUpdatePreferences({ privacyMode: event.target.checked })} /> Privacy mode</label></section>
    </div>
  </section>;
}

export default App;
