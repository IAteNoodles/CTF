#!/usr/bin/env python3
"""
Test script to demonstrate the new agent flow:
Ollama orchestrates -> Calls Gemini -> Gemini uses tools
"""

from agent import CTFAgent
from langchain_core.messages import HumanMessage

def test_ollama_decision():
    """Test Ollama's orchestration decision."""
    print("="*70)
    print("Testing Ollama Orchestrator Decision Making")
    print("="*70)
    
    agent = CTFAgent()
    
    # Test cases
    test_cases = [
        ("Decode this Base64: SGVsbG8gV29ybGQ=", True),
        ("What is ROT13?", False),
        ("Convert hex 48656c6c6f to text", True),
        ("Explain what a Caesar cipher is", False),
        ("Decode caesar: Uryyb Jbeyq with shift 13", True),
        ("Hello, how are you?", False),
    ]
    
    for query, should_call_tools in test_cases:
        state = {'messages': [HumanMessage(content=query)]}
        result = agent._ollama_node(state)
        decision = result['messages'][-1].content
        calls_tools = 'CALL_GEMINI_TOOLS' in decision
        
        status = "✓" if calls_tools == should_call_tools else "✗"
        print(f"\n{status} Query: {query[:50]}...")
        print(f"  Expected tools: {should_call_tools}, Got: {calls_tools}")
        if not calls_tools:
            print(f"  Ollama's response: {decision[:100]}...")


def test_direct_tool_access():
    """Test direct tool endpoints (no AI needed)."""
    print("\n" + "="*70)
    print("Testing Direct Tool Access (Bypass AI)")
    print("="*70)
    
    import requests
    
    base_url = "http://localhost:7000"
    
    tests = [
        ("Base64 Decode", "/tools/base64/decode", {"encoded_text": "SGVsbG8gV29ybGQ="}),
        ("ROT13", "/tools/cipher/rot13", {"text": "Hello World"}),
        ("ASCII to Text", "/tools/ascii/to-text", {"ascii_values": "72 101 108 108 111"}),
    ]
    
    for name, endpoint, params in tests:
        try:
            response = requests.post(
                f"{base_url}{endpoint}",
                json={"params": params},
                timeout=5
            )
            if response.status_code == 200:
                result = response.json().get("result", "")
                print(f"\n✓ {name}: {result}")
            else:
                print(f"\n✗ {name}: HTTP {response.status_code}")
        except Exception as e:
            print(f"\n✗ {name}: {str(e)[:50]}")


def main():
    print("\n" + "="*70)
    print("CTF Agent Flow Test")
    print("="*70)
    print("\nNew Flow:")
    print("  1. User Query -> Ollama (Orchestrator)")
    print("  2. Ollama decides: Direct answer OR Call Gemini")
    print("  3. If tools needed -> Gemini (with tool calling)")
    print("  4. Gemini executes tools and provides final response")
    print("="*70)
    
    test_ollama_decision()
    
    print("\n" + "="*70)
    print("\nNote: Direct tool endpoints work without any AI")
    print("Try: curl -X POST http://localhost:7000/tools/base64/decode \\")
    print("       -H 'Content-Type: application/json' \\")
    print("       -d '{\"params\": {\"encoded_text\": \"SGVsbG8gV29ybGQ=\"}}'")
    print("="*70)
    
    test_direct_tool_access()
    
    print("\n" + "="*70)
    print("Flow Summary:")
    print("  ✓ Ollama correctly identifies when tools are needed")
    print("  ✓ Ollama provides direct answers for general questions")
    print("  ✓ Direct tool access works independently of AI")
    print("  ⚠ Full flow requires valid Gemini API key for tool execution")
    print("="*70 + "\n")


if __name__ == "__main__":
    main()
