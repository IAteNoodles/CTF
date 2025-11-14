#!/usr/bin/env fish

# Quick test script for the /chat endpoint
# Usage: ./chat_quick_test.fish

set BASE_URL "http://localhost:7000"

echo "=================================="
echo "CTF Agent Chat - Quick Test"
echo "=================================="
echo ""

# Test 1: Health check
echo "🔍 Testing server health..."
set health_response (curl -s "$BASE_URL/health")
echo $health_response | python -m json.tool
echo ""

# Test 2: Simple chat message
echo "💬 Test 1: Simple Base64 decode request..."
curl -s -X POST "$BASE_URL/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Decode this Base64: SGVsbG8gV29ybGQ="
  }' | python -m json.tool
echo ""
echo ""

# Test 3: Chat with session ID
echo "💬 Test 2: Chat with session ID..."
curl -s -X POST "$BASE_URL/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Apply ROT13 to HELLO",
    "session_id": "quick-test-session"
  }' | python -m json.tool
echo ""
echo ""

# Test 4: Invalid message (should fail)
echo "❌ Test 3: Invalid empty message (should return 422)..."
curl -s -X POST "$BASE_URL/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": ""
  }' | python -m json.tool
echo ""
echo ""

# Test 5: Get session history
echo "📜 Test 4: Retrieve session history..."
curl -s "$BASE_URL/chat/history/quick-test-session" | python -m json.tool
echo ""
echo ""

# Test 6: List all sessions
echo "📋 Test 5: List all active sessions..."
curl -s "$BASE_URL/chat/sessions" | python -m json.tool
echo ""
echo ""

echo "=================================="
echo "✅ Quick test complete!"
echo "=================================="
echo ""
echo "For comprehensive tests, run: ./test_chat.py"
echo "For API docs, visit: http://localhost:7000/docs"
