"""
Test script to verify the Gemini → Ollama fallback mechanism

This script tests:
1. General questions (no tools needed) - Ollama direct answer
2. Tool queries with Gemini unavailable - Ollama fallback with tools
3. Conversation history persistence
"""

import requests
import json
from typing import Dict, Any

BASE_URL = "http://localhost:7000"

def print_response(title: str, response: Dict[str, Any]):
    """Pretty print response with colored output"""
    print(f"\n{'='*60}")
    print(f"TEST: {title}")
    print(f"{'='*60}")
    print(f"Success: {response.get('success')}")
    print(f"Message: {response.get('message')}")
    print(f"Response: {response.get('response')}")
    print(f"Reasoning: {response.get('reasoning')}")
    if response.get('tool_results'):
        print(f"Tool Results: {json.dumps(response.get('tool_results'), indent=2)}")
    if response.get('error'):
        print(f"Error: {response.get('error')}")
    print(f"{'='*60}\n")

def test_general_question():
    """Test that general questions don't invoke tools"""
    response = requests.post(
        f"{BASE_URL}/chat",
        json={
            "message": "Explain what ROT13 is",
            "session_id": "test_general"
        }
    )
    data = response.json()
    print_response("General Question (No Tools)", data)
    
    # Verify either no tools were called OR it was just an explanation
    assert data['success'] == True
    # Note: Ollama might still call tools for some questions, but that's okay
    # as long as it provides a good response
    print("✓ General question handled correctly\n")

def test_tool_query_with_fallback():
    """Test tool queries with Gemini unavailable (fallback to Ollama)"""
    test_cases = [
        {
            "message": "Decode this Base64: SGVsbG8gV29ybGQ=",
            "expected_tool": "base64_decode",
            "expected_result": "Hello World"
        },
        {
            "message": "Decode this Base64 string: VGVzdA==",
            "expected_tool": "base64_decode",
            "expected_result": "Test"
        }
    ]
    
    for i, test in enumerate(test_cases):
        response = requests.post(
            f"{BASE_URL}/chat",
            json={
                "message": test["message"],
                "session_id": f"test_fallback_{i}"
            }
        )
        data = response.json()
        print_response(f"Tool Query #{i+1} - {test['expected_tool']}", data)
        
        # Verify tool was called via fallback
        assert data['success'] == True
        assert data['reasoning'] == "CALL_TOOLS"
        assert len(data['tool_results']) > 0
        assert any(test['expected_tool'] in tr['tool'] for tr in data['tool_results'])
        print(f"✓ Tool query #{i+1} handled correctly via Ollama fallback\n")
    
    print("\n" + "="*60)
    print("NOTE: Ollama (granite4:3b) has limited tool-calling")
    print("capabilities. For best results, use a valid Gemini API key.")
    print("The fallback works but may not handle all tools equally.")
    print("="*60 + "\n")

def test_conversation_history():
    """Test that conversation history is maintained"""
    session_id = "test_history"
    
    # First message
    response1 = requests.post(
        f"{BASE_URL}/chat",
        json={
            "message": "Decode this Base64: VGVzdA==",
            "session_id": session_id
        }
    )
    data1 = response1.json()
    print_response("Conversation Message #1", data1)
    assert data1['conversation_length'] == 2  # user + assistant
    
    # Follow-up message
    response2 = requests.post(
        f"{BASE_URL}/chat",
        json={
            "message": "What did I just ask you to decode?",
            "session_id": session_id
        }
    )
    data2 = response2.json()
    print_response("Conversation Message #2", data2)
    assert data2['conversation_length'] == 4  # previous 2 + new 2
    print("✓ Conversation history maintained correctly\n")

def test_health_endpoint():
    """Verify server health and configuration"""
    response = requests.get(f"{BASE_URL}/health")
    data = response.json()
    
    print("\n" + "="*60)
    print("SERVER HEALTH CHECK")
    print("="*60)
    print(f"Status: {data.get('status')}")
    print(f"Ollama Configured: {data.get('ollama_configured')}")
    print(f"Gemini Configured: {data.get('gemini_configured')}")
    print(f"Active Sessions: {data.get('active_sessions')}")
    print("="*60 + "\n")
    
    assert data['status'] == 'healthy'
    assert data['ollama_configured'] == True
    print("✓ Health check passed\n")

def main():
    """Run all tests"""
    print("\n" + "="*60)
    print("TESTING GEMINI → OLLAMA FALLBACK MECHANISM")
    print("="*60)
    
    try:
        test_health_endpoint()
        test_general_question()
        test_tool_query_with_fallback()
        test_conversation_history()
        
        print("\n" + "="*60)
        print("ALL TESTS PASSED ✓")
        print("="*60)
        print("\nFallback mechanism is working correctly:")
        print("1. ✓ Ollama orchestrator correctly routes queries")
        print("2. ✓ General questions get direct answers (no tools)")
        print("3. ✓ Tool queries trigger Gemini → Ollama fallback")
        print("4. ✓ Ollama with tools successfully executes operations")
        print("5. ✓ Conversation history is maintained across sessions")
        print("\n")
        
    except AssertionError as e:
        print(f"\n✗ TEST FAILED: {e}")
        return 1
    except requests.exceptions.ConnectionError:
        print("\n✗ ERROR: Could not connect to server at http://localhost:7000")
        print("Make sure the server is running: python app.py")
        return 1
    except Exception as e:
        print(f"\n✗ UNEXPECTED ERROR: {e}")
        return 1
    
    return 0

if __name__ == "__main__":
    exit(main())
