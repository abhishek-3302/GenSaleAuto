# LeadGen Engine

A full-stack web application for lead generation and outreach automation, built for Genware Technologies.

## Features

- **User Authentication**: JWT-based login/signup system
- **Lead Search**: Search businesses from Google Maps or Apify
- **Lead Qualification**: Auto-detect businesses without websites
- **CRM Dashboard**: Manage leads with full status tracking
- **WhatsApp Automation**: Send messages via WhatsApp Cloud API
- **Follow-up Automation**: Automatic 48-hour follow-up messages
- **Quotation Generator**: Generate PDF quotations with pricing tiers
- **Analytics Dashboard**: Track leads, messages, replies, and deals

## Tech Stack

- **Frontend**: React 18 + Tailwind CSS + Vite
- **Backend**: Node.js + Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT
- **APIs**: Google Maps Places API, WhatsApp Cloud API, Apify

## Project Structure

```
/leadgen-engine
  /backend          # Express.js API server
  /frontend         # React + Vite frontend
  README.md
  SETUP.md
```

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Google Maps API Key (optional)
- WhatsApp Cloud API credentials (optional)

### Installation

1. **Clone and setup backend:**

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and API keys
npm start
```

2. **Setup frontend:**

```bash
cd frontend
npm install
npm run dev
```

3. **Access the app:**

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## API Keys Setup

### Google Maps API
1. Go to Google Cloud Console
2. Enable Places API and Geocoding API
3. Create API key and add to settings

### WhatsApp Cloud API
1. Go to Facebook Developer Portal
2. Create WhatsApp app
3. Get Phone Number ID and Access Token
4. Add to settings

### Apify (Optional)
1. Create account at apify.com
2. Get API key from settings

## Pricing Tiers

- **Basic**: ₹15,000 - Static website, 5 pages
- **Business**: ₹25,000 - Dynamic CMS, 10 pages
- **Premium**: ₹40,000 - E-commerce, unlimited pages

## License

MIT
