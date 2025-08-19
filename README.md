# Grubly Platform

A comprehensive food delivery platform built with React, TypeScript, and Firebase.

## Firestore Security Rules

### Overview
The platform uses Firestore security rules to protect data access and ensure proper authorization.

### Current Rules (Draft - Not Too Restrictive Yet)

#### User Documents (`/users/{uid}`)
- Users can only read/write their own user documents
- Full CRUD access for authenticated users to their own data

#### Restaurant Documents (`/restaurants/{rid}`)
- **Read**: Public access (anyone can view restaurant info)
- **Create**: Any authenticated user can create restaurants
- **Update/Delete**: Only restaurant owners can modify their restaurants
- **Menu Items**: Public read, owner-only write access

#### Order Documents (`/orders/{orderId}`)
- **Create**: Customers can create orders for themselves
- **Read**: Any authenticated user (will tighten later by ownership)
- **Update**: Any authenticated user (will tighten later for status changes)

### Deployment

```bash
# Make sure you have Firebase CLI installed
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase project (if not already done)
firebase init firestore

# Deploy rules
./deploy-firestore-rules.sh
```

### Future Tightening

These rules are intentionally permissive for development. In production, consider:

1. **Order Read Access**: Restrict to restaurant owners and order customers only
2. **Order Update Access**: Only restaurant owners can change order status
3. **Restaurant Creation**: Add validation for business verification
4. **Rate Limiting**: Prevent abuse of public endpoints

### Rule Structure

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    // Helper functions for common checks
    function isSignedIn() { return request.auth != null; }
    function isSelf(uid) { return isSignedIn() && request.auth.uid == uid; }
    
    // Document-specific rules with proper nesting
    match /users/{uid} { ... }
    match /restaurants/{rid} { ... }
    match /orders/{orderId} { ... }
  }
}
```

## Email Configuration

### Development Environment
- **Mailtrap Sandbox**: No real email delivery, safe for development
- **Configuration**: Uses `.env.development.local` with Mailtrap credentials
- **Purpose**: Test email flows without sending real emails

### Production Environment  
- **Real SMTP**: Actual email delivery with SPF/DKIM authentication
- **Configuration**: Uses `.env.production.local` with production SMTP credentials
- **Security**: Proper authentication and encryption for production use

### Environment Variables

#### SMTP Configuration
```bash
SMTP_HOST=your-smtp-provider.com
SMTP_PORT=587
SMTP_USER=your_smtp_username
SMTP_PASS=your_smtp_password
SMTP_FROM=noreply@yourdomain.com
SMTP_SECURE=false
```

#### Firebase Configuration
```bash
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

### Setup Instructions

1. **Development**: Copy `.env.development.local` and update with your Mailtrap credentials
2. **Production**: Copy `.env.production.example` to `.env.production.local` and fill in real SMTP details
3. **Never commit** `.env.production.local` with real credentials
4. **Restart dev server** after updating environment variables

### Email Service Integration

The platform automatically detects the environment and configures email services accordingly:
- **Dev**: Firebase Auth uses Mailtrap for password reset emails
- **Prod**: Firebase Auth uses configured SMTP for real email delivery

## Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Configure environment variables
4. Start development server: `npm start`
5. Build for production: `npm run build`

## Tech Stack

- React 18 with TypeScript
- Firebase Authentication & Firestore
- Tailwind CSS with custom design system
- React Router for navigation
- Environment-based configuration
