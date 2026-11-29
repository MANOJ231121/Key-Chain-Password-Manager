import { Check } from 'lucide-react';
import Logo from './components/Logo';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import { useVault } from './context/VaultContext';

export default function App() {
  const { status, notice } = useVault();
  const requestedView = new URLSearchParams(window.location.search).get('view');

  let content;
  if (status.loading) {
    content = (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <Logo size={68} showName />
      </div>
    );
  } else if (requestedView === 'login') {
    content = <LoginPage />;
  } else if (requestedView === 'dashboard') {
    content = <DashboardPage />;
  } else {
    content = status.unlocked ? <DashboardPage /> : <LoginPage />;
  }

  return (
    <>
      {content}
      {notice && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2.5 text-xs text-[var(--text)] shadow-xl">
          <Check size={14} className="text-[var(--accent)]" />
          {notice}
        </div>
      )}
    </>
  );
}
