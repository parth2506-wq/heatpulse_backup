// frontend/src/context/ThresholdContext.jsx
//
// Single source of truth for the two environmental thresholds
// that the user configures in SettingsPage.
//
// Any component can read these values with useThresholds().
// When the user moves a slider and clicks Save, every consumer
// re-renders automatically — no prop drilling needed.

import { createContext, useContext, useState } from 'react';

const ThresholdContext = createContext(null);

// Default values match the SettingsPage slider defaults
const DEFAULT_WARN = 35.0;
const DEFAULT_CRIT = 38.5;

export function ThresholdProvider({ children }) {
    const [warnThreshold, setWarnThreshold] = useState(DEFAULT_WARN);
    const [critThreshold, setCritThreshold] = useState(DEFAULT_CRIT);

    return (
        <ThresholdContext.Provider value={{
            warnThreshold, setWarnThreshold,
            critThreshold, setCritThreshold,
        }}>
            {children}
        </ThresholdContext.Provider>
    );
}

export function useThresholds() {
    const ctx = useContext(ThresholdContext);
    if (!ctx) throw new Error('useThresholds must be used inside <ThresholdProvider>');
    return ctx;
}
