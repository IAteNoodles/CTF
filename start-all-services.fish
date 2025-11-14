#!/usr/bin/env fish

# CTF Platform - Start All Services
# This script launches all 4 required services for the integrated CTF platform

set BASE_DIR /home/IAteNoodles/Projects/Big_O/CTF
set LOG_DIR "$BASE_DIR/logs"

# Create logs directory if it doesn't exist
mkdir -p $LOG_DIR

echo "=================================================="
echo "  CTF Platform - Starting All Services"
echo "=================================================="
echo ""

# Function to check if port is in use
function port_in_use
    lsof -i :$argv[1] > /dev/null 2>&1
    return $status
end

# Function to start service in background
function start_service
    set service_name $argv[1]
    set port $argv[2]
    set directory $argv[3]
    set command $argv[4..-1]
    
    echo "[$service_name] Checking port $port..."
    
    if port_in_use $port
        echo "  ⚠️  Port $port already in use. Skipping $service_name"
        return
    end
    
    if not test -d "$directory"
        echo "  ⚠️  Directory not found: $directory"
        return
    end
    
    echo "  ✓ Starting $service_name on port $port"
    
    # Execute command in background with proper directory and output redirection
    fish -c "cd '$directory'; and $command" > "$LOG_DIR/$service_name.log" 2>&1 &
    set pid $last_pid
    
    echo "  → PID: $pid, Log: $LOG_DIR/$service_name.log"
    sleep 2
end

# 1. Start AgentBackend (Port 7000)
echo ""
echo "[1/4] AgentBackend (AI Assistant)"
start_service "AgentBackend" 7000 "$BASE_DIR/AgentBackend" \
    "./venv/bin/python app.py"

# 2. Start Backend API (Port 6969)
echo ""
echo "[2/4] Backend API (File Server & Challenges)"
start_service "Backend_API" 6969 "$BASE_DIR/Backend_API" \
    "./venv/bin/python -m uvicorn app_fastapi:app --host 0.0.0.0 --port 6969"

# 3. Start CTF Submission (Port 3000)
echo ""
echo "[3/4] CTF Submission (Flag Validation)"
start_service "CTF_Submission" 3000 "$BASE_DIR/ctf submission" \
    "node server.js"

# 4. Start CTF Platform (Port 8080)
echo ""
echo "[4/4] CTF Platform (Main Interface)"
start_service "CTF_Platform" 8080 "$BASE_DIR/new-cloned/CTF-Cloned/CTF-Platform-Complete/src" \
    "python -m http.server 8080"

echo ""
echo "=================================================="
echo "  All Services Started!"
echo "=================================================="
echo ""
echo "Service Status:"
echo "  • AgentBackend:    http://localhost:7000"
echo "  • Backend API:     http://localhost:6969"
echo "  • CTF Submission:  http://localhost:3000"
echo "  • CTF Platform:    http://localhost:8080"
echo ""
echo "Logs Location: $LOG_DIR"
echo ""
echo "To view logs:"
echo "  tail -f $LOG_DIR/AgentBackend.log"
echo "  tail -f $LOG_DIR/Backend_API.log"
echo "  tail -f $LOG_DIR/CTF_Submission.log"
echo "  tail -f $LOG_DIR/CTF_Platform.log"
echo ""
echo "To stop all services:"
echo "  pkill -f 'python app.py|node server.js|python -m http.server 8080'"
echo ""
echo "Open your browser to: http://localhost:8080"
echo "=================================================="
