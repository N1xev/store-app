# Quick Start Guide - Admin Setup

This guide will get you up and running with admin access in 5 minutes.

## Prerequisites

- Application is running (`npm run dev`)
- Database is set up and migrated
- You have access to the terminal

## Step-by-Step Setup

### 1. Register a User Account

1. Open your browser and go to your app (usually `http://localhost:3000`)
2. Click "Login" or "Register"
3. Sign up with Google OAuth or create an account
4. Complete the registration process
5. **Remember the email address you used**

### 2. Check Current Users

Run this command to see what users exist:

```bash
npm run test-auth
```

This will show you:
- Total users in the database
- Current admin users (if any)
- Regular users
- Recommendations for next steps

### 3. Promote User to Admin

Use the email from step 1:

```bash
npm run make-admin your-email@example.com
```

You should see:
```
✅ User your-email@example.com is now an admin
```

### 4. Refresh Your Session

**Important**: You must logout and login again for the role change to take effect.

1. Logout from your app
2. Login again with the same account
3. Your session will now include the admin role

### 5. Access Admin Dashboard

1. Navigate to `/dashboard` in your browser
2. You should see the admin dashboard with:
   - Dashboard statistics
   - Navigation to Products, Categories, etc.
   - Admin-only features

### 6. Test Admin Features

Try these actions to verify everything works:

1. **Create a Category**:
   - Go to `/dashboard/categories`
   - Click "Add Category"
   - Fill in the form and save

2. **Add a Product**:
   - Go to `/dashboard/products`
   - Click "Add Product"
   - Fill in product details
   - Upload an image
   - Save the product

3. **View Statistics**:
   - Return to `/dashboard`
   - See real-time stats from your database

## Troubleshooting

### "Access Denied" Error

**Problem**: You see an access denied page when visiting `/dashboard`

**Solutions**:
1. Make sure you promoted the user to admin: `npm run test-auth`
2. Logout and login again to refresh your session
3. Check you're using the correct email address

### "User not found" Error

**Problem**: The make-admin script says user not found

**Solutions**:
1. Make sure the user has registered/logged in at least once
2. Check the exact email address (case sensitive)
3. Run `npm run test-auth` to see all users

### "Authentication Required" Error

**Problem**: You get authentication errors

**Solutions**:
1. Make sure you're logged in
2. Check your session hasn't expired
3. Try logging out and back in

### Database Connection Issues

**Problem**: Scripts fail with database errors

**Solutions**:
1. Make sure your database is running
2. Check your `DATABASE_URL` in `.env`
3. Run `npm run db:migrate` to ensure migrations are applied

## Commands Reference

```bash
# Check authentication status
npm run test-auth

# Promote user to admin
npm run make-admin <email>

# Open database browser
npm run db:studio

# Run database migrations
npm run db:migrate

# Reset database (careful!)
npm run db:reset
```

## What's Next?

After setting up your first admin:

1. **Explore the Admin Dashboard**:
   - Create product categories
   - Add products with images
   - View real-time statistics

2. **Set Up Additional Admins**:
   - Have other team members register
   - Promote them using the same process

3. **Customize Your Store**:
   - Add your product catalog
   - Configure categories
   - Upload product images

4. **Production Deployment**:
   - Follow the same process on your production server
   - Use secure database access methods
   - Set up proper environment variables

## Security Notes

- Only promote trusted users to admin
- Admin users have full access to manage products, categories, and view all data
- In production, use secure methods to promote users
- Regularly audit your admin users

## Need Help?

- Check the full documentation in `docs/ADMIN_SETUP.md`
- Run `npm run test-auth` to diagnose issues
- Use `npm run db:studio` to inspect your database directly
