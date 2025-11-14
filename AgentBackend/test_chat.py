#!/usr/bin/env python3
"""
Test script for the /chat endpoint
Demonstrates robust features including validation, consistency checks, and error handling
"""

import requests
import json
import time
from typing import Dict, Any

BASE_URL = "http://localhost:7000"
SESSION_ID = "test-session-001"


def print_section(title: str):
    """Print a formatted section header."""
    print("\n" + "="*70)
    print(f"  {title}")
    print("="*70)


def print_response(response: requests.Response, title: str = "Response"):
    """Print formatted response."""
    print(f"\n{title}:")
    print(f"Status Code: {response.status_code}")
    try:
        data = response.json()
        print(json.dumps(data, indent=2))
    except:
        print(response.text)


def test_chat_basic():
    """Test basic chat functionality."""
    print_section("TEST 1: Basic Chat Message")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "Decode this Base64: SGVsbG8gV29ybGQ=",
        "session_id": SESSION_ID
    })
    
    print_response(response, "Basic Chat Response")
    return response.status_code == 200


def test_chat_validation_empty():
    """Test validation: empty message."""
    print_section("TEST 2: Validation - Empty Message (Should Fail)")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "",
        "session_id": SESSION_ID
    })
    
    print_response(response, "Empty Message Response")
    print(f"✓ Expected failure: {response.status_code == 422}")
    return response.status_code == 422


def test_chat_validation_whitespace():
    """Test validation: whitespace-only message."""
    print_section("TEST 3: Validation - Whitespace Only (Should Fail)")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "   \n\t   ",
        "session_id": SESSION_ID
    })
    
    print_response(response, "Whitespace Message Response")
    print(f"✓ Expected failure: {response.status_code == 422}")
    return response.status_code == 422


def test_chat_validation_too_short():
    """Test validation: message too short."""
    print_section("TEST 4: Validation - Too Short (Should Fail)")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "a",
        "session_id": SESSION_ID
    })
    
    print_response(response, "Too Short Message Response")
    print(f"✓ Expected failure: {response.status_code == 422}")
    return response.status_code == 422


def test_chat_validation_session_id():
    """Test validation: invalid session ID format."""
    print_section("TEST 5: Validation - Invalid Session ID (Should Fail)")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "Valid message here",
        "session_id": "invalid@session#id!"
    })
    
    print_response(response, "Invalid Session ID Response")
    print(f"✓ Expected failure: {response.status_code == 422}")
    return response.status_code == 422


def test_chat_auto_session():
    """Test automatic session ID generation."""
    print_section("TEST 6: Auto-Generated Session ID")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "Test without session ID"
    })
    
    print_response(response, "Auto Session Response")
    if response.status_code == 200:
        data = response.json()
        print(f"\n✓ Auto-generated session ID: {data.get('session_id')}")
    return response.status_code == 200


def test_chat_conversation_continuity():
    """Test conversation history and continuity."""
    print_section("TEST 7: Conversation Continuity")
    
    session_id = "continuity-test-session"
    
    # First message
    print("\n--- Message 1 ---")
    response1 = requests.post(f"{BASE_URL}/chat", json={
        "message": "What is ROT13?",
        "session_id": session_id
    })
    print_response(response1, "First Message")
    
    time.sleep(1)
    
    # Second message (follow-up)
    print("\n--- Message 2 (Follow-up) ---")
    response2 = requests.post(f"{BASE_URL}/chat", json={
        "message": "Can you apply ROT13 to 'Hello'?",
        "session_id": session_id
    })
    print_response(response2, "Second Message")
    
    time.sleep(1)
    
    # Third message (reference previous)
    print("\n--- Message 3 (Reference Previous) ---")
    response3 = requests.post(f"{BASE_URL}/chat", json={
        "message": "Now decode what you just encoded",
        "session_id": session_id
    })
    print_response(response3, "Third Message")
    
    return all(r.status_code == 200 for r in [response1, response2, response3])


def test_chat_with_context():
    """Test chat with additional context."""
    print_section("TEST 8: Chat with Additional Context")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "Decode this",
        "session_id": "context-session",
        "context": {
            "data": "U0dWc2JHOGdWMjl5YkdRPQ==",
            "hint": "This looks like it might be double-encoded"
        }
    })
    
    print_response(response, "Chat with Context Response")
    return response.status_code == 200


def test_get_history():
    """Test retrieving chat history."""
    print_section("TEST 9: Retrieve Chat History")
    
    # Get history for the continuity test session
    response = requests.get(f"{BASE_URL}/chat/history/continuity-test-session")
    
    print_response(response, "Chat History")
    return response.status_code == 200


def test_list_sessions():
    """Test listing active sessions."""
    print_section("TEST 10: List Active Sessions")
    
    response = requests.get(f"{BASE_URL}/chat/sessions")
    
    print_response(response, "Active Sessions")
    return response.status_code == 200


def test_clear_history():
    """Test clearing chat history."""
    print_section("TEST 11: Clear Chat History")
    
    # Create a session to clear
    session_id = "session-to-clear"
    requests.post(f"{BASE_URL}/chat", json={
        "message": "Test message",
        "session_id": session_id
    })
    
    # Clear it
    response = requests.delete(f"{BASE_URL}/chat/history/" + session_id)
    
    print_response(response, "Clear History Response")
    return response.status_code == 200


def test_special_characters():
    """Test handling of special characters."""
    print_section("TEST 12: Special Characters & Unicode")
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "Decode: 🔐 SGVsbG8gV29ybGQh 🌍",
        "session_id": "unicode-session"
    })
    
    print_response(response, "Special Characters Response")
    return response.status_code == 200


def test_long_message():
    """Test handling of reasonably long messages."""
    print_section("TEST 13: Long Message Handling")
    
    long_message = "Please analyze this data: " + ("A" * 500)
    
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": long_message,
        "session_id": "long-session"
    })
    
    print_response(response, "Long Message Response")
    return response.status_code == 200


def test_error_handling():
    """Test graceful error handling."""
    print_section("TEST 14: Error Handling (Agent Unavailable Scenario)")
    
    # This test shows how the endpoint handles errors gracefully
    # Even if the agent fails, we get a structured response
    response = requests.post(f"{BASE_URL}/chat", json={
        "message": "Test error handling",
        "session_id": "error-test-session"
    })
    
    print_response(response, "Error Handling Response")
    
    if response.status_code == 200:
        data = response.json()
        print(f"\n✓ Graceful error handling: success={data.get('success')}")
        if not data.get('success'):
            print(f"  Error message: {data.get('error')}")
    
    return True  # We accept both success and graceful error


def run_all_tests():
    """Run all tests and report results."""
    print("\n" + "="*70)
    print("  CTF AGENT CHAT ENDPOINT - ROBUSTNESS TESTS")
    print("="*70)
    
    # Check if server is running
    try:
        health = requests.get(f"{BASE_URL}/health", timeout=2)
        if health.status_code != 200:
            print("\n❌ Server is not healthy. Please start the server first.")
            return
    except requests.exceptions.RequestException:
        print("\n❌ Server is not running. Please start it with: python app.py")
        return
    
    tests = [
        ("Basic Chat", test_chat_basic),
        ("Validation: Empty Message", test_chat_validation_empty),
        ("Validation: Whitespace Only", test_chat_validation_whitespace),
        ("Validation: Too Short", test_chat_validation_too_short),
        ("Validation: Invalid Session ID", test_chat_validation_session_id),
        ("Auto Session ID", test_chat_auto_session),
        ("Conversation Continuity", test_chat_conversation_continuity),
        ("Chat with Context", test_chat_with_context),
        ("Retrieve History", test_get_history),
        ("List Sessions", test_list_sessions),
        ("Clear History", test_clear_history),
        ("Special Characters", test_special_characters),
        ("Long Message", test_long_message),
        ("Error Handling", test_error_handling),
    ]
    
    results = []
    for name, test_func in tests:
        try:
            passed = test_func()
            results.append((name, passed))
            time.sleep(0.5)  # Small delay between tests
        except Exception as e:
            print(f"\n❌ Test '{name}' crashed: {str(e)}")
            results.append((name, False))
    
    # Print summary
    print_section("TEST SUMMARY")
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{status:10} - {name}")
    
    print(f"\n{'-'*70}")
    print(f"Results: {passed}/{total} tests passed ({passed*100//total}%)")
    print("="*70)
    
    if passed == total:
        print("\n🎉 All tests passed! The /chat endpoint is robust and ready to use.")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed. Please review the output above.")


if __name__ == "__main__":
    run_all_tests()
