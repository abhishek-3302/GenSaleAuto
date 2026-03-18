# LeadGen Engine - Setup Guide

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **MongoDB** - [Download](https://www.mongodb.com/try/download/community) or use [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- **npm** or **yarn**

## Step 1: Backend Setup

1. Navigate to the backend directory:

```bash
cd backend
```

2. Install dependencies:

```bash
npm install
```

3. Create environment file:

```bash
copy .env.example .env
```

4. Edit `.env` file with your configuration:

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB (use your connection string)
MONGODB_URI=mongodb://localhost:27017/leadgen_engine

# JWT Secret (change this in production)
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Google Maps API (optional - can be set in UI)
GOOGLE_MAPS_API_KEY=your-google-maps-api-key

# Apify API (optional)
APIFY_API_KEY=your-apify-api-key

# WhatsApp Cloud API (optional - can be set in UI)
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_ACCESS_TOKEN=your-access-token
```

5. Start the backend server:

```bash
npm start
```

You should see:
```
MongoDB Connected Successfully
LeadGen Engine API running on port 5000
```

## Step 2: Frontend Setup

1. Navigate to the frontend directory:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm run dev
```

4. Open your browser and go to: **http://localhost:3000**

## Step 3: Configure API Keys

After logging in, go to **Settings** page to configure:

1. **Google Maps API Key** - For searching businesses
2. **WhatsApp Cloud API** - For sending messages
3. **Message Templates** - Customize your outreach messages

### Getting Google Maps API Key:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable **Places API** and **Geocoding API**
4. Go to Credentials and create an API key
5. Add the key to Settings

### Getting WhatsApp Cloud API:

1. Go to [Facebook Developer Portal](https://developers.facebook.com/)
2. Create a new WhatsApp app
3. Get your **Phone Number ID** and **Access Token**
4. Add credentials to Settings

## Usage Guide

### 1. Search for Leads

1. Go to **Leads** page
2. Click "Search Leads" button
3. Enter category (Gym, Restaurant, etc.) and location
4. Click Search
5. Save individual leads or bulk save

### 2. Manage Leads

- Filter by website status
- Update reply status, interest, and deal status
- Send WhatsApp messages
- Generate quotations

### 3. Automation

- View leads awaiting follow-up
- Send follow-up messages manually
- Automatic 48-hour follow-up (when enabled)

### 4. Generate Quotations

1. Click the document icon on any lead
2. Select a pricing package
3. PDF will download automatically

## Troubleshooting

### MongoDB Connection Error

Ensure MongoDB is running:
```bash
# Windows
net start MongoDB

# Mac
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

### CORS Errors

The frontend proxy is configured in `vite.config.js`. If you face CORS issues, ensure both servers are running on correct ports.

### API Key Errors

- Google Maps: Ensure Places API is enabled in Google Cloud Console
- WhatsApp: Verify your access token is not expired

## Production Deployment

For production:

1. Set `NODE_ENV=production` in backend .env
2. Use a strong JWT_SECRET
3. Use MongoDB Atlas or cloud-hosted database
4. Build frontend: `npm run build`
5. Serve static files from backend or use Vercel/Netlify

## Support

For issues or questions, please contact Genware Technologies.
