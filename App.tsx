import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import type { AppSection, InvoiceRecord } from './types';
import { LoginView } from './components/auth/LoginView';
import { ChangeOwnPasswordModal } from './components/auth/ChangeOwnPasswordModal';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { UsersModule } from './components/users/UsersModule';
import { BusinessConfigView } from './components/settings/BusinessConfigView';
import { ThemeSelectorPanel } from './components/settings/ThemeSelectorPanel';
import { AuditLogModule } from './components/audit/AuditLogModule';
import { CustomersModule } from './components/customers/CustomersModule';
import { ProductsModule } from './components/products/ProductsModule';
import { NewInvoiceModule } from './components/invoices/NewInvoiceModule';
import { InvoiceHistoryModule } from './components/invoices/InvoiceHistoryModule';
import { InvoicePreviewModal } from './components/invoices/InvoicePreviewModal';
import { BackupsModule } from './components/backups/BackupsModule';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { TestModeBanner } from './components/common/TestModeBanner';

const AppShellContent: React.FC = () => {
  const { user, isInitializing, initError, hasPermission } = useAuth();
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);

  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);
  const [draftToLoad, setDraftToLoad] = useState<InvoiceRecord | null>(null);

  const clearDraftToLoad = useCallback(() => {
    setDraftToLoad(null);
  }, []);

  const handleEditDraft = useCallback((draft: InvoiceRecord) => {
    setDraftToLoad(draft);
    setActiveSection('new-invoice');
  }, []);

  // Route guard: ensure active section stays accessible when switching users or permissions
  useEffect(() => {
    if (!user) {
      setActiveSection('dashboard');
      setPreviewInvoice(null);
      setDraftToLoad(null);
      setThemeModalOpen(false);
      return;
    }

    const permissionMap: Partial<Record<AppSection, Parameters<typeof hasPermission>[0]>> = {
      'new-invoice': 'invoices:create',
      history: 'invoices:view',
      customers: 'customers:manage',
      products: 'products:manage',
      users: 'users:manage',
      settings: 'settings:manage',
      audit: 'audit:view',
      backups: 'backups:manage',
    };

    const required = permissionMap[activeSection];
    if (required && !hasPermission(required)) {
      setActiveSection('dashboard');
    }
  }, [user, activeSection, hasPermission]);

  useEffect(() => {
    if (!themeModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setThemeModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [themeModalOpen]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-700 dark:text-slate-200">
        <Loader2 className="w-8 h-8 animate-spin text-theme-primary dark:text-blue-400" />
        <p className="mt-3 text-sm font-medium">
          Iniciando base de datos local de LA SOLUCIÓN...
        </p>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-red-700 dark:text-red-400">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h1 className="text-base font-bold">Error al iniciar almacenamiento local</h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">{initError}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Verifique que el navegador permita IndexedDB y no se encuentre en modo incógnito
            restringido.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <TestModeBanner />
        <LoginView />
        <OfflineIndicator />
      </>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <DashboardOverview
            onNavigate={setActiveSection}
            onOpenChangePassword={() => setChangePasswordOpen(true)}
            onOpenPreview={setPreviewInvoice}
          />
        );
      case 'new-invoice':
        return (
          <NewInvoiceModule
            draftToLoad={draftToLoad}
            onClearDraftToLoad={clearDraftToLoad}
            onOpenPreview={setPreviewInvoice}
            onNavigateSettings={() => setActiveSection('settings')}
          />
        );
      case 'history':
        return (
          <InvoiceHistoryModule
            onOpenPreview={setPreviewInvoice}
            onEditDraft={handleEditDraft}
          />
        );
      case 'customers':
        return <CustomersModule />;
      case 'products':
        return <ProductsModule />;
      case 'users':
        return <UsersModule />;
      case 'settings':
        return <BusinessConfigView />;
      case 'audit':
        return <AuditLogModule />;
      case 'backups':
        return <BackupsModule />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <div className={previewInvoice ? 'no-print' : ''}>
        <TestModeBanner />
      </div>

      <div className={`flex-1 flex min-h-0 ${previewInvoice ? 'no-print' : ''}`}>
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar
            activeSection={activeSection}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenChangePassword={() => setChangePasswordOpen(true)}
            onOpenThemeSettings={() => setThemeModalOpen(true)}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {renderSection()}
          </main>
        </div>
      </div>

      <ChangeOwnPasswordModal
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />

      {themeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto no-print"
          onClick={() => setThemeModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl relative my-6"
            onClick={(e) => e.stopPropagation()}
          >
            <ThemeSelectorPanel compact onClose={() => setThemeModalOpen(false)} />
          </div>
        </div>
      )}

      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
      />

      <OfflineIndicator />
    </div>
  );
};

const AppShell: React.FC = () => {
  const { mode, modeEpoch } = useAuth();
  return <AppShellContent key={`${mode}-${modeEpoch}`} />;
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
