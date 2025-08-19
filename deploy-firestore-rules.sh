#!/bin/bash

# Deploy Firestore Security Rules
# This script deploys the firestore.rules file to your Firebase project

echo "🚀 Deploying Firestore Security Rules..."

# Check if firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found. Please install it first:"
    echo "   npm install -g firebase-tools"
    echo "   firebase login"
    exit 1
fi

# Check if firebase project is initialized
if [ ! -f ".firebaserc" ]; then
    echo "❌ Firebase project not initialized. Please run:"
    echo "   firebase init firestore"
    exit 1
fi

# Deploy the rules
echo "📝 Deploying rules from firestore.rules..."
firebase deploy --only firestore:rules

if [ $? -eq 0 ]; then
    echo "✅ Firestore rules deployed successfully!"
    echo "🔒 Your database is now protected with the new security rules."
else
    echo "❌ Failed to deploy Firestore rules. Please check the error above."
    exit 1
fi
