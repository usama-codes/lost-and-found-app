# NUST Lost & Found Hub

A web application for the NUST university community to report and find lost items on campus.

## Features

- **Email/Password Auth**: Simple signup/login for NUST students
- **Item Reporting**: Report found items with category, location, and description
- **Security Questions**: Verify ownership before revealing contact info
- **Status Tracking**: Track items through found → claimed → verified → returned
- **Category Navigation**: Browse items by category

## Tech Stack

- **Framework**: Next.js 16 (App Router + API Routes)
- **Database**: MongoDB with Mongoose
- **Styling**: Tailwind CSS
- **Auth**: JWT tokens with password hashing

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or MongoDB Atlas)

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` file:
   ```
   MONGODB_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/lost-and-found
   JWT_SECRET=your-super-secret-jwt-key
   ALLOWED_EMAIL_DOMAINS=student.nust.edu.pk
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

## Testing

Run the Vitest suite (covers API route handlers for items):

```bash
npm test
```

4. Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/
│   ├── api/              # API Routes
│   │   ├── auth/         # Login, Signup, Profile
│   │   ├── categories/   # Category management
│   │   └── items/        # Item CRUD
│   ├── auth/             # Login/Signup page
│   ├── dashboard/        # User dashboard
│   ├── items/            # Browse & view items
│   └── profile/          # User profile
├── components/           # Reusable UI components
└── lib/
    ├── models/           # Mongoose models
    ├── api.ts            # API client
    ├── auth.ts           # Auth utilities
    ├── auth-context.tsx  # Auth state management
    └── mongodb.ts        # Database connection
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Sign in
- `GET /api/auth/me` - Get current user
- `PATCH /api/auth/me` - Update profile

### Items
- `GET /api/items` - List items
- `POST /api/items` - Create item
- `GET /api/items/[id]` - Get item
- `PATCH /api/items/[id]` - Update item
- `DELETE /api/items/[id]` - Delete item
- `POST /api/items/[id]/verify-answer` - Verify security answer

### Categories
- `GET /api/categories` - Get category tree

## Environment Variables

| Variable | Description |
|----------|-------------|
| MONGODB_URI | MongoDB connection string |
| JWT_SECRET | Secret for JWT signing |
| ALLOWED_EMAIL_DOMAINS | Allowed email domains (comma-separated) |

## License

MIT
