#!/usr/bin/env python
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from datetime import datetime

# Create workbook
wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Employees"

# Headers
headers = [
    'Employee Code', 'Name', 'Father Name', 'Gender', 'Marital Status',
    'DOB (DD/MM/YYYY)', 'Phone', 'Email', 'Role', 'Department',
    'Date of Joining (DD/MM/YYYY)', 'Shift', 'Location',
    'Basic Salary', 'HRA', 'Conveyance Allow', 'Other Allow', 'Medical Allow',
    'Aadhar No', 'PAN No', 'UAN', 'ESIC No', 'Bank Name', 'Account No', 'IFSC',
    'Present Address', 'Permanent Address'
]

# Add headers
ws.append(headers)

# Header styling
header_fill = PatternFill(start_color='366092', end_color='366092', fill_type='solid')
header_font = Font(color='FFFFFF', bold=True, size=11)

for cell in ws[1]:
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = Alignment(horizontal='center', vertical='center')

# Sample Data - भारत के realistic employees
sample_employees = [
    ['E0001', 'Pawan Kumar Jha', 'Rajesh Jha', 'Male', 'Married', '05-03-1985', '9876543210', 'pawan.jha@company.com', 'CAMIST Manager', 'Manager', '01-06-2019', 'General', 'Barhana', 25000, 10000, 2000, 1500, 1000, '1234567890123', 'ABCDE1234F', '100100100100', '200200200200', 'HDFC Bank', '12345678901234', 'HDFC0001234', 'House No 123, Ward 16, Shastri Colony', 'Village XYZ, Haryana'],
    ['E0002', 'Surendra Kumar Gupta', 'Rajendra Gupta', 'Male', 'Married', '12-08-1988', '8295702835', 'surendra.gupta@company.com', 'Supervisor', 'Operations', '01-06-2019', 'Shift A', 'Barhana', 20000, 8000, 1500, 1000, 800, '1234567890124', 'BCDEF2345G', '100100100101', '200200200201', 'SBI', '12345678901235', 'SBIN0001234', 'Ward 16, Shastri Colony', 'Yamunanagar'],
    ['E0004', 'Ashok Kumar Singh', 'Ram Kumar Singh', 'Male', 'Single', '20-11-1992', '8295807621', 'ashok.singh@company.com', 'Operator', 'Operations', '01-06-2019', 'Shift B', 'Barhana', 18000, 7000, 1200, 800, 600, '1234567890125', 'CDEFG3456H', '100100100102', '200200200202', 'Punjab Bank', '12345678901236', 'PUNB0001234', 'House No 456, Barhana', 'Yamunanagar'],
    ['E0006', 'Vinay Kumar', 'Devendra Kumar', 'Male', 'Married', '15-07-1987', '8685879069', 'vinay.kumar@company.com', 'Helper', 'Operations', '01-06-2019', 'General', 'Barhana', 12000, 5000, 800, 500, 400, '1234567890126', 'DEFGH4567I', '100100100103', '200200200203', 'Canara Bank', '12345678901237', 'CNRB0001234', 'House No 789, Street 2', 'Haryana'],
    ['E0007', 'Anita Sharma', 'Harish Sharma', 'Female', 'Married', '22-04-1989', '9212345678', 'anita.sharma@company.com', 'Accountant', 'Accounts', '15-07-2020', 'General', 'Barhana', 22000, 9000, 1800, 1200, 900, '1234567890127', 'EFGHI5678J', '100100100104', '200200200204', 'ICICI Bank', '12345678901238', 'ICIC0001234', 'Flat 201, Tower A', 'Delhi'],
    ['E0008', 'Rajesh Patel', 'Mohan Patel', 'Male', 'Single', '08-09-1995', '9876123456', 'rajesh.patel@company.com', 'Jr. Officer', 'Admin', '01-02-2021', 'General', 'Barhana', 16000, 6500, 1000, 700, 500, '1234567890128', 'FGHIJ6789K', '100100100105', '200200200205', 'Axis Bank', '12345678901239', 'AXIS0001234', 'House No 321, Sector 5', 'Gurgaon'],
]

# Add sample data
for emp in sample_employees:
    ws.append(emp)

# Column widths
column_widths = {
    'A': 12, 'B': 20, 'C': 20, 'D': 10, 'E': 15, 'F': 16, 'G': 12,
    'H': 25, 'I': 18, 'J': 15, 'K': 22, 'L': 10, 'M': 12,
    'N': 12, 'O': 8, 'P': 16, 'Q': 12, 'R': 13, 'S': 15,
    'T': 10, 'U': 12, 'V': 12, 'W': 15, 'X': 16, 'Y': 12,
    'Z': 25, 'AA': 25
}

for col, width in column_widths.items():
    ws.column_dimensions[col].width = width

# Center align all cells
thin_border = Border(
    left=Side(style='thin'),
    right=Side(style='thin'),
    top=Side(style='thin'),
    bottom=Side(style='thin')
)

for row in ws.iter_rows(min_row=1, max_row=ws.max_row, min_col=1, max_col=ws.max_column):
    for cell in row:
        cell.alignment = Alignment(horizontal='left', vertical='center', wrap_text=True)
        cell.border = thin_border

# Freeze header row
ws.freeze_panes = 'A2'

# Save file
file_path = 'd:\\mhc-hrm-system-main\\backend\\Sample_Employee_Import.xlsx'
wb.save(file_path)

print("✓ Sample Excel file created successfully!")
print(f"  File: {file_path}")
print(f"  Rows: {len(sample_employees)} employees")
print(f"\nEmployees included:")
for emp in sample_employees:
    print(f"  - {emp[0]}: {emp[1]}")
print(f"\nYou can now:")
print(f"1. Open this file and edit/add more data")
print(f"2. Go to Employee Directory")
print(f"3. Click 'Import Excel' button")
print(f"4. Select this file and upload")
