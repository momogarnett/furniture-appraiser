#!/bin/bash
# ════════════════════════════════════════════════════════
#  Furniture Appraiser — One-Command Deploy Script
#  Runs on Mac or Linux. On Windows, see deploy-windows.txt
# ════════════════════════════════════════════════════════
set -e

echo ""
echo "🪑 Furniture Appraiser — Deploy Setup"
echo "══════════════════════════════════════"
echo ""

# ── Step 1: Check Node.js ─────────────────────────────
if ! command -v node &> /dev/null; then
  echo "❌ Node.js is not installed."
  echo "   Download it from: https://nodejs.org (choose the LTS version)"
  exit 1
fi
echo "✓ Node.js $(node --version)"

# ── Step 2: Install dependencies ─────────────────────
echo ""
echo "📦 Installing project dependencies..."
npm install
echo "✓ Dependencies installed"

# ── Step 3: Vercel CLI (via npx — no global install needed) ──
echo ""
echo "🔧 Vercel CLI ready (using npx — no install needed)"

# ── Step 4: Set up GitHub repo ────────────────────────
echo ""
echo "📁 Setting up Git..."
if [ ! -d ".git" ]; then
  git init
  git add .
  git commit -m "Initial commit: Furniture Appraiser"
  git branch -M main
  echo "✓ Git initialized"
else
  echo "✓ Git already initialized"
fi

echo ""
echo "══════════════════════════════════════"
echo "Next: Create your GitHub repo"
echo "══════════════════════════════════════"
echo ""
echo "1. Open: https://github.com/new"
echo "2. Repository name: furniture-appraiser"
echo "3. Set to: Private"
echo "4. Do NOT check any 'Initialize' boxes"
echo "5. Click 'Create repository'"
echo ""
read -p "Paste the repo URL GitHub gives you (looks like https://github.com/momogarnett/furniture-appraiser.git): " REPO_URL
echo ""

if [ -z "$REPO_URL" ]; then
  echo "⚠️  No URL entered. You can add the remote manually later:"
  echo "   git remote add origin YOUR_REPO_URL"
  echo "   git push -u origin main"
else
  git remote remove origin 2>/dev/null || true
  git remote add origin "$REPO_URL"
  git push -u origin main
  echo "✓ Code pushed to GitHub!"
fi

# ── Step 5: Deploy to Vercel ──────────────────────────
echo ""
echo "══════════════════════════════════════"
echo "Deploying to Vercel..."
echo "══════════════════════════════════════"
echo ""
echo "When Vercel asks:"
echo "  • Set up and deploy? → Yes"
echo "  • Which scope? → Rachael's projects"
echo "  • Link to existing project? → No"
echo "  • Project name? → furniture-appraiser (or press Enter)"
echo "  • Directory? → ./ (press Enter)"
echo ""

npx vercel@latest

echo ""
echo "══════════════════════════════════════"
echo "✅ Almost done! One last step:"
echo "══════════════════════════════════════"
echo ""
echo "Add your Anthropic API key to Vercel:"
echo ""
echo "1. Go to: https://vercel.com/rachaels-projects-c96910b0/furniture-appraiser/settings/environment-variables"
echo "2. Click 'Add New'"
echo "3. Key:   ANTHROPIC_API_KEY"
echo "4. Value: your Anthropic API key (starts with sk-ant-...)"
echo "5. Check: Production, Preview, Development"
echo "6. Click Save"
echo "7. Go to Deployments tab and click 'Redeploy'"
echo ""
echo "Then connect GitHub for auto-deploy:"
echo "1. Go to: https://vercel.com/rachaels-projects-c96910b0/furniture-appraiser/settings/git"
echo "2. Click 'Connect Git Repository'"
echo "3. Select GitHub → furniture-appraiser"
echo "4. Save — from now on every git push auto-deploys! 🚀"
echo ""
echo "🪑 You're live. Go find some furniture."
