# Lost & Found Hub

A Next.js-based Lost and Found platform for university communities where members can report lost and found items, verify ownership, and contribute to their community.

## Features

### Core Functionality

- **Item Reporting**: Report lost or found items with multiple images
- **Verification System**: Optional verification questions for non-self-identifying items
- **Smart Matching**: Manual browsing with category filtering and search
- **Contact Sharing**: WhatsApp numbers shared only after successful verification
- **Badge System**: 3-tier contributor badges (Bronze, Silver, Gold)

### User Features

- **University Email Only**: Registration restricted to .edu email addresses
- **Personal Dashboard**: View stats, recent items, and quick actions
- **Profile Management**: Track contribution points, badges, and reported items
- **Leaderboard**: See top contributors in the community

### Category System

- ID Cards & Documents
- Electronics (Mobile & Accessories, Calculators)
- Personal Accessories
- Automobile Accessories
- Clothing & Wearables
- Bags & Backpacks
- Wallets & Cash
- Other

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Styling**: Tailwind CSS
- **Authentication**: NextAuth.js
- **Database**: MongoDB with Mongoose
- **Image Storage**: Base64 encoding in MongoDB

## Prerequisites

- Node.js 18+ installed
- MongoDB instance (local or cloud)
- A .env.local file with required environment variables

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd lost-and-found-hub
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env.local` file in the root directory:

   ```env
   # MongoDB
   MONGODB_URI=mongodb://localhost:27017/lost-and-found-hub
   # Or use MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lost-and-found-hub

   # NextAuth
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-secret-key-here-generate-with-openssl
   ```

   Generate a secure NEXTAUTH_SECRET:

   ```bash
   openssl rand -base64 32
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Open your browser**

   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Structure

```
lost-and-found-hub/
├── app/                      # Next.js App Router
│   ├── (auth)/              # Authentication pages
│   │   ├── login/
│   │   └── register/
│   ├── api/                 # API routes
│   │   ├── auth/
│   │   ├── items/
│   │   ├── leaderboard/
│   │   └── users/
│   ├── dashboard/           # Main dashboard
│   ├── items/              # Item browsing and details
│   ├── profile/            # User profile
│   ├── leaderboard/        # Community leaderboard
│   └── layout.tsx
├── components/             # React components
│   ├── BadgeDisplay.tsx
│   ├── CategoryFilter.tsx
│   ├── ImageUpload.tsx
│   ├── ItemCard.tsx
│   └── Navbar.tsx
├── lib/                    # Utility functions
│   ├── auth.ts
│   ├── mongodb.ts
│   └── utils.ts
├── models/                 # Mongoose models
│   ├── User.ts
│   └── Item.ts
└── middleware.ts           # Route protection
```

## Badge System

The platform features a 3-tier badge system to recognize contributors:

| Badge     | Points Required | Description                 |
| --------- | --------------- | --------------------------- |
| 🥉 Bronze | 0-9 points      | Starting tier for all users |
| 🥈 Silver | 10-24 points    | Active contributor          |
| 🥇 Gold   | 25+ points      | Super contributor           |

### Point System

- **+1 point**: Report a found item
- **+0.5 points**: Report a lost item
- **+3 points**: Successful match (someone claims your found item)
- **-0.5 points**: Incorrect verification answer

## Usage Guide

### For Users Who Found Items

1. Register with your university email (.edu)
2. Click "Report Item" and select "I Found Something"
3. Fill in item details, upload images
4. Optionally add a verification question for non-self-identifying items
5. Wait for the rightful owner to claim it

### For Users Who Lost Items

1. Register with your university email (.edu)
2. Browse found items using categories and search
3. Find your item and click "Claim This Item"
4. Answer the verification question (if required)
5. Receive the finder's WhatsApp number upon successful verification

### Verification Questions

Best practices for verification questions:

- Use for items that aren't self-identifying (e.g., water bottles, chargers)
- Not needed for ID cards, wallets with IDs, etc.
- Example questions:
  - "What color is the phone case?"
  - "What's written on the water bottle?"
  - "What brand is the charger?"

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/[...nextauth]` - NextAuth endpoints

### Items

- `GET /api/items` - Get all items (with filters)
- `POST /api/items` - Create new item
- `GET /api/items/[id]` - Get item details
- `POST /api/items/[id]/claim` - Claim an item

### Users

- `GET /api/users/me` - Get current user profile
- `GET /api/users/me/items` - Get current user's items

### Leaderboard

- `GET /api/leaderboard` - Get top contributors

## Security Features

- Passwords hashed with bcrypt
- Verification answers hashed before storage
- Protected routes with NextAuth middleware
- University email validation (.edu domains only)
- WhatsApp numbers only shared after successful verification

## Future Enhancements

- AI-powered image similarity detection
- Automatic item matching suggestions
- Email notifications for claims
- Mobile app version
- Multi-language support
- Admin dashboard for moderation

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please create an issue in the repository or contact the maintainers.

---

Built with ❤️ for university communities
