# Overview

This is a KYC (Know Your Customer) Guidance Platform that provides AI-powered, real-time assistance to learners completing KYC forms. The system allows learners to join interactive sessions via deployable links where they can share their screens and receive voice/text guidance from an AI assistant. The platform aims to reduce manual intervention from Pre-Enrollment (PRE) staff by providing automated first-level support for KYC form completion.

Key features include:
- Session-based assistance with deployable links
- Screen sharing capabilities (full screen or specific window)
- Voice and text chat interactions
- AI-powered KYC guidance using OpenAI GPT-5
- Real-time WebSocket communication
- Context capture with 10-second screen activity windows
- Escalation pathways to human PRE staff when needed

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript in a Vite development environment
- **UI Components**: Shadcn/ui component library built on Radix UI primitives with Tailwind CSS styling
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Styling**: Tailwind CSS with CSS variables for theming and design tokens

## Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Type Safety**: Full TypeScript implementation across client and server
- **API Design**: RESTful endpoints with WebSocket support for real-time communication
- **Session Management**: In-memory storage with interface for future database integration
- **AI Integration**: OpenAI API integration for KYC assistance using GPT-5 model

## Data Storage Solutions
- **Current Implementation**: In-memory storage (MemStorage) for development
- **Database Ready**: Drizzle ORM configured for PostgreSQL with migration support
- **Schema Design**: Sessions, messages, and context captures with proper relationships
- **Session Persistence**: Designed for stateful session management with context history

## Authentication and Authorization
- **Session-based**: Simple session ID-based access control
- **No User Authentication**: Learners join via session links without registration
- **Escalation Workflow**: Built-in pathways for transferring sessions to human agents

## Real-time Communication
- **WebSocket Server**: Custom WebSocket implementation for live session updates
- **Message Broadcasting**: Real-time message exchange between AI and learners
- **Screen Sharing**: WebRTC-based screen capture with periodic context snapshots
- **Voice Processing**: Browser-based audio recording with simulated transcription

## AI Service Integration
- **Provider**: OpenAI GPT-5 for natural language processing
- **Context Awareness**: Screen context integration with user questions
- **KYC Specialization**: Custom system prompts for KYC form guidance
- **Response Format**: Structured responses with validation feedback and suggestions

# External Dependencies

## Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, TanStack Query for state management
- **Development Tools**: Vite for build tooling, TypeScript for type safety
- **UI Framework**: Radix UI primitives with Shadcn/ui component abstractions

## Database and ORM
- **Database**: PostgreSQL (configured via Drizzle but not yet connected)
- **ORM**: Drizzle ORM with Zod schema validation
- **Driver**: @neondatabase/serverless for cloud database connectivity
- **Migrations**: Drizzle Kit for database schema management

## AI and External Services
- **AI Provider**: OpenAI API for GPT-5 language model access
- **Media Processing**: Browser WebRTC APIs for screen sharing and audio recording
- **WebSocket**: Native WebSocket implementation for real-time communication

## Styling and UI
- **CSS Framework**: Tailwind CSS with PostCSS processing
- **Component Library**: Extensive Radix UI component collection
- **Icons**: Lucide React for consistent iconography
- **Utilities**: Class Variance Authority and clsx for conditional styling

## Development and Deployment
- **Runtime Environment**: Node.js with ESM module support
- **Process Management**: PM2-ready with production build scripts
- **Session Storage**: Connect-pg-simple for PostgreSQL session management (when database is connected)
- **Development Features**: Replit-specific plugins for cartographer and dev banner