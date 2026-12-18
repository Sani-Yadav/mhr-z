import { useContext } from 'react';
import { AttendanceContext } from './AttendanceContextObject';

export const useAttendance = () => useContext(AttendanceContext);
