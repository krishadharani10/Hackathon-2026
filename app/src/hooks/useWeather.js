import { useState, useEffect } from 'react';

// Hackathon Mock: We return a simulated weather state
// This avoids needing real API keys and guarantees we can show the Alert banner features!
export function useWeather() {
  const [weather, setWeather] = useState(null);
  
  useEffect(() => {
    // Simulate API delay
    const timer = setTimeout(() => {
      setWeather({
        condition: 'Thunderstorm',
        description: 'Heavy rain and thunderstorm in Ahmedabad',
        temp: 24,
        isSevere: true // Triggers the banner
      });
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  return weather;
}
