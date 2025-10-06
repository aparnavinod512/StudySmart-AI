# Authentication Guide - Postman Collection

Complete guide for using the authenticated Ollama Document Summarizer API with Postman.

## 📦 Collection Files

- `ollama-summarizer-auth.postman_collection.json` - **NEW: Full collection with authentication**
- `ollama-summarizer.postman_collection.json` - Original collection (legacy, no auth)
- `README.md` - Original API documentation
- `AUTH-GUIDE.md` - This authentication guide

## 🚀 Quick Start

### 1. Import the Collection

1. Open Postman
2. Click **Import**
3. Select `ollama-summarizer-auth.postman_collection.json`
4. Collection will appear with authentication support

### 2. Automatic Token Management

The collection includes **enhanced automatic token management**:
- ✅ Login/Register automatically saves JWT token to environment AND collection variables
- ✅ Token is automatically included in Authorization header for all protected endpoints
- ✅ No manual copying/pasting required
- ✅ Pre-request validation warns if token is missing
- ✅ Detailed console logging for debugging
- ✅ Error handling for expired/invalid tokens (401/403)

### 3. Environment Variables

The collection uses these variables (auto-managed):

| Variable | Description | Auto-Saved |
|----------|-------------|------------|
| `base_url` | API server URL | ❌ Manual |
| `auth_token` | JWT Bearer token | ✅ Yes (login/register) |
| `file_id` | Uploaded file ID | ✅ Yes (upload) |
| `conversation_id` | Conversation ID | ✅ Yes (start conversation) |

## 🔐 Authentication Flow

### Step 1: Register or Login

**Option A: Register New User**
```
POST /auth/register
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

**Option B: Login (Use Default Admin)**
```
POST /auth/login
{
  "email": "admin@example.com",
  "password": "admin123"
}
```

**Both return:**
- User object with role information
- JWT token

**Auto-Save Script in Postman:**
```javascript
// Automatically runs after successful login/register
if (pm.response.code === 200 || pm.response.code === 201) {
    const jsonData = pm.response.json();

    // Save to both environment and collection variables
    pm.environment.set("auth_token", jsonData.token);
    pm.collectionVariables.set("auth_token", jsonData.token);

    // Detailed console output
    console.log("✅ Token saved and ready to use!");
    console.log("👤 User:", jsonData.user.name);
    console.log("👥 Role:", jsonData.user.role);
}
```

### Step 2: Use Protected Endpoints

All subsequent requests automatically include:
```
Authorization: Bearer {{auth_token}}
```

No manual token copying needed! 🎉

### Step 3: Upload & Use

1. **Upload Document** → `file_id` auto-saved
2. **Start Conversation** → `conversation_id` auto-saved
3. **Ask Questions** → Uses saved IDs automatically

## 📋 Complete Workflow Example

### 1️⃣ Login as Admin
```
Request: POST /auth/login
Body: { "email": "admin@example.com", "password": "admin123" }

✅ Token auto-saved to environment
```

### 2️⃣ Upload Document
```
Request: POST /upload
Headers: Authorization: Bearer {{auth_token}} (automatic)
Body: file = document.pdf

✅ file_id auto-saved
✅ File owned by current user
```

### 3️⃣ Start Conversation
```
Request: POST /conversation/start
Headers: Authorization: Bearer {{auth_token}} (automatic)
Body: { "fileId": "{{file_id}}" }

✅ conversation_id auto-saved
✅ Conversation owned by current user
```

### 4️⃣ Ask Questions
```
Request: POST /conversation/chat
Headers: Authorization: Bearer {{auth_token}} (automatic)
Body: {
  "conversationId": "{{conversation_id}}",
  "question": "What is this document about?"
}

✅ Access verified automatically
✅ Response based on user's file
```

## 👥 User Roles & Access Control

### Regular User (role: "user")
- ✅ Can upload files
- ✅ Can create conversations
- ✅ Can access **only their own** files & conversations
- ❌ Cannot access other users' data
- ❌ Cannot access admin endpoints

### Admin (role: "admin")
- ✅ All user permissions
- ✅ Can access **all** files & conversations
- ✅ Can manage users (list, update roles, deactivate)
- ✅ Can change user roles
- ✅ Full system access

### Moderator (role: "moderator")
- ✅ Same as regular user
- 🔄 Can be extended with custom permissions

## 🔑 Admin Account

**Default Credentials:**
- Email: `admin@example.com`
- Password: `admin123`
- Role: `admin`

⚠️ **IMPORTANT:** Change password after first login using `PUT /auth/password`

## 📚 Authentication Endpoints

### Public Endpoints (No Auth Required)

| Endpoint | Description |
|----------|-------------|
| `POST /auth/register` | Register new user |
| `POST /auth/login` | Login (get token) |
| `GET /health` | Health check |
| `GET /` | API info |

### Protected Endpoints (Auth Required)

| Endpoint | Access |
|----------|--------|
| `GET /auth/me` | Current user |
| `PUT /auth/profile` | Update profile |
| `PUT /auth/password` | Change password |
| `POST /upload` | Upload file (saves userId) |
| `POST /conversation/*` | All conversation endpoints |
| `POST /qa` | Q&A endpoints |
| `GET /files` | List files (filtered by user) |

### Admin-Only Endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /auth/users` | List all users |
| `PUT /auth/users/:userId/role` | Change user role |
| `DELETE /auth/users/:userId` | Deactivate user |

## 🔄 Token Lifecycle

### Token Duration
- Default: **7 days** (configurable via `JWT_EXPIRES_IN`)
- Stored in environment as `{{auth_token}}`

### Token Refresh
- No automatic refresh (implement if needed)
- Login again to get fresh token

### Token Expiry Handling

The collection includes automatic error detection:

```javascript
// Auto-runs on every response
if (pm.response.code === 401) {
    console.error('❌ Token expired or invalid');
    console.log('💡 Login again to get a fresh token');
}
```

**When token expires:**
1. You'll see 401 Unauthorized responses
2. Console shows helpful error message
3. Run Login request again
4. New token is auto-saved
5. Continue using API

## 🛡️ Access Control Examples

### Example 1: User A uploads file
```
User A (user@example.com) uploads document.pdf
→ File saved with userId: "user-a-uuid"
→ Only User A can access this file
→ Admin can also access (admin override)
```

### Example 2: User B tries to access User A's file
```
User B requests file owned by User A
→ 403 Forbidden
→ Message: "You do not have access to this file"
```

### Example 3: Admin accesses any file
```
Admin requests any file
→ ✅ Access granted (admin role)
→ Can see all files with ownership info
```

## 🧪 Testing Scenarios

### Scenario 1: Multi-User Testing

1. **Register User 1**
   ```
   POST /auth/register
   { "email": "user1@test.com", "password": "pass1", "name": "User 1" }
   ```

2. **Upload file as User 1**
   ```
   POST /upload (with User 1's token)
   ```

3. **Register User 2**
   ```
   POST /auth/register
   { "email": "user2@test.com", "password": "pass2", "name": "User 2" }
   ```

4. **Try to access User 1's file as User 2**
   ```
   POST /conversation/start
   { "fileId": "<user-1-file-id>" }
   → Should get 403 Forbidden ✅
   ```

5. **Login as Admin**
   ```
   POST /auth/login
   { "email": "admin@example.com", "password": "admin123" }
   ```

6. **Access User 1's file as Admin**
   ```
   POST /conversation/start
   { "fileId": "<user-1-file-id>" }
   → Should succeed ✅
   ```

### Scenario 2: Role Management

1. **Login as Admin**
2. **List all users**
   ```
   GET /auth/users
   → See all registered users
   ```

3. **Promote User 1 to Moderator**
   ```
   PUT /auth/users/<user-1-id>/role
   { "role": "moderator" }
   ```

4. **Verify role change**
   ```
   GET /auth/users
   → User 1 now shows role: "moderator"
   ```

### Scenario 3: Password Change

1. **Login**
2. **Change password**
   ```
   PUT /auth/password
   {
     "currentPassword": "admin123",
     "newPassword": "newSecurePassword123"
   }
   ```

3. **Logout (clear token manually)**
4. **Login with new password**
   ```
   POST /auth/login
   { "email": "admin@example.com", "password": "newSecurePassword123" }
   ```

## 🐛 Common Issues & Solutions

### Issue 1: 401 Unauthorized on Protected Endpoints

**Cause:** Missing or invalid token

**Solutions:**
1. Check if `{{auth_token}}` variable is set
2. Login again to get fresh token
3. Ensure Authorization header is enabled

### Issue 2: 403 Forbidden on File/Conversation Access

**Cause:** Trying to access another user's resources

**Solutions:**
1. Verify you own the file/conversation
2. Check fileId/conversationId is correct
3. Login as admin to access all resources

### Issue 3: Token Not Auto-Saving

**Cause:** Test script not running or environment not created

**Solutions:**
1. **Create Postman Environment:**
   - Click "Environments" in left sidebar
   - Click "+" to create new environment
   - Name it (e.g., "Local Development")
   - Select it from dropdown in top-right
2. Check test script is enabled in request
3. Verify response is successful (200/201)
4. **Open Postman Console** (View → Show Postman Console) to see detailed logs
5. Manually set `{{auth_token}}` in environment if needed

**How to View Console Logs:**
1. Open Postman Console: `View → Show Postman Console` (or `Cmd/Ctrl + Alt + C`)
2. Run Login or Register request
3. You'll see detailed output like:
   ```
   ✅ Login successful!
   🔑 Token saved to environment: eyJhbGciOiJIUzI1NiIsInR5cCI...
   👤 User: Admin User
   📧 Email: admin@example.com
   👥 Role: admin
   🕐 Last Login: 2024-10-04T10:30:00.000Z

   💡 Token will be automatically used in all protected endpoints
   ```

### Issue 4: Can't Access Admin Endpoints

**Cause:** Not logged in as admin

**Solutions:**
1. Login as admin (admin@example.com)
2. Or have admin promote your account
3. Check `user.role` in profile response

## 📊 Response Status Codes

### Success Codes
- `200 OK` - Request successful
- `201 Created` - Resource created (register)

### Client Error Codes
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Invalid/missing token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - User already exists

### Server Error Codes
- `500 Internal Server Error` - Server issue

## 🔒 Security Best Practices

### For Development
1. ✅ Use default admin for testing
2. ✅ Create test users for multi-user scenarios
3. ✅ Test access control thoroughly
4. ✅ Clear tokens after testing

### For Production
1. ⚠️ **Change JWT_SECRET** to strong random value
2. ⚠️ **Change admin password** immediately
3. ⚠️ Use HTTPS for all requests
4. ⚠️ Implement token refresh mechanism
5. ⚠️ Set up rate limiting
6. ⚠️ Enable CORS for specific domains only

## 📝 Environment Setup

### Local Development
```
base_url = http://localhost:3000
```

### Production
```
base_url = https://your-domain.com
```

### Team Sharing
1. Export environment (without sensitive tokens)
2. Share collection + clean environment
3. Each team member logs in separately
4. Tokens are user-specific

## 🎯 Quick Reference

### Most Common Flow
```
1. POST /auth/login → get token (auto-saved)
2. POST /upload → upload file (auto-saves file_id)
3. POST /conversation/start → start chat (auto-saves conversation_id)
4. POST /conversation/chat → ask questions
5. GET /conversations → see all your conversations
```

### Admin Flow
```
1. POST /auth/login (as admin)
2. GET /auth/users → see all users
3. PUT /auth/users/:userId/role → manage roles
4. GET /files → see all files (all users)
5. GET /conversations → see all conversations
```

### User Management Flow
```
1. POST /auth/register → create account
2. GET /auth/me → verify account
3. PUT /auth/profile → update info
4. PUT /auth/password → change password
```

## 📚 Additional Resources

- Main API Docs: `README.md`
- Original Collection: `ollama-summarizer.postman_collection.json`
- Server Code: `/src/routes/auth.js`
- Middleware: `/src/middleware/auth.js`

## 🎉 Happy Testing!

The collection is designed to make authentication seamless. Just login once and let the automatic token management handle the rest!

**Questions or Issues?**
- Check server logs for detailed errors
- Verify MongoDB is running
- Ensure Ollama is accessible
- Review environment variables

---

**Pro Tip:** Use Postman environments to switch between dev/staging/production seamlessly! 🚀
