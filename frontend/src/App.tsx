import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from './stores/authStore';
import { useToastStore } from './stores/toastStore';
import { useThemeStore } from './stores/themeStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useIsMobile } from './hooks/useMobileGestures';
import Login from './components/Login';
import Board from './components/Board';
import MobileBoard from './components/MobileBoard';
import { Analytics } from './components/Analytics';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';
import { CommandPalette } from './components/CommandPalette';
import { MobileCommandPalette } from './components/MobileCommandPalette';
import { HelpModal } from './components/HelpModal';
import MobileSidebar from './components/MobileSidebar';
import { UndoRedoManager } from './components/UndoRedoToast';

const socket = io('http://localhost:3001', {
  autoConnect: false,
});

function App() {
  console.log('App component is rendering...');
  const { token, user } = useAuthStore();
  const { toasts, removeToast } = useToastStore();
  const { theme, setTheme } = useThemeStore();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (token) {
      socket.auth = { token };
      socket.connect();

      socket.on('connect', () => {
        console.log('Connected to server');
      });

      socket.on('disconnect', () => {
        console.log('Disconnected from server');
      });

      socket.on('error', (error) => {
        console.error('Socket error:', error);
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [token]);

  // Initialize theme
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Global keyboard shortcuts (disabled on mobile to prevent conflicts)
  useKeyboardShortcuts(isMobile ? [] : [
    {
      key: 'k',
      cmd: true,
      action: () => setCommandPaletteOpen(true),
    },
    {
      key: '?',
      action: () => setHelpModalOpen(true),
    },
    {
      key: 'Escape',
      action: () => {
        setCommandPaletteOpen(false);
        setHelpModalOpen(false);
        setSidebarOpen(false);
      },
    },
  ]);

  // Listen for help event from command palette
  useEffect(() => {
    const handleShowHelp = () => setHelpModalOpen(true);
    window.addEventListener('show-help', handleShowHelp);
    return () => window.removeEventListener('show-help', handleShowHelp);
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={token ? <Navigate to="/board" /> : <Login />}
          />
          <Route
            path="/board"
            element={token ? (
              isMobile ? <MobileBoard socket={socket} /> : <Board socket={socket} />
            ) : <Navigate to="/login" />}
          />
          <Route
            path="/analytics"
            element={token ? <Analytics /> : <Navigate to="/login" />}
          />
          <Route path="/" element={<Navigate to="/board" />} />
        </Routes>
        <ToastContainer toasts={toasts} onDismiss={removeToast} />

        {/* Command Palette - Mobile or Desktop */}
        {isMobile ? (
          <MobileCommandPalette
            isOpen={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
          />
        ) : (
          <CommandPalette
            isOpen={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
          />
        )}

        {/* Mobile Sidebar */}
        <MobileSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <HelpModal
          isOpen={helpModalOpen}
          onClose={() => setHelpModalOpen(false)}
        />

        {/* Undo/Redo Manager */}
        <UndoRedoManager />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;