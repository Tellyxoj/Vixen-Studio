import { useCallback, useEffect, useState } from 'react';
import { CharacterCreator } from './components/CharacterCreator';
import { HomePage } from './components/HomePage';
import { AssetGuideModal, DisclaimerModal, UpgradeModal } from './components/Modals';
import { ScenePlayer } from './components/ScenePlayer';
import { TopNav } from './components/TopNav';
import { CharacterConfig, PageRoute, StudioProgress } from './types/studio';
import {
  DEFAULT_CHARACTER,
  generateRandomCharacter,
  loadActiveCharacterId,
  loadCharacters,
  loadProgress,
  saveActiveCharacterId,
  saveCharacters,
  saveProgress,
} from './utils/storage';

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [characters, setCharacters] = useState<CharacterConfig[]>(() => loadCharacters());
  const [activeId, setActiveId] = useState<string>(() => loadActiveCharacterId());
  const [progress, setProgress] = useState<StudioProgress>(() => loadProgress());

  const [pendingRoute, setPendingRoute] = useState<PageRoute | null>(null);
  const [disclaimerOpen, setDisclaimerOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [assetGuideOpen, setAssetGuideOpen] = useState(false);

  const activeCharacter =
    characters.find((c) => c.id === activeId) || characters[0] || DEFAULT_CHARACTER;

  useEffect(() => {
    saveCharacters(characters);
  }, [characters]);

  useEffect(() => {
    saveActiveCharacterId(activeId);
  }, [activeId]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleNavigate = (target: PageRoute) => {
    if (target !== 'home' && !progress.disclaimerAccepted) {
      setPendingRoute(target);
      setDisclaimerOpen(true);
      return;
    }
    setRoute(target);
  };

  const handleAcceptDisclaimer = () => {
    setProgress((prev) => ({ ...prev, disclaimerAccepted: true }));
    setDisclaimerOpen(false);
    if (pendingRoute) {
      setRoute(pendingRoute);
      setPendingRoute(null);
    }
  };

  const handleDeclineDisclaimer = () => {
    setDisclaimerOpen(false);
    setPendingRoute(null);
    setRoute('home');
  };

  const handleUpdateCharacter = (updated: CharacterConfig) => {
    setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleCreateNewCharacter = () => {
    const newId = `aura-${Date.now()}`;
    const newIndex = characters.length + 1;
    const created = generateRandomCharacter(newId, `Character ${newIndex}`, progress);
    setCharacters((prev) => [...prev, created]);
    setActiveId(created.id);
  };

  const handleDeleteCharacter = (id: string) => {
    if (characters.length <= 1) return;
    const remaining = characters.filter((c) => c.id !== id);
    setCharacters(remaining);
    if (activeId === id && remaining[0]) {
      setActiveId(remaining[0].id);
    }
  };

  const handleAddXp = useCallback((amount: number) => {
    setProgress((prev) => ({ ...prev, xp: prev.xp + amount }));
  }, []);

  const handleToggleProPreview = () => {
    setProgress((prev) => ({ ...prev, proPreviewEnabled: !prev.proPreviewEnabled }));
  };

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F4F4F7]">
      <TopNav
        activeRoute={route}
        onNavigate={handleNavigate}
        onOpenAssetGuide={() => setAssetGuideOpen(true)}
        onOpenUpgrade={() => setUpgradeOpen(true)}
        progress={progress}
      />

      {route === 'home' && (
        <HomePage
          activeCharacter={activeCharacter}
          progress={progress}
          onNavigate={handleNavigate}
          onOpenAssetGuide={() => setAssetGuideOpen(true)}
          onOpenUpgrade={() => setUpgradeOpen(true)}
          onOpenDisclaimer={() => setDisclaimerOpen(true)}
        />
      )}

      {route === 'creator' && (
        <CharacterCreator
          characters={characters}
          activeCharacter={activeCharacter}
          progress={progress}
          onSelectCharacter={setActiveId}
          onUpdateCharacter={handleUpdateCharacter}
          onCreateNewCharacter={handleCreateNewCharacter}
          onDeleteCharacter={handleDeleteCharacter}
          onGoToScene={() => handleNavigate('scene')}
          onOpenUpgrade={() => setUpgradeOpen(true)}
        />
      )}

      {route === 'scene' && (
        <ScenePlayer
          characters={characters}
          activeCharacter={activeCharacter}
          progress={progress}
          onSelectCharacter={setActiveId}
          onAddXp={handleAddXp}
          onOpenUpgrade={() => setUpgradeOpen(true)}
          onGoToCreator={() => handleNavigate('creator')}
        />
      )}

      <DisclaimerModal
        open={disclaimerOpen}
        onAccept={handleAcceptDisclaimer}
        onDecline={handleDeclineDisclaimer}
      />

      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        progress={progress}
        onToggleProPreview={handleToggleProPreview}
      />

      <AssetGuideModal open={assetGuideOpen} onClose={() => setAssetGuideOpen(false)} />
    </div>
  );
}
