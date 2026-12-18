import { useMemo, useState } from 'react';
import { AppointmentWizardContext } from './AppointmentWizardContextObject';

export const AppointmentWizardProvider = ({ children }) => {
    const [appointmentData, setAppointmentData] = useState(null);
    const [hrChecklistData, setHrChecklistData] = useState(null);

    const reset = () => {
        setAppointmentData(null);
        setHrChecklistData(null);
    };

    const value = useMemo(
        () => ({
            appointmentData,
            setAppointmentData,
            hrChecklistData,
            setHrChecklistData,
            reset
        }),
        [appointmentData, hrChecklistData]
    );

    return (
        <AppointmentWizardContext.Provider value={value}>
            {children}
        </AppointmentWizardContext.Provider>
    );
};
