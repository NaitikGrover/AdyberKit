import { useEffect, useRef, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/shell/Sidebar';
import { TopBar } from './components/shell/TopBar';
import { CommandPalette } from './components/shell/CommandPalette';
import { Footer } from './components/shell/Footer';
import { HomePage } from './pages/HomePage';
import { CategoryPage } from './pages/CategoryPage';
import { ToolPage } from './pages/ToolPage';
import { RecentPage } from './pages/RecentPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { SettingsPage } from './pages/SettingsPage';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';
import { PartnerPage } from './pages/PartnerPage';

function AppShell() {
  const { route } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [route]);

  const renderPage = () => {
    switch (route.type) {
      case 'home':
        return <HomePage />;
      case 'category':
        return <CategoryPage categoryId={route.categoryId} />;
      case 'tool':
        return <ToolPage slug={route.slug} />;
      case 'recent':
        return <RecentPage />;
      case 'favorites':
        return <FavoritesPage />;
      case 'settings':
        return <SettingsPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsPage />;
      case 'partner':
        return <PartnerPage />;
    }
  };

  return (
    <div
      className="h-screen w-full flex overflow-hidden"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main ref={mainRef} className="flex-1 overflow-y-auto flex flex-col">
          <div className="flex-1">{renderPage()}</div>
          <Footer />
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
