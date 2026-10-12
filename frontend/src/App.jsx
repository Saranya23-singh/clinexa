import React from 'react';
import { useScreening } from './context/ScreeningContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LandingView from './views/LandingView';
import ScreeningWizardView from './views/ScreeningWizardView';
import ReportView from './views/ReportView';
import ClinicianDashboardView from './views/ClinicianDashboardView';
import HowItWorksView from './views/HowItWorksView';
import PrivacyView from './views/PrivacyView';

export default function App() {
  const { currentView } = useScreening();

  return (
    <div className="app-container">
      <Navbar />

      <main className="main-content">
        {currentView === 'landing' && <LandingView />}
        {currentView === 'screening' && <ScreeningWizardView />}
        {currentView === 'report' && <ReportView />}
        {currentView === 'clinician' && <ClinicianDashboardView />}
        {currentView === 'how-it-works' && <HowItWorksView />}
        {currentView === 'privacy' && <PrivacyView />}
      </main>

      <Footer />
    </div>
  );
}
