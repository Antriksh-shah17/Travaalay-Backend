#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Setting up Winston Logger for Travaalay Backend${NC}\n"

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: package.json not found. Please run this script from Travaalay_Backend_Node directory${NC}"
    exit 1
fi

# Step 1: Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"
npm install

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to install dependencies${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Dependencies installed${NC}\n"

# Step 2: Create logs directory structure
echo -e "${BLUE}📁 Creating logs directory structure...${NC}"
mkdir -p logs/success
mkdir -p logs/error
mkdir -p logs/combined
mkdir -p logs/exceptions
mkdir -p logs/rejections

echo -e "${GREEN}✅ Logs directory created${NC}\n"

# Step 3: Verify files
echo -e "${BLUE}✓ Verifying logger files...${NC}"

files=(
    "utils/logger.js"
    "middleware/loggerMiddleware.js"
    "LOGGING_SETUP.md"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✅ $file${NC}"
    else
        echo -e "${RED}❌ $file not found${NC}"
    fi
done

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ Winston Logger Setup Complete!${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════${NC}\n"

echo -e "${BLUE}📝 Quick Start:${NC}"
echo "1. Start the server:"
echo "   npm run dev"
echo ""
echo "2. View logs in real-time:"
echo "   tail -f logs/combined/combined-\$(date +%Y-%m-%d).log"
echo ""
echo "3. Check success logs:"
echo "   tail -f logs/success/success-\$(date +%Y-%m-%d).log"
echo ""
echo "4. Check error logs:"
echo "   tail -f logs/error/error-\$(date +%Y-%m-%d).log"
echo ""
echo -e "${BLUE}📖 For more info, see:${NC}"
echo "   cat LOGGING_SETUP.md"
echo ""
