import { useContext } from 'react';
import { EmployeeContext } from './EmployeeContextObject';

export const useEmployees = () => useContext(EmployeeContext);
