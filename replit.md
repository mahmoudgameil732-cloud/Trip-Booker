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

### Muasla Rider App (`artifacts/mobile`)
- **Type**: Expo React Native (Expo Go compatible)
- **Font**: Manrope (Arabic-friendly, all weights via `@expo-google-fonts/manrope`)
- **Design**: Deep navy blue (#003178), surface #faf8ff, bilingual Arabic/English
- **Persistence**: AsyncStorage (no backend)
- **Screens**: Login, Sign Up, Home (search), Trip Results, Booking Details + Seat Selection, Payment, Booking Confirmation, Digital Ticket, My Bookings, Live Tracking (simulated), Notifications, Rating/Review, Profile
- **Context providers**: AuthContext, BookingContext, NotificationContext
- **Mock data**: `data/mockTrips.ts` — MOCK_TRIPS, POPULAR_ROUTES, EGYPTIAN_CITIES
- **Key components**: TripCard, BookingCard, PrimaryButton

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
