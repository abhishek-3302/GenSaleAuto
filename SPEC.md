# LeadGen Engine - Technical Specification

## Project Overview
- **Project Name**: LeadGen Engine
- **Type**: Full-stack SaaS Web Application
- **Purpose**: Lead generation and outreach automation for IT services company (Genware Technologies)
- **Target Users**: Sales teams, marketing agencies, IT service providers

---

## Tech Stack
- **Frontend**: React 18 + Tailwind CSS + Vite
- **Backend**: Node.js + Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **APIs**: Google Maps Places API, WhatsApp Cloud API, Apify
- **PDF Generation**: PDFKit

---

## UI/UX Specification

### Color Palette
- **Primary**: `#0F172A` (Slate 900 - Dark navy)
- **Primary Light**: `#1E293B` (Slate 800)
- **Accent**: `#3B82F6` (Blue 500)
- **Accent Hover**: `#2563EB` (Blue 600)
- **Success**: `#10B981` (Emerald 500)
- **Warning**: `#F59E0B` (Amber 500)
- **Danger**: `#EF4444` (Red 500)
- **Background**: `#F8FAFC` (Slate 50)
- **Card**: `#FFFFFF`
- **Text Primary**: `#1E293B`
- **Text Secondary**: `#64748B` (Slate 500)
- **Border**: `#E2E8F0` (Slate 200)

### Typography
- **Font Family**: "Inter", system-ui, sans-serif
- **Headings**: 
  - H1: 32px, font-weight 700
  - H2: 24px, font-weight 600
  - H3: 20px, font-weight 600
  - H4: 16px, font-weight 600
- **Body**: 14px, font-weight 400
- **Small**: 12px, font-weight 400

### Layout Structure
- **Sidebar**: 260px fixed width, dark theme (#0F172A)
- **Main Content**: Fluid, padding 24px
- **Cards**: White background, border-radius 12px, shadow-sm
- **Responsive Breakpoints**:
  - Mobile: < 768px (sidebar collapses to hamburger)
  - Tablet: 768px - 1024px
  - Desktop: > 1024px

### Components

#### Sidebar Navigation
- Logo at top (Genware Technologies)
- Navigation items with icons:
  - Dashboard (home icon)
  - Leads (users icon)
  - Automation (zap icon)
  - Settings (settings icon)
- Active state: Blue accent left border, light background
- Hover state: Subtle background change

#### Cards
- White background (#FFFFFF)
- Border: 1px solid #E2E8F0
- Border-radius: 12px
- Padding: 20px
- Shadow: 0 1px 3px rgba(0,0,0,0.1)

#### Buttons
- **Primary**: Blue background (#3B82F6), white text, hover #2563EB
- **Secondary**: White background, border, dark text
- **Danger**: Red background (#EF4444)
- **Success**: Green background (#10B981)
- Border-radius: 8px
- Padding: 10px 20px
- Font-weight: 500

#### Tables
- Header: Slate 50 background, font-weight 600
- Rows: White background, hover Slate 50
- Border: 1px solid #E2E8F0
- Cell padding: 12px 16px

#### Form Inputs
- Border: 1px solid #E2E8F0
- Border-radius: 8px
- Padding: 10px 14px
- Focus: Blue border, ring
- Placeholder color: #94A3B8

#### Status Badges
- No Website: Red background (#FEF2F2), red text (#DC2626)
- Has Website: Green background (#ECFDF5), green text (#059669)
- WhatsApp Sent: Blue background (#EFF6FF), blue text (#2563EB)
- Reply Received: Green badge
- Interested: Purple badge (#7C3AED)
- Not Interested: Gray badge

---

## Database Schema

### User Schema
```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  company: String,
  phone: String,
  role: String (enum: 'admin', 'user'),
  createdAt: Date,
  updatedAt: Date
}
```

### Lead Schema
```javascript
{
  userId: ObjectId (ref: User),
  businessName: String (required),
  category: String (required),
  address: String,
  city: String (required),
  state: String,
  phone: String,
  website: String,
  websiteStatus: String (enum: 'Has Website', 'No Website'),
  whatsappSent: Boolean (default: false),
  whatsappSentAt: Date,
  replyStatus: String (enum: 'No Reply', 'Replied', 'Not Interested'),
  interested: String (enum: 'Yes', 'No', 'Pending'),
  dealStatus: String (enum: 'Open', 'Won', 'Lost'),
  dealValue: Number,
  notes: String,
  messages: [{
    type: String (enum: ['initial', 'followup', 'manual']),
    content: String,
    sentAt: Date,
    status: String
  }],
  followUpScheduled: Date,
  followUpSent: Boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### Settings Schema
```javascript
{
  userId: ObjectId (ref: User),
  googleMapsApiKey: String,
  apifyApiKey: String,
  whatsappPhoneNumberId: String,
  whatsappAccessToken: String,
  messageTemplate: String,
  followUpTemplate: String,
  autoFollowUpEnabled: Boolean (default: true),
  followUpDelayHours: Number (default: 48),
  createdAt: Date,
  updatedAt: Date
}
```

---

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Leads
- `GET /api/leads` - Get all leads (with filters)
- `POST /api/leads` - Create new lead
- `POST /api/leads/search` - Search businesses via Google Maps/Apify
- `GET /api/leads/:id` - Get single lead
- `PUT /api/leads/:id` - Update lead
- `DELETE /api/leads/:id` - Delete lead
- `PUT /api/leads/:id/status` - Update lead status
- `POST /api/leads/:id/notes` - Add note to lead
- `POST /api/leads/bulk` - Bulk create leads
- `GET /api/leads/export` - Export leads to CSV

### WhatsApp
- `POST /api/whatsapp/send` - Send WhatsApp message
- `POST /api/whatsapp/webhook` - WhatsApp webhook receiver
- `POST /api/whatsapp/send-followup` - Send follow-up message

### Settings
- `GET /api/settings` - Get user settings
- `PUT /api/settings` - Update settings

### Dashboard
- `GET /api/dashboard/stats` - Get analytics stats

### Quotation
- `POST /api/quotation/generate` - Generate PDF quotation

---

## Functionality Specification

### 1. Authentication
- JWT-based authentication
- Password hashing with bcrypt
- Token stored in localStorage
- Auto-redirect to login if token expired

### 2. Lead Search Module
- Input: Business Category (dropdown + custom), Location (city, state)
- Use Google Maps Places API or Apify Google Maps Scraper
- Display results in table with pagination
- Save selected leads to database

### 3. Lead Qualification
- Auto-detect website presence from API data
- Manual override option
- Filter: "No Website" leads only

### 4. CRM Dashboard
- Full table with all columns
- Inline status updates via dropdowns
- Search and filter functionality
- Sort by any column
- Pagination (20 per page)

### 5. WhatsApp Automation
- Send message button per lead
- Use WhatsApp Cloud API
- Track delivery status
- Store message history

### 6. Follow-Up Automation
- Schedule follow-up 48 hours after initial message
- Use node-cron for scheduling
- Mark as sent when follow-up delivered

### 7. Lead Notes
- Add timestamped notes
- View note history

### 8. Quotation Module
- Select pricing tier (Basic/Business/Premium)
- Generate PDF with:
  - Company header
  - Business details
  - Service description
  - Pricing
  - Terms and conditions

### 9. Dashboard Analytics
- Total leads count
- Messages sent count
- Replies received count
- Deals closed count
- Revenue generated (sum of deal values)
- Charts: Leads over time, Conversion funnel

### 10. Admin Settings
- API key inputs (masked)
- Message template editor
- Toggle auto follow-up

---

## Acceptance Criteria

### Authentication
- [ ] User can register with name, email, password
- [ ] User can login with email/password
- [ ] Invalid credentials show error
- [ ] Logged out users redirected to login

### Lead Search
- [ ] Can search by category and location
- [ ] Results show in table format
- [ ] Can save individual or all results
- [ ] Shows loading state during search

### Lead Management
- [ ] Can view all leads in table
- [ ] Can filter by website status
- [ ] Can update all status fields
- [ ] Can add notes to leads

### WhatsApp
- [ ] Can send message to lead phone
- [ ] Message uses template with business name
- [ ] Status updates after send
- [ ] Follow-up scheduled automatically

### Quotation
- [ ] Can select pricing tier
- [ ] PDF generates with correct data
- [ ] PDF downloads automatically

### Dashboard
- [ ] Shows accurate counts
- [ ] Updates in real-time
- [ ] Responsive on mobile

---

## Project Structure
```
/leadgen-engine
  /backend
    /config
      db.js
    /controllers
      authController.js
      leadController.js
      whatsappController.js
      settingsController.js
      dashboardController.js
      quotationController.js
    /middleware
      auth.js
    /models
      User.js
      Lead.js
      Settings.js
    /routes
      auth.js
      leads.js
      whatsapp.js
      settings.js
      dashboard.js
      quotation.js
    /services
      googleMaps.js
      whatsapp.js
      scheduler.js
    server.js
    .env.example
  /frontend
    /src
      /components
        /layout
          Sidebar.jsx
          Header.jsx
        /ui
          Button.jsx
          Input.jsx
          Card.jsx
          Table.jsx
          Badge.jsx
          Modal.jsx
        /leads
          LeadTable.jsx
          LeadSearch.jsx
          LeadFilters.jsx
        /dashboard
          StatsCard.jsx
          Charts.jsx
        /automation
          WhatsAppSettings.jsx
      /pages
        Login.jsx
        Register.jsx
        Dashboard.jsx
        Leads.jsx
        Automation.jsx
        Settings.jsx
      /context
        AuthContext.jsx
      /hooks
        useAuth.js
      /services
        api.js
      App.jsx
      main.jsx
      index.css
    index.html
    vite.config.js
    tailwind.config.js
    package.json
  README.md
  SETUP.md
```
