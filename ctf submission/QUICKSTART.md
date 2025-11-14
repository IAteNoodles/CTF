# CTF Submission Portal - Quick Start

## Run with Python (Lightweight - No npm needed!)

### Requirements:
- Python 3.7 or higher

### Installation:
```bash
pip install flask flask-cors
```

### Run:
```bash
python app.py
```

Then open: http://localhost:3000

---

## Sample Flags to Test:
- `flag{welcome_to_ctf}` - 100 points
- `flag{you_found_me}` - 200 points
- `flag{h4ck3r_m0d3}` - 300 points
- `flag{sql_injection_master}` - 400 points
- `flag{xss_detected}` - 500 points

## How It Works:

### Disqualification Logic:
- ✅ **Correct flag** → Failed attempts reset to 0
- ❌ **Wrong flag** → Failed attempts +1
- 🚫 **3 consecutive wrong flags** → DISQUALIFIED

### Test Scenarios:
1. Submit 3 wrong flags → Gets DISQUALIFIED
2. Submit 2 wrong + 1 correct → Counter resets, user continues
3. Submit wrong + correct + wrong + correct → Counter resets after each correct

---

**Made with 💀 for CTF enthusiasts**
