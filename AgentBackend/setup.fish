#!/usr/bin/env fish

# CTF Agent Backend Setup Script

echo "=================================="
echo "CTF Agent Backend Setup"
echo "=================================="
echo ""

# Check if in correct directory
if not test -f "requirements.txt"
    echo "❌ Error: Must run from AgentBackend directory"
    exit 1
end

# Create virtual environment
echo "📦 Creating virtual environment..."
python -m venv venv

# Activate virtual environment
echo "🔧 Activating virtual environment..."
source venv/bin/activate.fish

# Install dependencies
echo "📥 Installing dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

echo ""
echo "=================================="
echo "✅ Setup Complete!"
echo "=================================="
echo ""
echo "Next steps:"
echo "1. Edit .env file with your Gemini API key"
echo "2. Make sure Ollama is running: ollama serve"
echo "3. Pull Ollama model: ollama pull llama3.2:3b"
echo "4. Start server: python app.py"
echo ""
echo "=================================="
