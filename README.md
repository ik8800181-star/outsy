# DayQuest — first product build

A responsive sports and activity discovery web app built with React, TypeScript and Vite.

## Current functionality

- Browse seeded sample activities across several cities and sports
- Search by sport, title, venue or city
- Filter by sport and city
- Create a new activity
- Join or leave an activity
- View activities you created or joined
- Persist demo changes in browser local storage
- Responsive layout for desktop and mobile screens

## Important: current demo limitations

This is a **local frontend MVP**, not a multi-user production service yet.

- Activities are stored in the current browser's local storage.
- Other people cannot see your activities from their devices.
- The profile is a guest placeholder; authentication is not connected.
- Join requests are simulated as immediate joins.
- Sample activities and locations are demonstration data, not verified live events.
- There is no chat, payment, venue booking, moderation dashboard or real map integration yet.

Do not use this demo to coordinate unsafe meetups. For real-world testing, choose public venues and meet in groups.

## Requirements

Node.js 18.0 or newer and npm.

## Run locally

Open Terminal in this folder and run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

Stop the development server with `Ctrl + C`.

## Production build check

```bash
npm run build
```

The generated website is placed in `dist/`.

## Suggested next development milestones

1. Add Supabase project and environment variables.
2. Create database tables for profiles, activities, activity_members and join_requests.
3. Add secure authentication and organizer-only permissions.
4. Replace local storage with database reads/writes and real join requests.
5. Add reporting, blocking, moderation and safety workflows before opening to public users.
6. Add location-aware search and map display with explicit user permission.
7. Add automated tests, analytics, privacy policy and terms before public launch.

## Product principle

Start with one job: help someone find and join a suitable sports activity. Add complexity only when user feedback shows that it solves a real problem.
