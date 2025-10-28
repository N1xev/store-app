# Admin User Setup Guide

This guide explains how to create and manage admin users in your fashion store application.

## Overview

The application uses role-based authentication where users can have either `USER` or `ADMIN` roles. Only users with the `ADMIN` role can access the admin dashboard and management features.

## Methods to Create Admin Users

### Method 1: Using the Make Admin Script (Recommended)

The easiest way to promote an existing user to admin is using the provided script:

1. **First, ensure the user exists** by having them register/login through the normal flow:
   - User visits `/register` or `/login`
   - User completes registration with Google OAuth or email
   - User account is created with default `USER` role

2. **Run the make-admin script**:
   ```bash
   node scripts/make-admin.js user@example.com
   ```

3. **Verify the change**:
   ```bash
   # Check the database directly
   npx prisma studio
   # Or check in your database client
   ```

### Method 2: Database Direct Update

If you have direct database access:

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'user@example.com';
```

### Method 3: Prisma Studio (Development)

1. Open Prisma Studio:
   ```bash
   npx prisma studio
   ```

2. Navigate to the `User` table
3. Find the user by email
4. Change the `role` field from `USER` to `ADMIN`
5. Save the changes

### Method 4: Environment Variable (First Admin)

For the very first admin user, you can set an environment variable:

1. Add to your `.env.local`:
   ```env
   FIRST_ADMIN_EMAIL=your-email@example.com
   ```

2. Create a setup script that runs on first deployment:
   ```javascript
   // scripts/setup-first-admin.js
   import { PrismaClient } from '@prisma/client'

   const prisma = new PrismaClient()

   async function setupFirstAdmin() {
     const adminEmail = process.env.FIRST_ADMIN_EMAIL
     
     if (!adminEmail) {
       console.log('No FIRST_ADMIN_EMAIL set, skipping admin setup')
       return
     }

     try {
       const user = await prisma.user.findUnique({
         where: { email: adminEmail }
       })

       if (user) {
         await prisma.user.update({
           where: { email: adminEmail },
           data: { role: 'ADMIN' }
         })
         console.log(`✅ ${adminEmail} is now an admin`)
       } else {
         console.log(`❌ User ${adminEmail} not found. They need to register first.`)
       }
     } catch (error) {
       console.error('Error setting up first admin:', error)
     } finally {
       await prisma.$disconnect()
     }
   }

   setupFirstAdmin()
   ```

## Production Deployment Steps

### Step 1: Deploy the Application
```bash
# Deploy your application to your hosting platform
# (Vercel, Netlify, Railway, etc.)
```

### Step 2: Set Up Database
```bash
# Run database migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate
```

### Step 3: Create First Admin User

**Option A: Register then promote**
1. Visit your deployed app
2. Register/login with your admin email
3. Use database access to promote user to admin:
   ```sql
   UPDATE "User" SET role = 'ADMIN' WHERE email = 'your-email@example.com';
   ```

**Option B: Use the script**
1. Register/login with your admin email
2. Run the script on your server:
   ```bash
   node scripts/make-admin.js your-email@example.com
   ```

### Step 4: Verify Admin Access
1. Logout and login again (to refresh the session)
2. Navigate to `/dashboard`
3. You should see the admin dashboard

## Authentication Flow

### How Admin Authentication Works

1. **User Registration/Login**:
   - User authenticates via NextAuth (Google OAuth or credentials)
   - User record created/updated in database with default `USER` role

2. **Session Enhancement**:
   - NextAuth JWT callback fetches user role from database
   - Role is stored in JWT token and session

3. **Route Protection**:
   - Middleware checks session for authentication
   - Admin routes check for `ADMIN` role in session
   - API endpoints verify admin role using `checkAdminAuth()`

4. **Dashboard Access**:
   - Only users with `ADMIN` role can access `/dashboard/*`
   - Non-admin users are redirected to `/access-denied`

### Session Management

- **JWT Token**: Contains user ID and role
- **Session Object**: Available in components via `useSession()`
- **Middleware**: Protects routes before they load
- **API Protection**: Each admin API endpoint verifies role

## Troubleshooting

### "Access Denied" Error
- **Cause**: User doesn't have `ADMIN` role
- **Solution**: Verify user role in database, promote if needed

### "Authentication Required" Error
- **Cause**: User not logged in
- **Solution**: Login first, then access admin routes

### Role Not Updated After Promotion
- **Cause**: Session still contains old role
- **Solution**: Logout and login again to refresh session

### Script Errors
- **"User not found"**: User needs to register/login first
- **Database connection error**: Check database URL and connection

## Security Considerations

1. **Principle of Least Privilege**: Only promote users who need admin access
2. **Regular Audits**: Periodically review admin users
3. **Secure Promotion**: Never expose admin promotion in public APIs
4. **Environment Variables**: Keep sensitive data in environment variables
5. **Database Access**: Restrict direct database access in production

## Development vs Production

### Development
- Use Prisma Studio for easy role management
- Use the make-admin script for quick testing
- Database is typically local/development

### Production
- Use secure database access methods
- Consider automated admin setup for first deployment
- Implement proper logging for admin actions
- Use environment variables for configuration

## Next Steps

After setting up your first admin user:

1. **Test Admin Features**:
   - Create categories
   - Add products
   - Upload images
   - View dashboard statistics

2. **Set Up Additional Admins**:
   - Have other admin users register
   - Promote them using the same methods

3. **Configure Production Settings**:
   - Set up proper environment variables
   - Configure file upload storage
   - Set up monitoring and logging
