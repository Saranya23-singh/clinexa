import React, { useState } from 'react';
import { useScreening } from './context/ScreeningContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LandingView from './views/LandingView';
import ScreeningWizardView from './views/ScreeningWizardView';
import DashboardView from './views/DashboardView';
import ScreeningHistoryView from './views/ScreeningHistoryView';
import SymptomTrackerView from './views/SymptomTrackerView';
import ProfileView from './views/ProfileView';
import ReportView from './views/ReportView';
import ClinicianDashboardView from './views/ClinicianDashboardView';
import HowItWorksView from './views/HowItWorksView';
import PrivacyView from './views/PrivacyView';
import AuthModal from './components/AuthModal';
import AICompanionDrawer from './components/AICompanionDrawer';

export default function App() {
  const { currentView } = useScreening();
  const [companionOpen, setCompanionOpen] = useState(false);

  return (
    <div className="app-container">
      <Navbar onOpenCompanion={() => setCompanionOpen(true)} />

      <main className="main-content">
        {currentView === 'landing' && <LandingView />}
        {currentView === 'screening' && <ScreeningWizardView />}
        {currentView === 'dashboard' && <DashboardView />}
        {currentView === 'history' && <ScreeningHistoryView />}
        {currentView === 'symptoms' && <SymptomTrackerView />}
        {currentView === 'profile' && <ProfileView />}
        {currentView === 'report' && <ReportView />}
        {currentView === 'clinician' && <ClinicianDashboardView />}
        {currentView === 'how-it-works' && <HowItWorksView />}
        {currentView === 'privacy' && <PrivacyView />}
      </main>

      <Footer />

      {/* Auth Modal & Grounded AI Health Companion Drawer */}
      <AuthModal />
      <AICompanionDrawer isOpen={companionOpen} onClose={() => setCompanionOpen(false)} />
    </div>
  );
}

