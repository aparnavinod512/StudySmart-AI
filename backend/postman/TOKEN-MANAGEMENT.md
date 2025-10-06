# Automatic Token Management in Postman

This document explains how JWT tokens are automatically managed in the Ollama Document Summarizer Postman collection.

## 🎯 How It Works

### 1. **Login or Register**
When you successfully login or register, the collection automatically:

```javascript
// Test script runs automatically after response
if (pm.response.code === 200 || pm.response.code === 201) {
    const jsonData = pm.response.json();

    // Save to BOTH locations for maximum compatibility
    pm.environment.set("auth_token", jsonData.token);
    pm.collectionVariables.set("auth_token", jsonData.token);

    // Show helpful console output
    console.log("✅ Token saved and ready!");
}
```

### 2. **Token Storage Locations**

The token is saved to **TWO** locations:

| Location | Variable Name | Usage |
|----------|---------------|-------|
| **Environment Variable** | `auth_token` | Primary storage (recommended) |
| **Collection Variable** | `auth_token` | Fallback for compatibility |

**Why both?**
- Environment variables are user/workspace specific (best for teams)
- Collection variables are embedded in the collection (good for single users)
- Having both ensures the token works regardless of your Postman setup

### 3. **Automatic Authorization Header**

All protected endpoints inherit the collection-level auth configuration:

```json
{
  "auth": {
    "type": "bearer",
    "bearer": [
      {
        "key": "token",
        "value": "{{auth_token}}",
        "type": "string"
      }
    ]
  }
}
```

This means **every request** automatically includes:
```
Authorization: Bearer {{auth_token}}
```

### 4. **Pre-Request Validation**

Before each request, the collection checks if a token exists:

```javascript
const token = pm.environment.get('auth_token') ||
              pm.collectionVariables.get('auth_token');

if (!token && requiresAuth) {
    console.warn('⚠️  No auth token found. Please login first.');
}
```

### 5. **Post-Response Error Handling**

After each response, the collection checks for auth errors:

```javascript
if (pm.response.code === 401) {
    console.error('❌ Authentication failed - Token expired or invalid');
    console.log('💡 Try logging in again to get a fresh token');
}

if (pm.response.code === 403) {
    console.error('❌ Access forbidden - Insufficient permissions');
    console.log('💡 This requires admin role or resource ownership');
}
```

## 🔄 Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ 1. User sends Login/Register request                        │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Server responds with JWT token                           │
│    { "token": "eyJhbGci...", "user": {...} }                │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Test script automatically runs                           │
│    ✅ Saves to pm.environment.set("auth_token")            │
│    ✅ Saves to pm.collectionVariables.set("auth_token")    │
│    ✅ Logs success message to console                      │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. User makes protected request (e.g., Upload file)         │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. Pre-request script checks token exists                   │
│    ⚠️  Warns if missing                                     │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. Collection auth adds header automatically                │
│    Authorization: Bearer {{auth_token}}                     │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. Request sent to server with token                        │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 8. Post-response script checks for errors                   │
│    ❌ 401 → Token expired, login again                     │
│    ❌ 403 → Insufficient permissions                       │
│    ✅ 200 → Success!                                        │
└─────────────────────────────────────────────────────────────┘
```

## 📋 What Gets Auto-Saved?

| Endpoint | Variable Saved | Example Value |
|----------|---------------|---------------|
| `POST /auth/register` | `auth_token` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `POST /auth/login` | `auth_token` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `POST /upload` | `file_id` | `550e8400-e29b-41d4-a716-446655440000` |
| `POST /conversation/start` | `conversation_id` | `a1b2c3d4-e5f6-7890-abcd-ef1234567890` |

## 🎨 Console Output Examples

### Successful Login
```
✅ Login successful!
🔑 Token saved to environment: eyJhbGciOiJIUzI1NiIsInR5cCI...
👤 User: Admin User
📧 Email: admin@example.com
👥 Role: admin
🕐 Last Login: 2024-10-04T10:30:00.000Z

💡 Token will be automatically used in all protected endpoints
```

### Successful Registration
```
✅ Registration successful!
🔑 Token saved to environment: eyJhbGciOiJIUzI1NiIsInR5cCI...
👤 User ID: 550e8400-e29b-41d4-a716-446655440000
📧 Email: user@example.com
👥 Role: user

💡 Token will be automatically used in all protected endpoints
```

### Token Expired (401 Error)
```
❌ Authentication failed - Token expired or invalid
💡 Try logging in again to get a fresh token
```

### Access Denied (403 Error)
```
❌ Access forbidden - Insufficient permissions
💡 This action requires admin role or resource ownership
```

### Missing Token Warning
```
⚠️  No auth token found. Please login or register first.
```

## 🛠️ Setup Instructions

### 1. Create a Postman Environment

**Why?** Environment variables are the recommended way to store tokens in Postman.

**Steps:**
1. Click **Environments** in the left sidebar
2. Click **"+"** to create a new environment
3. Name it (e.g., "Local Development")
4. **Select it** from the dropdown in the top-right corner
5. That's it! The collection will automatically save tokens here

### 2. Import the Collection

1. Import `ollama-summarizer-auth.postman_collection.json`
2. Make sure your environment is selected
3. Done! Everything is pre-configured

### 3. First Request - Login

1. Open **Authentication → Login**
2. Click **Send**
3. Open **Postman Console** (`View → Show Postman Console` or `Cmd/Ctrl + Alt + C`)
4. You'll see the token being saved automatically

### 4. Test Protected Endpoint

1. Try any protected endpoint (e.g., **Document Upload → Upload Document**)
2. Notice the **Authorization** tab shows `Bearer Token` inherited from parent
3. The token is automatically included - no manual work needed!

## 🔍 Debugging Token Issues

### Check if Token is Saved

**Option 1: Environment Tab**
1. Click **Environments** in left sidebar
2. Select your active environment
3. Look for `auth_token` variable
4. You should see the JWT value

**Option 2: Postman Console**
1. Open console: `View → Show Postman Console`
2. Look for the success message after login/register
3. Token value is displayed (first 30 characters)

**Option 3: Quick Look Variables**
1. Click the **eye icon** (👁️) in top-right
2. View current environment and collection variables
3. Check `auth_token` is set

### Manually Set Token (If Needed)

If auto-save isn't working:

1. Click **Environments** in left sidebar
2. Select your environment
3. Add variable:
   - **Variable:** `auth_token`
   - **Type:** `default`
   - **Initial Value:** (paste your token here)
   - **Current Value:** (paste your token here)
4. Save the environment

### Check Request Auth Configuration

1. Open any protected endpoint
2. Go to **Authorization** tab
3. You should see:
   - **Type:** Bearer Token
   - **Token:** `{{auth_token}}`
   - Gray text: "This request is using Bearer Token from collection"

## 🎯 Best Practices

### ✅ DO

- ✅ Create and select a Postman environment before making requests
- ✅ Use the login endpoint to get a fresh token
- ✅ Check Postman Console for detailed logs
- ✅ Let the collection handle token management automatically
- ✅ Keep your environment selected (check top-right dropdown)

### ❌ DON'T

- ❌ Manually copy/paste tokens between requests
- ❌ Override the Authorization header in individual requests
- ❌ Share your environment file with sensitive tokens
- ❌ Commit environment files to version control

## 🔒 Security Notes

### Token Lifecycle

- **Expiration:** 7 days (configurable via `JWT_EXPIRES_IN`)
- **Renewal:** Login again when expired (no refresh endpoint yet)
- **Storage:** Saved in Postman environment (local to your machine)

### Token Security

- ✅ Tokens are user-specific (don't share)
- ✅ Tokens expire automatically
- ✅ Tokens are validated on every request
- ⚠️ Environment files may contain sensitive data
- ⚠️ Don't commit `.postman_environment.json` to git

### Environment Sharing

When sharing the collection with team members:

1. **Export collection** (without environment)
2. **Create environment template** with empty values:
   ```json
   {
     "auth_token": "",
     "file_id": "",
     "conversation_id": "",
     "base_url": "http://localhost:3000"
   }
   ```
3. Each team member logs in separately to get their own token

## 🚀 Quick Reference

### Essential Endpoints

| Action | Endpoint | Saves Variable |
|--------|----------|---------------|
| Get token | `POST /auth/login` | `auth_token` |
| New account | `POST /auth/register` | `auth_token` |
| Upload file | `POST /upload` | `file_id` |
| Start chat | `POST /conversation/start` | `conversation_id` |

### Console Shortcuts

- **Open Console:** `Cmd/Ctrl + Alt + C`
- **Clear Console:** Click trash icon in console
- **Filter Console:** Use search box in console

### Variable Locations

1. **Environment Variables** (recommended)
   - Click Environments → Select your env → View variables

2. **Collection Variables** (fallback)
   - Click Collection → Variables tab → View variables

3. **Quick View** (read-only)
   - Click eye icon (👁️) in top-right

## 📚 Related Documentation

- **AUTH-GUIDE.md** - Complete authentication guide with examples
- **README.md** - API documentation and usage examples
- **AUTHENTICATION_IMPLEMENTATION.md** - Technical implementation details

## 💡 Pro Tips

1. **Keep console open** while testing to see real-time logs
2. **Use environment selector** to switch between dev/staging/production
3. **Check pre-request logs** if a request fails unexpectedly
4. **Organize environments** by creating separate ones for different users/roles
5. **Use folders** in Postman to organize related requests

---

**Questions or Issues?**
- Check Postman Console for detailed error messages
- Verify your environment is selected (top-right dropdown)
- Ensure server is running on `http://localhost:3000`
- Review AUTH-GUIDE.md for troubleshooting steps

**Happy Testing! 🎉**
