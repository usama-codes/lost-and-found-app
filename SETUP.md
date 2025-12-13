# Quick Setup Guide

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up MongoDB

### Option A: Local MongoDB
1. Install MongoDB locally: https://www.mongodb.com/try/download/community
2. Start MongoDB service:
   - **Windows**: MongoDB runs as a service automatically
   - **Mac**: `brew services start mongodb-community`
   - **Linux**: `sudo systemctl start mongod`

### Option B: MongoDB Atlas (Cloud)
1. Create a free account at https://www.mongodb.com/cloud/atlas
2. Create a new cluster
3. Get your connection string
4. **IMPORTANT: Whitelist your IP address** (see detailed instructions below)

## Step 3: Configure Environment Variables

Copy the example environment file:
```bash
cp .env.example .env.local
```

Edit `.env.local` and update:
```env
# Use one of these MongoDB URIs:

# Local MongoDB:
MONGODB_URI=mongodb://localhost:27017/lost-and-found-hub

# OR MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lost-and-found-hub

# NextAuth Configuration:
NEXTAUTH_URL=http://localhost:3000

# Generate a secure secret:
NEXTAUTH_SECRET=run-this-command-openssl-rand-base64-32
```

Generate a secure NEXTAUTH_SECRET:
```bash
openssl rand -base64 32
```

## Step 4: Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 5: Create Your First Account

1. Click "Register"
2. Use a `.edu` email address (required for registration)
3. Fill in your details including WhatsApp number
4. Login and start using the platform!

## Troubleshooting

### MongoDB Connection Issues

**Error: "MongooseServerSelectionError" or "Could not connect to any servers"**
- Make sure MongoDB is running (for local MongoDB)
- Check your connection string in `.env.local`
- **For Atlas: Verify IP whitelist settings** (see detailed steps below)

#### How to Whitelist Your IP in MongoDB Atlas:

1. **Log in to MongoDB Atlas** (https://cloud.mongodb.com)
2. **Navigate to Network Access:**
   - Click on your project
   - In the left sidebar, click **"Network Access"** (under Security)
3. **Add Your IP Address:**
   - Click the **"Add IP Address"** button (green button)
   - You have two options:
     
     **Option A: Add Your Current IP (Recommended for Development)**
     - Click **"Add Current IP Address"** button
     - This automatically detects and adds your current IP
     - Click **"Confirm"**
     
     **Option B: Allow Access from Anywhere (Development Only - NOT for Production)**
     - Click **"Add IP Address"**
     - Enter `0.0.0.0/0` in the IP Address field
     - Add a comment like "Development - Allow all IPs"
     - Click **"Confirm"**
     - ⚠️ **Warning:** Only use this for development. Never use `0.0.0.0/0` in production!
4. **Wait for Activation:**
   - The IP address will show as "Pending" for a few seconds
   - Once it shows "Active", you can connect
5. **Verify Your Connection String:**
   - Go to **"Database"** → **"Connect"** → **"Connect your application"**
   - Copy the connection string
   - Make sure it's in your `.env.local` file as `MONGODB_URI`
   - Replace `<password>` with your database user password
   - Replace `<dbname>` with your database name (e.g., `lost-and-found-hub`)

#### Find Your Current IP Address:
- Visit: https://whatismyipaddress.com/
- Copy your IPv4 address
- Add it manually in Atlas if "Add Current IP Address" doesn't work

#### Common Issues:
- **IP Changed:** If you're on a dynamic IP (home network), your IP may change. You'll need to update the whitelist.
- **VPN:** If you're using a VPN, whitelist the VPN's IP address instead
- **Multiple Locations:** If working from different locations, add all IPs or use `0.0.0.0/0` for development

### Email Validation Issues

**Error: "Only university (.edu) email addresses are allowed"**
- Registration is restricted to `.edu` email addresses
- For testing, you can temporarily modify the validation in:
  - `lib/utils.ts` (isValidEduEmail function)
  - `models/User.ts` (email validation)

### Image Upload Issues

**Images not displaying**
- Large images are stored as base64 in MongoDB
- Keep images under 5MB
- Consider implementing Cloudinary for production

## Testing the Platform

### Test Flow:
1. **Register two accounts** with different .edu emails
2. **Account 1**: Report a found item with a verification question
3. **Account 2**: Browse items and claim the item
4. **Account 2**: Answer verification question correctly
5. **Account 2**: Receive Account 1's WhatsApp number
6. Check points and badges on profile pages

## Production Deployment

### Vercel Deployment (Recommended)

1. Push code to GitHub
2. Import project to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Environment Variables for Production:
```env
MONGODB_URI=your-production-mongodb-uri
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-secure-secret
```

## Common Questions

**Q: Can I use this with Google OAuth or other providers?**
A: Yes! Add OAuth providers in `lib/auth.ts` and configure NextAuth accordingly.

**Q: How do I change the email domain requirement?**
A: Modify the `isValidEduEmail` function in `lib/utils.ts` and the User model validation.

**Q: Can I use cloud storage for images instead of base64?**
A: Yes! Implement Cloudinary or AWS S3. Update the ImageUpload component and API routes.

**Q: How do I add more categories?**
A: Update the CATEGORIES array in `lib/utils.ts`.

## Need Help?

- Check the main README.md for detailed documentation
- Review the code comments for implementation details
- Create an issue on GitHub for bugs or questions

