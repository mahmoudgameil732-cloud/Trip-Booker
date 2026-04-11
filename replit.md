# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Moasla Admin Dashboard (`artifacts/admin`)
- **Type**: React + Vite web app
- **Font**: Manrope (Google Fonts)
- **Design**: Deep navy #003178, background #f5f7fb
- **Auth**: Hardcoded admin credentials (admin@moasla.com / admin123), stored in localStorage
- **Pages (19)**: Login, Dashboard, Driver Approval, Driver Management, Rider Management, Routes, Stations, Areas, Shifts, Queue Monitoring, Trip Management, Booking Management, Payment Monitoring, Pricing Matrix, Live Trip Monitoring, Intermediate Stations, User Profiles, Activity Log, Settings
- **API base**: calls `/api/admin/*` (Replit proxy routes `/api` → port 8080)
- **Admin API routes**: stations CRUD, routes CRUD, trips CRUD + bulk shift generation, drivers, riders, bookings, queue, stats
- **Credentials**: `mahmoudgameil732@gmail.com` / `123456` (hardcoded ADMINS map — not in DB)

### Muasla Rider App (`artifacts/mobile`)
- **Type**: Expo React Native (Expo Go compatible)
- **Font**: Manrope (Arabic-friendly, all weights via `@expo-google-fonts/manrope`)
- **Design**: Deep navy blue (#003178), surface #faf8ff, bilingual Arabic/English
- **Backend**: REST API at port 8080 (real DB trips, bookings, users)
- **Screens**: Login, Sign Up (role picker: Rider/Driver), Home (search w/ station autocomplete from API), Trip Results (real API), Booking Details (real API + arrival time + 15-min note), Seat Selection, Payment, Confirmation, My Bookings, Notifications, Profile, and Driver app at `app/driver/`
- **Context providers**: AuthContext, BookingContext, NotificationContext
- **Data**: `data/mockTrips.ts` has POPULAR_ROUTES (static); home station autocomplete from `GET /api/trips/stations`
- **Key components**: TripCard, BookingCard, PrimaryButton

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
