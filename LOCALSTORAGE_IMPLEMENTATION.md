# LocalStorage Implementation Guide

## Overview
All authentication data is now stored in localStorage and automatically used in API calls.

## What's Stored in LocalStorage

### 1. **Token** (`token`)
- JWT authentication token
- Automatically added to all API requests via axios interceptor
- Cleared on logout or 401 errors

### 2. **User Info** (`user`)
- Complete user object from backend
- Contains: userId, email, name, role, isActive, isEmailVerified, etc.
- Used throughout the app for user display and permissions

### 3. **Welcome Message** (`welcomeMessage`)
- AI-generated personalized welcome message
- Persists across page refreshes
- Displayed on the dashboard home page

## How It Works

### Registration Flow
```javascript
1. User registers → authService.register()
2. Backend returns: { token, user }
3. Frontend stores:
   - localStorage.setItem('token', token)
   - localStorage.setItem('user', JSON.stringify(user))
4. Auto-redirect to dashboard
```

### Login Flow
```javascript
1. User logs in → authService.login()
2. Backend returns: { token, user, welcomeMessage }
3. Frontend stores:
   - localStorage.setItem('token', token)
   - localStorage.setItem('user', JSON.stringify(user))
   - localStorage.setItem('welcomeMessage', welcomeMessage)
4. Redirect to dashboard with welcome message
```

### Dashboard Access
```javascript
1. Dashboard loads → useEffect runs
2. Gets user: authService.getCurrentUser()
   - Returns: JSON.parse(localStorage.getItem('user'))
3. If no user found → redirect to login
4. Display user info from localStorage
```

### API Calls (Automatic)
```javascript
1. Any API call is made via axios
2. Request interceptor runs:
   - Gets: localStorage.getItem('token')
   - Adds: Authorization: `Bearer ${token}`
3. Request sent with authentication
```

### Logout Flow
```javascript
1. User clicks logout → authService.logout()
2. Clears localStorage:
   - localStorage.removeItem('token')
   - localStorage.removeItem('user')
   - localStorage.removeItem('welcomeMessage')
3. Redirect to login page
```

### Auto-Logout on 401
```javascript
1. API returns 401 Unauthorized
2. Response interceptor catches it
3. Automatically clears:
   - localStorage.removeItem('token')
   - localStorage.removeItem('user')
4. Redirects to login: window.location.href = '/'
```

## Key Files

### 1. `src/api/axiosConfig.js`
- **Request Interceptor**: Auto-adds token from localStorage
- **Response Interceptor**: Auto-handles 401 errors

### 2. `src/api/authService.js`
- **register()**: Saves token + user on registration
- **login()**: Saves token + user on login
- **logout()**: Clears all localStorage
- **getCurrentUser()**: Retrieves user from localStorage
- **isAuthenticated()**: Checks if token exists

### 3. `src/pages/Dashboard.jsx`
- **useEffect**: Loads user from localStorage on mount
- **Protection**: Redirects to login if no user found
- **Logout**: Clears localStorage and redirects

### 4. `src/pages/dashboard/Home.jsx`
- Displays welcome message from localStorage

## Security Features

### 1. **Automatic Token Injection**
All authenticated API calls automatically include the token:
```javascript
Authorization: Bearer <token-from-localStorage>
```

### 2. **Session Protection**
Dashboard checks for user on every load:
```javascript
if (!authService.getCurrentUser()) {
  navigate('/');
}
```

### 3. **Auto-Logout on Token Expiry**
When backend returns 401 (expired/invalid token):
- Clears all localStorage
- Redirects to login automatically

### 4. **Centralized Auth Logic**
All auth operations go through `authService`:
- Consistent storage/retrieval
- Single source of truth
- Easy to maintain

## Usage Examples

### Check if User is Logged In
```javascript
import authService from './api/authService';

if (authService.isAuthenticated()) {
  console.log('User is logged in');
}
```

### Get Current User Info
```javascript
const user = authService.getCurrentUser();
console.log(user.name, user.email, user.role);
```

### Make Authenticated API Call
```javascript
// Token is automatically added by axios interceptor
import api from './api/axiosConfig';

const response = await api.get('/auth/me');
// Request includes: Authorization: Bearer <token>
```

### Logout User
```javascript
import authService from './api/authService';

authService.logout();
navigate('/');
```

## Benefits

✅ **Persistent Sessions**: User stays logged in across page refreshes
✅ **Automatic Authentication**: Token added to all API calls automatically
✅ **Security**: Auto-logout on unauthorized access
✅ **Clean Code**: Centralized auth logic
✅ **User Experience**: Seamless login/logout flow
✅ **Protected Routes**: Dashboard checks authentication on load

## Testing

### Test Session Persistence
1. Login to the app
2. Refresh the page
3. ✅ Should remain logged in
4. Check DevTools → Application → Local Storage
5. ✅ Should see `token`, `user`, `welcomeMessage`

### Test Auto-Logout
1. Login to the app
2. Manually delete token from localStorage (DevTools)
3. Make any API call or refresh
4. ✅ Should redirect to login

### Test Protected Dashboard
1. Navigate to `/dashboard` without logging in
2. ✅ Should redirect to login page

### Test Logout
1. Login to the app
2. Click logout button
3. ✅ Should clear localStorage
4. ✅ Should redirect to login page

## Troubleshooting

### Issue: User redirected to login after refresh
**Solution**: Check if token is being saved:
```javascript
console.log(localStorage.getItem('token'));
```

### Issue: API calls return 401
**Solution**: Check if token is in request headers:
```javascript
// In axios interceptor
console.log('Token:', localStorage.getItem('token'));
```

### Issue: Welcome message not showing
**Solution**: Check localStorage for welcomeMessage:
```javascript
console.log(localStorage.getItem('welcomeMessage'));
```

### Issue: User info not displaying
**Solution**: Check if user object is valid:
```javascript
const user = JSON.parse(localStorage.getItem('user'));
console.log(user);
```

## Browser DevTools

To inspect localStorage:
1. Open DevTools (F12)
2. Go to **Application** tab
3. Expand **Local Storage**
4. Click on your domain
5. See all stored data

You should see:
- `token`: JWT string
- `user`: JSON object
- `welcomeMessage`: String (AI-generated message)
