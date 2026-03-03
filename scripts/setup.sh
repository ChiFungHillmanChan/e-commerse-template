#!/bin/bash
set -e

echo "🏪 E-Commerce Template Setup"
echo "=============================="
echo ""

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "❌ pnpm is required. Install with: npm install -g pnpm"; exit 1; }

echo "✅ Prerequisites check passed"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Copy env file if it doesn't exist
if [ ! -f .env.local ]; then
  cp .env.local.example .env.local
  echo "📝 Created .env.local from template"
  echo "   Please edit .env.local with your credentials"
else
  echo "📝 .env.local already exists, skipping"
fi

echo ""
echo "=============================="
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Edit .env.local with your Supabase and Stripe credentials"
echo "  2. Set up Supabase database (see docs/SETUP.md)"
echo "  3. Run: pnpm dev"
echo ""
echo "📖 Full setup guide: docs/SETUP.md"
