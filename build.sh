#!/usr/bin/env bash
# exit on error
set -o errexit

echo "--- Build Environment Info ---"
node -v
npm -v
pwd

# Clean previous builds
echo "Cleaning previous frontend artifacts..."
rm -rf frontend/hr-consultancy-react/dist

# Build Frontend
echo "Building Frontend..."
cd frontend/hr-consultancy-react
npm install  # Using install instead of ci for better flexibility
npm run build

echo "--- Verifying dist folder creation ---"
if [ -d "dist" ]; then
  echo "SUCCESS: dist folder created."
  ls -la dist
else
  echo "FATAL ERROR: dist folder was NOT created in $(pwd)"
  exit 1
fi

cd ../..

# Build Backend
echo "Building Backend..."
cd backend
pip install -r requirements.txt

# Ensure staticfiles dir exists
mkdir -p staticfiles

# Run collectstatic
echo "Running collectstatic..."
python manage.py collectstatic --noinput

python manage.py migrate
python create_superuser.py
