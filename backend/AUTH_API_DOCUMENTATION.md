# Authentication API Documentation

This document provides comprehensive documentation for the updated authentication API endpoints with email verification and password reset functionality.

## Table of Contents
- [Overview](#overview)
- [New Features](#new-features)
- [API Endpoints](#api-endpoints)
- [Email Configuration](#email-configuration)
- [Testing](#testing)

## Overview

The authentication system now includes:
- ✅ Password reset functionality
- ✅ Enhanced password validation
- ✅ Secure token-based verification
- ✅ Email notifications for password reset
- ✅ Improved security measures
- ✅ Auto-login after registration

## New Features

### Enhanced Password Validation
All passwords must now:
- Be at least 8 characters long
- Contain at least one uppercase letter
- Contain at least one lowercase letter
- Contain at least one number

### Password Reset
- Users can request a password reset via email
- Reset tokens expire after 1 hour
- Secure token hashing for database storage
- Confirmation email sent after password change

## API Endpoints

### 1. Register User

**Endpoint:** `POST /auth/register`

**Description:** Register a new user account with automatic login.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "name": "John Doe",
  "role": "user"  // Optional: "user" | "admin" | "moderator"
}
```

**Validation:**
- Email: Valid email format required
- Password: Min 8 chars, must contain uppercase, lowercase, and number
- Name: Min 2 characters
- Role: Optional, defaults to "user"

**Success Response (201):**
```json
{
  "message": "User registered successfully",
  "user": {
    "userId": "uuid-here",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user",
    "isActive": true,
    "isEmailVerified": true,
    "createdAt": "2025-01-01T00:00:00.000Z"
  },
  "token": "jwt-token-here"
}
```

**Error Responses:**
- `400`: Missing required fields, invalid email/password format
- `409`: User already exists

---

### 2. Login User

**Endpoint:** `POST /auth/login`

**Description:** Login and receive JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Success Response (200):**
```json
{
  "message": "Login successful",
  "welcomeMessage": "AI-generated personalized welcome message",
  "user": {
    "userId": "uuid-here",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user",
    "isEmailVerified": true,
    "lastLogin": "2025-01-01T00:00:00.000Z"
  },
  "token": "jwt-token-here"
}
```

**Error Responses:**
- `400`: Missing credentials
- `401`: Invalid email or password
- `403`: Account disabled

---

### 3. Forgot Password

**Endpoint:** `POST /auth/forgot-password`

**Description:** Request a password reset link via email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Success Response (200):**
```json
{
  "message": "Password reset link sent. Please check your email."
}
```

**Error Responses:**
- `400`: Missing email

**Note:** For security, the response is generic even if the email doesn't exist.

---

### 4. Reset Password

**Endpoint:** `POST /auth/reset-password`

**Description:** Reset password using token from email.

**Request Body:**
```json
{
  "token": "reset-token-from-email",
  "newPassword": "NewSecurePass123"
}
```

**Success Response (200):**
```json
{
  "message": "Password reset successfully. You can now log in with your new password."
}
```

**Error Responses:**
- `400`: Missing fields, weak password, or invalid/expired token

---

### 5. Get Current User Profile

**Endpoint:** `GET /auth/me`

**Description:** Get current user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Success Response (200):**
```json
{
  "welcomeMessage": "AI-generated personalized message",
  "user": {
    "userId": "uuid-here",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user",
    "isEmailVerified": true
  }
}
```

---

### 6. Update User Profile

**Endpoint:** `PUT /auth/profile`

**Description:** Update user profile information (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Request Body:**
```json
{
  "name": "New Name",
  "email": "newemail@example.com"
}
```

**Success Response (200):**
```json
{
  "message": "Profile updated successfully",
  "user": {
    "userId": "uuid-here",
    "email": "newemail@example.com",
    "name": "New Name"
  }
}
```

**Error Responses:**
- `404`: User not found
- `409`: Email already in use

---

### 7. Change Password

**Endpoint:** `PUT /auth/password`

**Description:** Change user password (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Request Body:**
```json
{
  "currentPassword": "OldPass123",
  "newPassword": "NewSecurePass123"
}
```

**Success Response (200):**
```json
{
  "message": "Password changed successfully"
}
```

**Error Responses:**
- `400`: Missing fields or weak new password
- `401`: Current password incorrect
- `404`: User not found

---

### 8. List All Users (Admin Only)

**Endpoint:** `GET /auth/users`

**Description:** Get list of all users (admin only).

**Headers:**
```
Authorization: Bearer <admin-jwt-token>
```

**Success Response (200):**
```json
{
  "users": [...],
  "count": 10
}
```

---

### 9. Update User Role (Admin Only)

**Endpoint:** `PUT /auth/users/:userId/role`

**Description:** Update user role (admin only).

**Headers:**
```
Authorization: Bearer <admin-jwt-token>
```

**Request Body:**
```json
{
  "role": "admin"  // "user" | "admin" | "moderator"
}
```

---

### 10. Deactivate User (Admin Only)

**Endpoint:** `DELETE /auth/users/:userId`

**Description:** Deactivate a user account (admin only).

**Headers:**
```
Authorization: Bearer <admin-jwt-token>
```

---

## Email Configuration

### Development Mode (Default)

No configuration needed! The system automatically uses Ethereal Email for testing:
- Creates a temporary test account
- Emails are not actually sent
- Preview all emails at: https://ethereal.email
- Check console logs for preview URLs

### Production with Gmail

1. Enable 2-Step Verification in your Google Account
2. Generate an App Password: https://myaccount.google.com/apppasswords
3. Add to `.env`:

```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-16-char-app-password
EMAIL_FROM=StudyAI <noreply@studyai.com>
```

### Production with Custom SMTP

Add to `.env`:

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-smtp-password
EMAIL_FROM=StudyAI <noreply@studyai.com>
```

### Frontend URL Configuration

Set the frontend URL for email links:

```env
APP_URL=http://localhost:3000  # Development
APP_URL=https://yourdomain.com  # Production
```

## Testing

### Test Registration and Login Flow

```bash
# 1. Register new user (auto-login with token)
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123",
    "name": "Test User"
  }'

# Response includes token for immediate use
# Token is automatically stored by frontend

# 2. Or login separately
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123"
  }'
```

### Test Password Reset Flow

```bash
# 1. Request password reset
curl -X POST http://localhost:3000/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com"
  }'

# 2. Check console for Ethereal preview URL
# 3. Get reset token from email

# 4. Reset password
curl -X POST http://localhost:3000/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token": "token-from-email",
    "newPassword": "NewTestPass123"
  }'
```

## Security Features

1. **Token Hashing**: Password reset tokens are hashed before storage
2. **Token Expiration**: Password reset tokens expire after 1 hour
3. **Password Requirements**: Strong password validation enforced
4. **Email Privacy**: Generic responses for security-sensitive operations
5. **Account Status**: Checks for active accounts
6. **JWT Authentication**: Secure token-based authentication
7. **Auto-login**: Users receive JWT token immediately after registration
8. **Rate Limiting Ready**: Structure supports rate limiting (implement as needed)

## Error Handling

All endpoints follow consistent error response format:

```json
{
  "error": "Error Type",
  "message": "Human-readable error message"
}
```

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid credentials)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `409`: Conflict (duplicate resource)
- `500`: Internal Server Error

## Migration Notes

### For Existing Users

All new users are automatically verified (`isEmailVerified: true` by default). No migration needed for new installations.

If upgrading from a previous version with email verification, existing users with `isEmailVerified: false` can be updated with:

```javascript
// backend/src/scripts/migrateExistingUsers.js
import { User } from '../models/User.js';
import mongoose from 'mongoose';

async function migrateExistingUsers() {
  await mongoose.connect(process.env.MONGODB_URI);

  const result = await User.updateMany(
    { isEmailVerified: false },
    { $set: { isEmailVerified: true } }
  );

  console.log(`Verified ${result.modifiedCount} existing users`);
  process.exit(0);
}

migrateExistingUsers();
```

## Support

For issues or questions:
- Check the console logs for detailed error messages
- Review Ethereal email previews in development
- Ensure environment variables are correctly configured
