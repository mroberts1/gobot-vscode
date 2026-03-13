#!/bin/bash
set -e

# GoBot VS Code Extension Build Script

echo "🔨 Building GoBot VS Code Extension..."

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is required but not installed. Please install Node.js"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Compile TypeScript
echo "🔄 Compiling TypeScript..."
npm run compile

# Check if vsce is installed
if ! command -v vsce &> /dev/null; then
    echo "📥 Installing vsce (VS Code packaging tool)..."
    npm install -g @vscode/vsce
fi

# Package as VSIX
echo "📦 Packaging extension..."
vsce package

echo ""
echo "✅ Build complete!"
echo ""
echo "Install with:"
echo "  code --install-extension gobot-vscode-*.vsix"
echo ""
echo "Or publish to marketplace:"
echo "  vsce login [publisher-name]"
echo "  vsce publish"
