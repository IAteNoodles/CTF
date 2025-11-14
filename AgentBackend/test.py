#!/usr/bin/env python3
"""
Test script for CTF Agent Backend
Tests both AI agent mode and direct tool mode
"""

import requests
import json


BASE_URL = "http://localhost:7000"


def test_health():
    """Test health endpoint."""
    print("\n🔍 Testing Health Endpoint...")
    response = requests.get(f"{BASE_URL}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code == 200


def test_agent_base64():
    """Test AI agent with Base64 query."""
    print("\n🤖 Testing AI Agent - Base64 Decode...")
    payload = {
        "query": "Decode this Base64: SGVsbG8gV29ybGQ="
    }
    response = requests.post(f"{BASE_URL}/agent/query", json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code == 200


def test_agent_caesar():
    """Test AI agent with Caesar cipher."""
    print("\n🤖 Testing AI Agent - Caesar Cipher...")
    payload = {
        "query": "What does this Caesar cipher say: Uryyb Jbeyq"
    }
    response = requests.post(f"{BASE_URL}/agent/query", json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code == 200


def test_direct_base64_decode():
    """Test direct Base64 decode tool."""
    print("\n🔧 Testing Direct Tool - Base64 Decode...")
    payload = {
        "params": {
            "encoded_text": "SGVsbG8gV29ybGQ="
        }
    }
    response = requests.post(f"{BASE_URL}/tools/base64/decode", json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code == 200


def test_direct_rot13():
    """Test direct ROT13 tool."""
    print("\n🔧 Testing Direct Tool - ROT13...")
    payload = {
        "params": {
            "text": "Hello World"
        }
    }
    response = requests.post(f"{BASE_URL}/tools/cipher/rot13", json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code == 200


def test_direct_caesar_all_shifts():
    """Test direct Caesar decrypt with all shifts."""
    print("\n🔧 Testing Direct Tool - Caesar Decrypt (all shifts)...")
    payload = {
        "params": {
            "ciphertext": "Uryyb Jbeyq"
        }
    }
    response = requests.post(f"{BASE_URL}/tools/cipher/caesar/decrypt", json=payload)
    print(f"Status: {response.status_code}")
    result = response.json()
    print(f"Response preview (first 200 chars): {str(result)[:200]}...")
    return response.status_code == 200


def test_direct_morse():
    """Test direct Morse code decode."""
    print("\n🔧 Testing Direct Tool - Morse Decode...")
    payload = {
        "params": {
            "morse": ".... . .-.. .-.. --- / .-- --- .-. .-.. -.."
        }
    }
    response = requests.post(f"{BASE_URL}/tools/morse/decode", json=payload)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    return response.status_code == 200


def test_list_tools():
    """Test listing all available tools."""
    print("\n📋 Testing List Tools...")
    response = requests.get(f"{BASE_URL}/agent/tools")
    print(f"Status: {response.status_code}")
    tools = response.json()
    print(f"Found {len(tools.get('tools', []))} tools")
    for tool in tools.get('tools', [])[:3]:  # Show first 3
        print(f"  - {tool['name']}: {tool['description'][:50]}...")
    return response.status_code == 200


def main():
    """Run all tests."""
    print("="*60)
    print("CTF Agent Backend - Test Suite")
    print("="*60)
    
    tests = [
        ("Health Check", test_health),
        ("List Tools", test_list_tools),
        ("Direct Tool - Base64", test_direct_base64_decode),
        ("Direct Tool - ROT13", test_direct_rot13),
        ("Direct Tool - Caesar", test_direct_caesar_all_shifts),
        ("Direct Tool - Morse", test_direct_morse),
    ]
    
    # Only test agent if user wants (requires API keys)
    print("\n⚠️  Agent tests require Ollama and Gemini API key")
    agent_tests = input("Run AI agent tests? (y/n): ").lower() == 'y'
    
    if agent_tests:
        tests.extend([
            ("AI Agent - Base64", test_agent_base64),
            ("AI Agent - Caesar", test_agent_caesar),
        ])
    
    results = []
    for name, test_func in tests:
        try:
            success = test_func()
            results.append((name, "✅ PASS" if success else "❌ FAIL"))
        except Exception as e:
            print(f"Error: {e}")
            results.append((name, f"❌ ERROR: {str(e)[:50]}"))
    
    print("\n" + "="*60)
    print("Test Results")
    print("="*60)
    for name, result in results:
        print(f"{name:30} {result}")
    print("="*60)


if __name__ == "__main__":
    main()
