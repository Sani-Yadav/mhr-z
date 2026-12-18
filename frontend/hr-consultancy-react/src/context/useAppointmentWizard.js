import { useContext } from 'react';
import { AppointmentWizardContext } from './AppointmentWizardContextObject';

export const useAppointmentWizard = () => {
    const ctx = useContext(AppointmentWizardContext);
    if (!ctx) throw new Error('useAppointmentWizard must be used within AppointmentWizardProvider');
    return ctx;
};
