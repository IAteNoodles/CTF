#!/usr/bin/env fish

# CTF Platform - Stop All Services

echo "=================================================="
echo "  CTF Platform - Stopping All Services"
echo "=================================================="
echo ""

# Find and kill all related processes
set pids (pgrep -f 'python app.py|node server.js|python -m http.server 8080')

if test (count $pids) -gt 0
    echo "Stopping processes: $pids"
    kill $pids
    echo "✓ All services stopped"
else
    echo "No running services found"
end

echo ""
echo "=================================================="
