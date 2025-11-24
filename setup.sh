#!/bin/bash

# XWrite Pro - Quick Setup Script
# This script helps you deploy XWrite Pro quickly

echo "🚀 XWrite Pro - Quick Setup Script"
echo "=================================="
echo ""

# Check if required tools are installed
check_requirements() {
    echo "Checking requirements..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        echo "❌ Node.js is not installed. Please install Node.js 14 or higher."
        exit 1
    fi
    
    # Check Git
    if ! command -v git &> /dev/null; then
        echo "❌ Git is not installed. Please install Git."
        exit 1
    fi
    
    echo "✅ All requirements met!"
    echo ""
}

# Initialize Git repository
init_git() {
    echo "📁 Initializing Git repository..."
    
    if [ -d ".git" ]; then
        echo "Repository already initialized."
    else
        git init
        git add .
        git commit -m "Initial XWrite Pro deployment"
        echo "✅ Git repository initialized!"
    fi
    echo ""
}

# Deploy to different platforms
deploy_to_netlify() {
    echo "🌐 Deploying to Netlify..."
    echo "Please follow these steps:"
    echo "1. Go to https://netlify.com"
    echo "2. Sign up/in to your account"
    echo "3. Click 'New site from Git'"
    echo "4. Connect your Git repository"
    echo "5. Deploy!"
    echo ""
    echo "Alternative: Install Netlify CLI and run 'netlify deploy'"
}

deploy_to_vercel() {
    echo "⚡ Deploying to Vercel..."
    
    if ! command -v vercel &> /dev/null; then
        echo "Installing Vercel CLI..."
        npm install -g vercel
    fi
    
    echo "Running deployment..."
    vercel --prod
}

deploy_to_github_pages() {
    echo "🐙 Deploying to GitHub Pages..."
    echo "Please follow these steps:"
    echo "1. Create a new repository on GitHub"
    echo "2. Push your code to the repository"
    echo "3. Go to Settings > Pages"
    echo "4. Select source branch (main)"
    echo "5. Your site will be available at https://username.github.io/repository-name"
}

# Create optimized build
create_optimized_build() {
    echo "🏗️ Creating optimized build..."
    
    # Create build directory
    mkdir -p build
    
    # Copy all files except development files
    cp -r index.html dashboard.html analytics.html main.js resources build/
    
    # Minify HTML files (if html-minifier is available)
    if command -v html-minifier &> /dev/null; then
        echo "Minifying HTML files..."
        for file in build/*.html; do
            html-minifier --collapse-whitespace --remove-comments --minify-css --minify-js "$file" -o "$file"
        done
    fi
    
    echo "✅ Optimized build created in 'build' directory!"
}

# Main deployment function
deploy() {
    echo "Choose your deployment option:"
    echo "1. Netlify (Recommended)"
    echo "2. Vercel"
    echo "3. GitHub Pages"
    echo "4. Create optimized build only"
    echo ""
    
    read -p "Enter your choice (1-4): " choice
    
    case $choice in
        1)
            deploy_to_netlify
            ;;
        2)
            deploy_to_vercel
            ;;
        3)
            deploy_to_github_pages
            ;;
        4)
            create_optimized_build
            ;;
        *)
            echo "Invalid choice. Please try again."
            ;;
    esac
}

# Setup development environment
setup_dev() {
    echo "🔧 Setting up development environment..."
    
    # Create package.json if it doesn't exist
    if [ ! -f "package.json" ]; then
        cat > package.json << EOF
{
  "name": "xwrite-pro",
  "version": "1.0.0",
  "description": "AI-powered writing assistant for X content creators",
  "scripts": {
    "dev": "python3 -m http.server 8000",
    "build": "bash setup.sh --build-only",
    "deploy": "bash setup.sh"
  },
  "keywords": ["writing", "ai", "content-creation", "analytics"],
  "author": "Your Name",
  "license": "MIT"
}
EOF
    fi
    
    # Create .gitignore
    if [ ! -f ".gitignore" ]; then
        cat > .gitignore << EOF
# Dependencies
node_modules/

# Build outputs
build/
dist/

# Environment files
.env
.env.local

# IDE files
.vscode/
.idea/
*.swp
*.swo

# OS files
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# Dependency directories
node_modules/
jspm_packages/

# Optional npm cache directory
.npm

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# next.js build output
.next

# nuxt.js build output
.nuxt

# vuepress build output
.vuepress/dist

# Serverless directories
.serverless

# FuseBox cache
.fusebox/

# DynamoDB Local files
.dynamodb/
EOF
    fi
    
    echo "✅ Development environment setup complete!"
    echo ""
    echo "You can now run:"
    echo "  npm run dev    - Start development server"
    echo "  npm run build  - Create optimized build"
    echo "  npm run deploy - Deploy to production"
}

# Main menu
main_menu() {
    echo "What would you like to do?"
    echo ""
    echo "1. Deploy to production"
    echo "2. Setup development environment"
    echo "3. Create optimized build"
    echo "4. Exit"
    echo ""
    
    read -p "Enter your choice (1-4): " main_choice
    
    case $main_choice in
        1)
            check_requirements
            init_git
            deploy
            ;;
        2)
            setup_dev
            ;;
        3)
            create_optimized_build
            ;;
        4)
            echo "👋 Goodbye!"
            exit 0
            ;;
        *)
            echo "Invalid choice. Please try again."
            main_menu
            ;;
    esac
}

# Handle command line arguments
case "${1:-}" in
    --deploy)
        check_requirements
        init_git
        deploy
        ;;
    --build-only)
        create_optimized_build
        ;;
    --setup-dev)
        setup_dev
        ;;
    *)
        main_menu
        ;;
esac