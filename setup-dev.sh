#!/bin/bash

# Micro-Arena Local Development Setup Script
# This script sets up MongoDB and installs all dependencies

set -e  # Exit on error

echo "🚀 Micro-Arena Local Development Setup"
echo "======================================="
echo ""

# Check if Docker is installed
if command -v docker &> /dev/null; then
    echo "✅ Docker found"
    
    # Check if MongoDB container exists
    if docker ps -a | grep -q micro-arena-mongo; then
        echo "📦 MongoDB container exists"
        
        # Check if it's running
        if docker ps | grep -q micro-arena-mongo; then
            echo "✅ MongoDB is already running"
        else
            echo "▶️  Starting MongoDB container..."
            docker start micro-arena-mongo
            echo "✅ MongoDB started"
        fi
    else
        echo "📦 Creating MongoDB container..."
        docker run -d \
          --name micro-arena-mongo \
          -p 27017:27017 \
          mongo:7
        echo "✅ MongoDB container created and started"
    fi
    
    echo ""
    echo "MongoDB is running on: mongodb://localhost:27017"
    echo ""
else
    echo "⚠️  Docker not found. Please install Docker or MongoDB manually."
    echo "   See LOCAL_DEV_SETUP.md for instructions."
    echo ""
fi

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "📦 Installing pnpm globally..."
    npm install -g pnpm
    echo "✅ pnpm installed"
else
    echo "✅ pnpm found"
fi

echo ""
echo "📦 Installing dependencies with pnpm..."
echo ""

# Install root dependencies
echo "Installing root workspace..."
pnpm install

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Deploy contract: cd contracts && pnpm run deploy:alfajores"
echo "2. Start backend: cd backend && pnpm run dev"
echo "3. Start mobile app: cd mobile && pnpm start"
echo ""
echo "For more details, see LOCAL_DEV_SETUP.md"
