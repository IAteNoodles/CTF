"""
CTF/Forensics Tools Module
Provides various tools for CTF challenges - text analysis, encoding/decoding, ciphers, etc.
All tools are LangChain compatible.
"""

import base64
import string
from typing import Optional
from langchain_core.tools import tool


@tool
def base64_encode(text: str) -> str:
    """Encode text to Base64 format.
    
    Args:
        text: The text to encode in Base64
        
    Returns:
        Base64 encoded string
    """
    try:
        encoded = base64.b64encode(text.encode()).decode()
        return f"Encoded: {encoded}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def base64_decode(encoded_text: str) -> str:
    """Decode Base64 encoded text back to plain text.
    
    Args:
        encoded_text: The Base64 encoded text to decode
        
    Returns:
        Decoded plain text
    """
    try:
        decoded = base64.b64decode(encoded_text).decode()
        return f"Decoded: {decoded}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def ascii_to_text(ascii_values: str) -> str:
    """Convert ASCII decimal values to text. Accepts space or comma separated values.
    
    Args:
        ascii_values: ASCII values as space or comma separated numbers (e.g., '72 101 108 108 111')
        
    Returns:
        Converted text
    """
    try:
        values = ascii_values.replace(',', ' ').split()
        text = ''.join([chr(int(val)) for val in values])
        return f"Text: {text}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def text_to_ascii(text: str) -> str:
    """Convert text to ASCII decimal values.
    
    Args:
        text: The text to convert to ASCII values
        
    Returns:
        Space-separated ASCII values
    """
    try:
        ascii_values = ' '.join([str(ord(char)) for char in text])
        return f"ASCII: {ascii_values}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def hex_to_text(hex_string: str) -> str:
    """Convert hexadecimal string to text.
    
    Args:
        hex_string: Hexadecimal string to convert (with or without 0x prefix)
        
    Returns:
        Converted text
    """
    try:
        hex_string = hex_string.replace('0x', '').replace(' ', '')
        text = bytes.fromhex(hex_string).decode()
        return f"Text: {text}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def text_to_hex(text: str) -> str:
    """Convert text to hexadecimal representation.
    
    Args:
        text: The text to convert to hexadecimal
        
    Returns:
        Hexadecimal string
    """
    try:
        hex_string = text.encode().hex()
        return f"Hex: {hex_string}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def caesar_cipher_decrypt(ciphertext: str, shift: Optional[int] = None) -> str:
    """Decrypt Caesar cipher. If shift is not provided, tries all 26 possible shifts.
    
    Args:
        ciphertext: The encrypted text to decrypt
        shift: The shift value (optional). If not provided, tries all shifts.
        
    Returns:
        Decrypted text or all possible decryptions
    """
    try:
        def decrypt_with_shift(text, n):
            result = ""
            for char in text:
                if char.isalpha():
                    ascii_offset = 65 if char.isupper() else 97
                    result += chr((ord(char) - ascii_offset - n) % 26 + ascii_offset)
                else:
                    result += char
            return result
        
        if shift is not None:
            decrypted = decrypt_with_shift(ciphertext, shift)
            return f"Decrypted (shift {shift}): {decrypted}"
        else:
            results = []
            for i in range(26):
                decrypted = decrypt_with_shift(ciphertext, i)
                results.append(f"Shift {i}: {decrypted}")
            return "\n".join(results)
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def caesar_cipher_encrypt(plaintext: str, shift: int) -> str:
    """Encrypt text using Caesar cipher with specified shift.
    
    Args:
        plaintext: The text to encrypt
        shift: The shift value for encryption
        
    Returns:
        Encrypted text
    """
    try:
        result = ""
        for char in plaintext:
            if char.isalpha():
                ascii_offset = 65 if char.isupper() else 97
                result += chr((ord(char) - ascii_offset + shift) % 26 + ascii_offset)
            else:
                result += char
        return f"Encrypted (shift {shift}): {result}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def rot13(text: str) -> str:
    """Apply ROT13 cipher (Caesar cipher with shift 13). Works both for encoding and decoding.
    
    Args:
        text: The text to encode or decode using ROT13
        
    Returns:
        ROT13 transformed text
    """
    try:
        result = ""
        for char in text:
            if char.isalpha():
                ascii_offset = 65 if char.isupper() else 97
                result += chr((ord(char) - ascii_offset + 13) % 26 + ascii_offset)
            else:
                result += char
        return f"ROT13: {result}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def morse_code_decode(morse: str) -> str:
    """Decode Morse code to text. Use / or | for word separation.
    
    Args:
        morse: Morse code string (e.g., '.... . .-.. .-.. --- / .-- --- .-. .-.. -..')
        
    Returns:
        Decoded text
    """
    morse_dict = {
        '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E',
        '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J',
        '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O',
        '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T',
        '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y',
        '--..': 'Z', '-----': '0', '.----': '1', '..---': '2',
        '...--': '3', '....-': '4', '.....': '5', '-....': '6',
        '--...': '7', '---..': '8', '----.': '9'
    }
    
    try:
        words = morse.split('/')
        if len(words) == 1:
            words = morse.split('|')
        
        decoded_words = []
        for word in words:
            letters = word.strip().split()
            decoded_word = ''.join([morse_dict.get(letter, '?') for letter in letters])
            decoded_words.append(decoded_word)
        
        result = ' '.join(decoded_words)
        return f"Decoded: {result}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def morse_code_encode(text: str) -> str:
    """Encode text to Morse code.
    
    Args:
        text: The text to encode in Morse code
        
    Returns:
        Morse code representation
    """
    morse_dict = {
        'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.',
        'F': '..-.', 'G': '--.', 'H': '....', 'I': '..', 'J': '.---',
        'K': '-.-', 'L': '.-..', 'M': '--', 'N': '-.', 'O': '---',
        'P': '.--.', 'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-',
        'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-', 'Y': '-.--',
        'Z': '--..', '0': '-----', '1': '.----', '2': '..---',
        '3': '...--', '4': '....-', '5': '.....', '6': '-....',
        '7': '--...', '8': '---..', '9': '----.'
    }
    
    try:
        words = text.upper().split()
        morse_words = []
        for word in words:
            morse_letters = [morse_dict.get(char, '') for char in word if char.isalnum()]
            morse_words.append(' '.join(morse_letters))
        
        result = ' / '.join(morse_words)
        return f"Morse: {result}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def binary_to_text(binary: str) -> str:
    """Convert binary representation to text.
    
    Args:
        binary: Binary string (space separated bytes or continuous)
        
    Returns:
        Converted text
    """
    try:
        binary = binary.replace(' ', '')
        text = ''.join([chr(int(binary[i:i+8], 2)) for i in range(0, len(binary), 8)])
        return f"Text: {text}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def text_to_binary(text: str) -> str:
    """Convert text to binary representation.
    
    Args:
        text: The text to convert to binary
        
    Returns:
        Binary string
    """
    try:
        binary = ' '.join([format(ord(char), '08b') for char in text])
        return f"Binary: {binary}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def strings_extract(file_path: str, min_length: int = 4) -> str:
    """Extract printable strings from a file (similar to Linux 'strings' command).
    
    Args:
        file_path: Path to the file
        min_length: Minimum string length to extract (default: 4)
        
    Returns:
        List of extracted strings
    """
    try:
        with open(file_path, 'rb') as f:
            data = f.read()
        
        strings_found = []
        current_string = ""
        
        for byte in data:
            char = chr(byte)
            if char in string.printable and char not in '\n\r\t':
                current_string += char
            else:
                if len(current_string) >= min_length:
                    strings_found.append(current_string)
                current_string = ""
        
        if len(current_string) >= min_length:
            strings_found.append(current_string)
        
        result = '\n'.join(strings_found[:50])
        return f"Found {len(strings_found)} strings:\n{result}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def url_encode(text: str) -> str:
    """Encode text to URL format.
    
    Args:
        text: The text to URL encode
        
    Returns:
        URL encoded string
    """
    try:
        from urllib.parse import quote
        encoded = quote(text)
        return f"URL Encoded: {encoded}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def url_decode(encoded_url: str) -> str:
    """Decode URL encoded strings.
    
    Args:
        encoded_url: The URL encoded string to decode
        
    Returns:
        Decoded string
    """
    try:
        from urllib.parse import unquote
        decoded = unquote(encoded_url)
        return f"Decoded: {decoded}"
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def hash_identifier(hash_string: str) -> str:
    """Identify the type of hash based on length and format.
    
    Args:
        hash_string: The hash string to identify
        
    Returns:
        Possible hash type
    """
    try:
        length = len(hash_string.strip())
        if length == 32 and all(c in '0123456789abcdefABCDEF' for c in hash_string):
            return "Possible hash type: MD5 (32 hexadecimal characters)"
        elif length == 40:
            return "Possible hash type: SHA-1 (40 hexadecimal characters)"
        elif length == 64:
            return "Possible hash type: SHA-256 (64 hexadecimal characters)"
        elif length == 128:
            return "Possible hash type: SHA-512 (128 hexadecimal characters)"
        else:
            return f"Unknown hash type (length: {length} characters)"
    except Exception as e:
        return f"Error: {str(e)}"


ALL_TOOLS = [
    base64_encode,
    base64_decode,
    ascii_to_text,
    text_to_ascii,
    hex_to_text,
    text_to_hex,
    caesar_cipher_decrypt,
    caesar_cipher_encrypt,
    rot13,
    morse_code_decode,
    morse_code_encode,
    binary_to_text,
    text_to_binary,
    strings_extract,
    url_encode,
    url_decode,
    hash_identifier,
]
