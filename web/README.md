# Chalenger.AI Web Application

A cyberpunk-styled web version of the Chalenger.AI daily challenge application, featuring neon aesthetics and GTA5-inspired UI elements.

## Features

- Modern cyberpunk UI with neon colors and glowing elements
- Interactive daily challenges with rewards
- Simulated AI assistant chat
- GTA5-inspired notification system
- User stats and marketplace
- Responsive design for all devices
- Supabase integration for authentication and data storage
- CHC token integration with Solana blockchain

## Implementation Status

### Backend Integration (COMPLETED)
- ✅ Supabase configuration for backend services
- ✅ Authentication system (login/signup)
- ✅ Database schema for all app features
- ✅ API functions for challenges, profiles, and marketplace
- ✅ Integration with frontend pages
- ✅ Environment variable management

### AI Personalization (IN PROGRESS)
- 🟡 Framework for AI-personalized challenges
- 🟡 AI chat feature UI elements

### Blockchain Integration (STARTED)
- 🟡 Frontend interfaces for wallet connections
- ❌ Real token transactions

### Social Features (PARTIALLY COMPLETED)
- ✅ Profile sharing functionality
- ✅ Leaderboard structure
- ❌ Friend challenges

## Screenshots

![Chalenger.AI Web App](https://i.imgur.com/vQsZyH9.jpg)

## Getting Started

### Prerequisites

- Node.js (v14 or later)
- npm (v6 or later)
- Supabase account

### Supabase Setup

1. Create a new Supabase project at [https://app.supabase.com](https://app.supabase.com)
2. Get your API URL and anon key from the project settings
3. Run the SQL script in `database.sql` in the SQL Editor in Supabase
4. Update the `supabase.js` file with your project URL and anon key:

```javascript
const supabaseUrl = 'YOUR_SUPABASE_PROJECT_URL'
const supabaseKey = 'YOUR_SUPABASE_ANON_KEY'
```

### Installation

1. Clone the repository
2. Navigate to the web directory
3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file based on `.env.example` and fill in your configuration:

```
SUPABASE_URL=your-project-url
SUPABASE_ANON_KEY=your-anon-key
```

### Running the Application

Development mode with auto-reload:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The application will be available at: [http://localhost:3000](http://localhost:3000)

## Technical Details

- Pure HTML/CSS/JavaScript frontend
- Express.js for the server
- Cyberpunk styling with custom CSS
- Responsive design
- Interactive elements with JavaScript
- Supabase for backend services
- Authentication with Supabase
- Database with PostgreSQL (via Supabase)

## Database Schema

The application uses the following tables:

- **profiles**: User profile information
- **challenges**: Available challenges
- **user_challenges**: User's assigned and completed challenges
- **achievements**: Available achievements
- **user_achievements**: User's earned achievements
- **leaderboard**: Rankings for different timeframes
- **marketplace_items**: Items available for purchase
- **purchases**: User's purchased items
- **chat_history**: AI chat interaction logs
- **friend_connections**: User's social connections

## Authentication

The app uses Supabase Auth for user authentication:

- Email/password registration and login
- Social authentication (coming soon)
- Password reset functionality
- User profile management

## Backend Integration

1. User registration and login through Supabase Auth
2. User profiles stored in the profiles table
3. Challenges generated and stored in the challenges table
4. User progress tracked in user_challenges table
5. Leaderboard automatically updated with triggers
6. CHC tokens transactions stored and managed in profiles table

## UI Features

- Neon text effects and glowing elements
- Animated button interactions
- Parallax scrolling effects
- Random challenge generation
- Simulated AI chat interactions
- GTA-style notification system

## Design Elements

The UI is inspired by:
- Cyberpunk 2077 neon aesthetics
- GTA5 notification and interface elements
- Modern dashboard designs
- Gamification principles

## Next Steps

- Complete the AI integration for personalized challenges
- Finalize Solana blockchain integration
- Implement server-side validation
- Add more social features
- Enhance gamification elements

## License

This project is part of the Chalenger.AI mobile application ecosystem. 