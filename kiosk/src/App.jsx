import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { AnimatePresence, motion } from 'framer-motion';

import { KioskProvider, useKiosk } from './context/KioskContext';
import { useIdleTimer } from './hooks/useIdleTimer';

// Steps
import StepWelcome from './components/StepWelcome';
import StepTapCard from './components/StepTapCard';
import StepUserConfirm from './components/StepUserConfirm';
import StepDestination from './components/StepDestination';
import StepBusResults from './components/StepBusResults';
import StepConfirm from './components/StepConfirm';
import StepSuccess from './components/StepSuccess';

// Phase 7 Steps
import StepMobileEntry from './components/StepMobileEntry';
import StepNameEntry from './components/StepNameEntry';
import StepQRPayment from './components/StepQRPayment';
import StepRegisterCard from './components/StepRegisterCard';

import './index.css';

// Initialize socket outside component to prevent reconnecting on renders
const socket = io(import.meta.env.VITE_API_URL, { transports: ['websocket', 'polling'] });

function KioskMachine() {
  const { currentStep, resetKiosk, goToStep, setUser, setUnregisteredUID } = useKiosk();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update clock every minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Idle Timer (60s to reset)
  useIdleTimer(() => {
    if (currentStep !== 0) resetKiosk();
  }, 60000);

  // Socket Listener for hardware tap
  useEffect(() => {
    const handleRfidTap = (userData) => {
      if (currentStep === 1) {
        setUser(userData);
        goToStep(2); // Jump to User confirmation
      }
    };

    const handleRfidFailed = (data) => {
      if (currentStep === 1) {
        setUnregisteredUID(data.cardUID);
        goToStep(15); // Jump to our new Register Card screen
      }
    };

    socket.on('rfid:tap', handleRfidTap);
    socket.on('rfid:tap-failed', handleRfidFailed);

    return () => {
      socket.off('rfid:tap', handleRfidTap);
      socket.off('rfid:tap-failed', handleRfidFailed);
    };
  }, [currentStep, setUser, goToStep, setUnregisteredUID]);

  // Step Router
  const renderStep = () => {
    switch (currentStep) {
      case 0: return <StepWelcome key="step0" />;
      case 1: return <StepTapCard key="step1" />;
      case 2: return <StepUserConfirm key="step2" />;
      case 3: return <StepDestination key="step3" />;
      case 4: return <StepBusResults key="step4" />;
      case 5: return <StepConfirm key="step5" />;
      case 6: return <StepSuccess key="step6" />;

      // Phase 7: No-card flow
      case 10: return <StepMobileEntry key="step10" />;
      case 11: return <StepNameEntry key="step11" />;
      case 12: return <StepQRPayment key="step12" />;

      // Phase X: On-The-Fly Kiosk Registration
      case 15: return <StepRegisterCard key="step15" />;

      default: return <StepWelcome key="step0" />;
    }
  };

  return (
    <div className="kiosk-container">
      {/* Universal Header */}
      <header className="kiosk-header">
        <div className="kiosk-logo">BRTS SmartSystem</div>
        <div className="kiosk-time">
          {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </header>

      {/* Main Content Area with Animated Routing */}
      <main className="kiosk-content">
        <AnimatePresence mode="wait">
          {renderStep()}
        </AnimatePresence>
      </main>

      {/* Decorative Blur Background effect */}
      <div style={{ position: 'fixed', bottom: '-20%', right: '-10%', width: '50vw', height: '50vw', background: 'var(--primary-glow)', borderRadius: '50%', filter: 'blur(100px)', zIndex: -1 }} />
    </div>
  );
}

export default function App() {
  return (
    <KioskProvider>
      <KioskMachine />
    </KioskProvider>
  );
}
