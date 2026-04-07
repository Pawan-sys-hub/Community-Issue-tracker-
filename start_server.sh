#!/bin/bash

# NagrikSewa Startup Script
echo "Starting NagrikSewa Application..."
echo "================================="
echo "Database: community"
echo "User: pawan"
echo ""

# Check if port 8000 is in use
if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null ; then
    echo "Error: Port 8000 is already in use."
    echo "Please free up port 8000 or use a different port."
    exit 1
fi

echo "Starting PHP Development Server at http://localhost:8000"
echo "Press Ctrl+C to stop the server."
echo ""
echo "Access the application at: http://localhost:8000"
echo "================================="

# Start PHP server with root as current directory
php -S localhost:8000 -t .
