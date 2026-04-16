import React, { createContext, useContext, useState } from 'react';

const KioskContext = createContext();

export const useKiosk = () => useContext(KioskContext);

export const KioskProvider = ({ children }) => {
  // Step Management
  const [currentStep, setCurrentStep] = useState(0);

  // Core Booking State
  const [user, setUser] = useState(null);
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [seats, setSeats] = useState(1);
  const [selectedBus, setSelectedBus] = useState(null);
  const [bookingData, setBookingData] = useState(null);
  const [unregisteredUID, setUnregisteredUID] = useState(null);

  // Actions
  const nextStep = () => setCurrentStep((prev) => prev + 1);
  const prevStep = () => setCurrentStep((prev) => (prev > 0 ? prev - 1 : 0));
  const goToStep = (stepNumber) => setCurrentStep(stepNumber);

  const resetKiosk = () => {
    setCurrentStep(0);
    setUser(null);
    setSelectedDestination(null);
    setSeats(1);
    setSelectedBus(null);
    setBookingData(null);
    setUnregisteredUID(null);
  };

  const value = {
    currentStep,
    nextStep,
    prevStep,
    goToStep,
    resetKiosk,

    // Passenger context
    user,
    setUser,

    // Trip data
    selectedDestination,
    setSelectedDestination,
    seats,
    setSeats,
    selectedBus,
    setSelectedBus,
    bookingData,
    setBookingData,
    unregisteredUID,
    setUnregisteredUID
  };

  return (
    <KioskContext.Provider value={value}>
      {children}
    </KioskContext.Provider>
  );
};
