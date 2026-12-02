import { useEffect } from 'react';
import { prepareExhibition } from './prepareExhibition';
import { LanguageProvider } from './i18n/LanguageContext';
import { ExhibitChapter } from './components/ExhibitChapter';
import { Header } from './components/Header';
import { SceneArrival } from './components/SceneArrival';
import { SceneAnatomy } from './components/SceneAnatomy';
import { SceneContrastBCH } from './components/SceneContrastBCH';
import { SceneTemporal } from './components/SceneTemporal';
import { SceneChannel } from './components/SceneChannel';
import { SceneXorRepair } from './components/SceneXorRepair';
import { ScenePlayground } from './components/ScenePlayground';
import { SceneEvidence } from './components/SceneEvidence';
import { SceneVideo } from './components/SceneVideo';
import { SceneLicensing } from './components/SceneLicensing';
import { SceneClosing } from './components/SceneClosing';

export default function App() {
  useEffect(() => { void prepareExhibition(); }, []);

  return (
    <LanguageProvider>
      <div className="optical-exhibition min-h-screen">
        <Header />
        <main>
          <SceneArrival />
          <ExhibitChapter chapter="signal">
            <SceneAnatomy />
            <SceneContrastBCH />
            <SceneTemporal />
          </ExhibitChapter>
          <ExhibitChapter chapter="recovery">
            <SceneChannel />
            <SceneXorRepair />
          </ExhibitChapter>
          <ScenePlayground />
          <ExhibitChapter chapter="records">
            <SceneEvidence />
            <SceneVideo />
            <SceneLicensing />
          </ExhibitChapter>
        </main>
        <SceneClosing />
      </div>
    </LanguageProvider>
  );
}
