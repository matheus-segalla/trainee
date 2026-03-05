# Project Rules

This project is a Gym Trainer Management System.

## Stack
- Next.js (App Router)
- TypeScript
- Supabase
- TailwindCSS

## Architecture
- Use folder structure inside /src
- Use server components when possible
- Use client components only when necessary

## Database
- Supabase is the only database
- Never create local mock data unless requested

## Code rules
- Never modify existing working code unless requested
- Do not break existing components
- Keep functions small and reusable
- Always use TypeScript types

## UI
- Use TailwindCSS
- Keep UI clean and modern
- Use reusable components

## Security
- Never expose Supabase service_role keys
- Always use environment variables

## Project goal
Create a SaaS platform where trainers can manage:
- students
- workouts
- diet plans
- progress tracking