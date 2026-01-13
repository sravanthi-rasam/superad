# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a **Super Admin Control Panel** for managing a platform with B2B and B2C operations. Built with React, TypeScript, Vite, and shadcn/ui components, it provides centralized management for:
- Admin accounts (B2B operations)
- Content (courses, podcasts, webinars, jobs - B2C)
- User management and verification
- Credit-based system for both admins and users

## Development Commands

### Core Commands
```bash
npm run dev          # Start dev server on port 8080
npm run build        # Production build
npm run build:dev    # Development build
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

### Package Management
This project uses npm. The lockfile is `package-lock.json`.

## Architecture

### Tech Stack
- **Build Tool**: Vite with SWC for fast compilation
- **UI Framework**: React 18 with TypeScript
- **Routing**: React Router v6 (client-side only)
- **Component Library**: shadcn/ui (built on Radix UI primitives)
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: React Query (@tanstack/react-query) for server state
- **Form Handling**: React Hook Form with Zod validation

### Key Directory Structure
```
src/
├── components/
│   ├── ui/              # shadcn/ui components (DO NOT modify manually)
│   └── admin/           # Admin dashboard views and components
├── pages/               # Route pages (Index, SuperAdmin, NotFound)
├── hooks/               # Custom React hooks
├── lib/                 # Utilities (cn helper for className merging)
└── App.tsx             # Root component with routing
```

### Application Flow
1. **Entry Point**: `src/main.tsx` → `src/App.tsx`
2. **Routing**: BrowserRouter with routes defined in `App.tsx`
3. **Main Routes**:
   - `/` → Landing page with link to Super Admin
   - `/super-admin` → Admin dashboard with sidebar navigation
   - Catch-all `*` → 404 page

### Admin Dashboard Architecture
The SuperAdmin page (`src/pages/SuperAdmin.tsx`) uses:
- **State-based View Switching**: Single `activeView` state controls which management view displays
- **Sidebar Navigation**: `AdminSidebar` component with 6 main sections
- **View Components** (in `src/components/admin/`):
  - `DashboardView` - Overview stats and recent activity
  - `AdminManagementView` - B2B admin accounts & credit purchases
  - `CourseManagementView` - B2C content (courses, podcasts, webinars, jobs)
  - `UserManagementView` - User accounts and purchase history
  - `JobsApplicationsView` - Job postings and applications
  - `VerificationView` - User verification requests

### Component Patterns
- **shadcn/ui Components**: Located in `src/components/ui/`, managed via CLI (`npx shadcn@latest add [component]`)
- **Path Alias**: `@/` maps to `src/` (configured in `vite.config.ts` and `tsconfig.json`)
- **Styling Utility**: Use `cn()` from `@/lib/utils` to merge Tailwind classes conditionally
- **Theme System**: CSS variables in `src/index.css` with Tailwind config extending base colors

### Data Flow
Currently uses **mock data** defined directly in view components. No API integration yet. When implementing:
- Use React Query for API calls
- Define queries/mutations in custom hooks
- Keep mock data structure as reference for API response shapes

### Styling Approach
- Tailwind utility classes for all styling
- Theme colors via CSS variables (HSL format): `--primary`, `--secondary`, `--background`, etc.
- Dark mode support via `class` strategy
- Component variants using `class-variance-authority` (cva)

## Development Guidelines

### Adding New shadcn/ui Components
```bash
npx shadcn@latest add [component-name]
```
This auto-installs to `src/components/ui/` with proper configuration.

### Adding New Admin Views
1. Create view component in `src/components/admin/`
2. Add route case to `renderView()` switch in `SuperAdmin.tsx`
3. Add menu item to `menuItems` array in `AdminSidebar.tsx`

### Path Aliases Available
- `@/components` → `src/components`
- `@/lib` → `src/lib`
- `@/hooks` → `src/hooks`

### TypeScript Configuration
- `tsconfig.json` - Base config
- `tsconfig.app.json` - App-specific config (uses `@/` alias)
- `tsconfig.node.json` - Node/build tools config

### ESLint Configuration
- Flat config format (`eslint.config.js`)
- TypeScript ESLint with recommended rules
- React Hooks rules enforced
- React Refresh for HMR
- **Note**: `@typescript-eslint/no-unused-vars` is disabled

## Important Notes

### Lovable Integration
This project is integrated with Lovable (lovable.dev), which can auto-commit changes. The `lovable-tagger` plugin is active in development mode for component tracking.

### Port Configuration
Dev server runs on **port 8080** (not default 5173), configured in `vite.config.ts`.

### Component Library Philosophy
This uses shadcn/ui, which means components are **copied into your project**, not installed as dependencies. Customize them freely as they're part of your codebase.

### Mock Data State
All management views currently use hardcoded mock arrays. When implementing real data:
- Maintain same object shapes for consistency
- Use React Query for data fetching
- Consider moving data types to dedicated `types/` directory
