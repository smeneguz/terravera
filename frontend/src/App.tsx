import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { MineDashboard } from './pages/MineDashboard';
import { PassportView } from './pages/PassportView';
import { EscrowManager } from './pages/EscrowManager';
import { ComplianceAudit } from './pages/ComplianceAudit';
import { PublicScanner } from './pages/PublicScanner';

const NAV_ITEMS = [
  { path: '/', label: 'Mine Dashboard' },
  { path: '/escrow', label: 'Escrow' },
  { path: '/compliance', label: 'Compliance' },
  { path: '/scan', label: 'Scanner' },
];

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white border-b">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
            <NavLink to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="Terravera" className="h-8 w-auto" />
              <span className="text-xl font-bold text-emerald-700">Terravera</span>
              <span className="text-xs text-gray-400 hidden sm:inline">From mine to manufacturer, verified on-chain</span>
            </NavLink>
            <nav className="flex gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </header>

        {/* Main content */}
        <main className="max-w-5xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<MineDashboard />} />
            <Route path="/passport/:id" element={<PassportView />} />
            <Route path="/escrow" element={<EscrowManager />} />
            <Route path="/compliance" element={<ComplianceAudit />} />
            <Route path="/scan" element={<PublicScanner />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="border-t bg-white mt-12">
          <div className="max-w-5xl mx-auto px-4 py-4 text-center text-xs text-gray-400">
            Terravera -- Critical Minerals Provenance on IOTA | Built for MasterZ x IOTA Hackathon 2026
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}
