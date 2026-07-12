import { HashRouter, Routes, Route } from 'react-router-dom';
import { Nav } from './components/Nav';
import { Header } from './components/Header';
import { ScanScreen } from './screens/ScanScreen';
import { PlayersScreen } from './screens/PlayersScreen';
import { PropertiesScreen } from './screens/PropertiesScreen';
import { WheelScreen } from './screens/WheelScreen';
import { SetupScreen } from './screens/SetupScreen';
import { PrintScreen } from './screens/PrintScreen';
import { GameOverScreen } from './screens/GameOverScreen';
import { useGameStore } from './store/gameStore';

function App() {
  const gameOver = useGameStore((s) => s.gameOver);

  return (
    <HashRouter>
      <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-900">
        <Header />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-4 pt-3">
          {gameOver ? (
            <GameOverScreen />
          ) : (
            <Routes>
              <Route path="/" element={<ScanScreen />} />
              <Route path="/players" element={<PlayersScreen />} />
              <Route path="/properties" element={<PropertiesScreen />} />
              <Route path="/wheel" element={<WheelScreen />} />
              <Route path="/setup" element={<SetupScreen />} />
              <Route path="/print" element={<PrintScreen />} />
            </Routes>
          )}
        </main>
        {!gameOver && <Nav />}
      </div>
    </HashRouter>
  );
}

export default App;
