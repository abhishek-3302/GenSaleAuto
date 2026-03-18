require('dotenv').config();
const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cron = require('node-cron');
const PDFDocument = require('pdfkit');
const axios = require('axios');
const nodemailer = require('nodemailer');

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'leadgen-secret-key-2024';

const sequelize = new Sequelize(
  process.env.PGDATABASE || 'saleapp',
  process.env.PGUSER || 'postgres',
  process.env.PGPASSWORD || 'SomeDay%407890',
  {
    host: process.env.PGHOST || 'localhost',
    port: process.env.PGPORT || 5432,
    dialect: 'postgres',
    logging: false
  }
);

// ============== MODELS ==============

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: false },
  company: { type: DataTypes.STRING, defaultValue: 'Genware Technologies' },
  phone: { type: DataTypes.STRING },
  role: { type: DataTypes.STRING, defaultValue: 'user' }
}, {
  tableName: 'users',
  timestamps: true,
  underscored: true
});

User.beforeCreate(async (user) => {
  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(user.password, salt);
});

User.prototype.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const Lead = sequelize.define('Lead', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  businessName: { type: DataTypes.STRING, allowNull: false },
  category: { type: DataTypes.STRING, allowNull: false },
  address: { type: DataTypes.STRING },
  city: { type: DataTypes.STRING, allowNull: false },
  state: { type: DataTypes.STRING },
  phone: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  website: { type: DataTypes.STRING },
  websiteStatus: { type: DataTypes.STRING, defaultValue: 'No Website' },
  googleRating: { type: DataTypes.FLOAT },
  phoneNumber: { type: DataTypes.STRING },
  closedStatus: { type: DataTypes.STRING },
  whatsappSent: { type: DataTypes.BOOLEAN, defaultValue: false },
  whatsappSentAt: { type: DataTypes.DATE },
  replyStatus: { type: DataTypes.STRING, defaultValue: 'No Reply' },
  interested: { type: DataTypes.STRING, defaultValue: 'Pending' },
  dealStatus: { type: DataTypes.STRING, defaultValue: 'Open' },
  dealValue: { type: DataTypes.FLOAT, defaultValue: 0 },
  notes: { type: DataTypes.TEXT },
  messages: { type: DataTypes.JSONB, defaultValue: [] },
  followUpScheduled: { type: DataTypes.DATE },
  followUpSent: { type: DataTypes.BOOLEAN, defaultValue: false }
}, {
  tableName: 'leads',
  timestamps: true,
  underscored: true
});

const Settings = sequelize.define('Settings', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  googleMapsApiKey: { type: DataTypes.STRING },
  apifyApiKey: { type: DataTypes.STRING },
  whatsappPhoneNumberId: { type: DataTypes.STRING },
  whatsappAccessToken: { type: DataTypes.TEXT },
  smtpHost: { type: DataTypes.STRING },
  smtpPort: { type: DataTypes.STRING },
  smtpUser: { type: DataTypes.STRING },
  smtpPass: { type: DataTypes.STRING },
  smtpFromEmail: { type: DataTypes.STRING },
  emailTemplate: { type: DataTypes.TEXT, defaultValue: 'Hello {{businessName}},\n\nI found your business on Google Maps and would like to offer you our professional IT services. We specialize in website development, digital marketing, and business automation.\n\nWould you be interested in a free consultation?\n\nBest regards,\nGenware Technologies' },
  emailFollowUpTemplate: { type: DataTypes.TEXT, defaultValue: 'Hello {{businessName}},\n\nJust following up on my previous message. Our IT services can help grow your business significantly.\n\nWould you like to schedule a call to discuss?\n\nBest regards,\nGenware Technologies' },
  emailFallbackEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
  messageTemplate: { type: DataTypes.TEXT, defaultValue: 'Hello {{businessName}}, I found your business on Google Maps and would like to offer you our professional IT services. We specialize in website development, digital marketing, and business automation. Would you be interested in a free consultation?' },
  followUpTemplate: { type: DataTypes.TEXT, defaultValue: 'Hello {{businessName}}, just following up on my previous message. Our IT services can help grow your business significantly. Would you like to schedule a call to discuss?' },
  autoFollowUpEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },
  followUpDelayHours: { type: DataTypes.INTEGER, defaultValue: 48 }
}, {
  tableName: 'settings',
  timestamps: true,
  underscored: true
});

User.hasMany(Lead, { foreignKey: 'userId' });
Lead.belongsTo(User, { foreignKey: 'userId' });
User.hasOne(Settings, { foreignKey: 'userId' });
Settings.belongsTo(User, { foreignKey: 'userId' });

// ============== MIDDLEWARE ==============

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Token is not valid' });
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// ============== AUTH ROUTES ==============

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, company, phone } = req.body;
    
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password, company, phone });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });

    await Settings.create({ userId: user.id });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        company: user.company,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        company: user.company,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/auth/me', auth, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============== LEADS ROUTES ==============

app.get('/api/leads', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, websiteStatus, city, category, search } = req.query;
    const where = { userId: req.user.id };

    if (websiteStatus) where.websiteStatus = websiteStatus;
    if (city) where.city = { [sequelize.Sequelize.Op.iLike]: `%${city}%` };
    if (category) where.category = { [sequelize.Sequelize.Op.iLike]: `%${category}%` };
    if (search) {
      where[sequelize.Sequelize.Op.or] = [
        { businessName: { [sequelize.Sequelize.Op.iLike]: `%${search}%` } },
        { phone: { [sequelize.Sequelize.Op.iLike]: `%${search}%` } }
      ];
    }

    const leads = await Lead.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    const total = await Lead.count({ where });

    res.json({
      leads,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/leads', auth, async (req, res) => {
  try {
    const leadData = { ...req.body, userId: req.user.id };
    const lead = await Lead.create(leadData);
    res.status(201).json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/leads/bulk', auth, async (req, res) => {
  try {
    console.log('===== BULK CREATE REQUEST =====');
    console.log('Leads data received:', JSON.stringify(req.body.leads, null, 2));
    const leadsData = req.body.leads.map(lead => ({
      ...lead,
      userId: req.user.id
    }));
    console.log('Leads data after mapping:', JSON.stringify(leadsData, null, 2));
    const leads = await Lead.bulkCreate(leadsData);
    console.log('Bulk create successful, created:', leads.length);
    res.status(201).json(leads);
  } catch (error) {
    console.error('Bulk create error:', error);
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/leads/export', auth, async (req, res) => {
  try {
    const leads = await Lead.findAll({ where: { userId: req.user.id }, order: [['createdAt', 'DESC']] });
    
    const csv = [
      'Business Name,Category,City,Phone,Website,Website Status,WhatsApp Sent,Reply Status,Interested,Deal Status,Deal Value',
      ...leads.map(l => 
        `"${l.businessName}","${l.category}","${l.city}","${l.phone}","${l.website}","${l.websiteStatus}","${l.whatsappSent}","${l.replyStatus}","${l.interested}","${l.dealStatus}","${l.dealValue}"`
      )
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=leads.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/leads/:id', auth, async (req, res) => {
  try {
    const lead = await Lead.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/leads/:id', auth, async (req, res) => {
  try {
    const lead = await Lead.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    await lead.update(req.body);
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/leads/:id', auth, async (req, res) => {
  try {
    const lead = await Lead.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    await lead.destroy();
    res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/leads', auth, async (req, res) => {
  try {
    await Lead.destroy({ where: { userId: req.user.id } });
    res.json({ message: 'All leads deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/leads/:id/status', auth, async (req, res) => {
  try {
    const { replyStatus, interested, dealStatus, dealValue, websiteStatus } = req.body;
    const updateData = {};
    
    if (replyStatus) updateData.replyStatus = replyStatus;
    if (interested) updateData.interested = interested;
    if (dealStatus) updateData.dealStatus = dealStatus;
    if (dealValue !== undefined) updateData.dealValue = dealValue;
    if (websiteStatus) updateData.websiteStatus = websiteStatus;

    const lead = await Lead.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    await lead.update(updateData);
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/leads/:id/notes', auth, async (req, res) => {
  try {
    const { note } = req.body;
    const lead = await Lead.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    
    await lead.update({ notes: note });
    await lead.save();
    
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============== GOOGLE MAPS SEARCH ==============

app.post('/api/leads/search', auth, async (req, res) => {
  try {
    const { category, location, apiKey, useApify } = req.body;
    
    console.log('\n========================================');
    console.log('SEARCH REQUEST RECEIVED');
    console.log('========================================');
    console.log('Search params:', { category, location, useApify, hasApiKey: !!apiKey });
    console.log('User ID:', req.user.id);
    console.log('Using Apify?', useApify);
    console.log('Using Google Maps?', !useApify);
    
    let results = [];
    
    if (useApify) {
      const actorId = 'compass~crawler-google-places';
      
      console.log('Starting Apify actor (async)...');
      
      // Combine category and location into search string
      const searchString = `${category} in ${location}`;
      
      // Start the actor (async)
      const startResponse = await axios.post(
        `https://api.apify.com/v2/acts/${actorId}/runs`,
        {
          searchStringsArray: [searchString],
          locationQuery: location,
          countryCode: 'in',
          maxCrawledPlaces: 20
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Start response:', JSON.stringify(startResponse.data));
      
      const runId = startResponse.data.data.id;
      console.log('Actor started, runId:', runId);
      
      // Poll for completion
      let runStatus = 'RUNNING';
      let attempts = 0;
      const maxAttempts = 60; // 60 * 5 = 5 minutes max
      
      while ((runStatus === 'RUNNING' || runStatus === 'CREATED') && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        const statusResponse = await axios.get(
          `https://api.apify.com/v2/acts/${actorId}/runs/${runId}`,
          { headers: { 'Authorization': `Bearer ${apiKey}` } }
        );
        runStatus = statusResponse.data.data.status;
        console.log('Run status:', runStatus);
        attempts++;
        
        if (runStatus === 'SUCCEEDED') break;
        if (runStatus === 'FAILED' || runStatus === 'ABORTED') {
          // Get error details
          const statusResponse = await axios.get(
            `https://api.apify.com/v2/acts/${actorId}/runs/${runId}`,
            { headers: { 'Authorization': `Bearer ${apiKey}` } }
          );
          console.log('Run error details:', JSON.stringify(statusResponse.data.data));
          throw new Error(`Actor ${runStatus.toLowerCase()}`);
        }
      }
      
      if (runStatus !== 'SUCCEEDED') {
        throw new Error('Actor timed out');
      }
      
      // Get results from dataset
      const datasetId = startResponse.data.data.defaultDatasetId;
      const datasetResponse = await axios.get(
        `https://api.apify.com/v2/datasets/${datasetId}/items`,
        { headers: { 'Authorization': `Bearer ${apiKey}` } }
      );
      
      console.log('Dataset items count:', datasetResponse.data.length);
      console.log('===== SCRAPED DATA FROM APIFY =====');
      if (datasetResponse.data.length > 0) {
        console.log('First result keys:', Object.keys(datasetResponse.data[0]));
        console.log('First result full:', JSON.stringify(datasetResponse.data[0], null, 2));
        
        // Check all possible rating field names
        const place = datasetResponse.data[0];
        console.log('\n===== CHECKING ALL POSSIBLE RATING FIELDS =====');
        console.log('place.rating:', place.rating);
        console.log('place.ratingScore:', place.ratingScore);
        console.log('place.score:', place.score);
        console.log('place.totalRating:', place.totalRating);
        console.log('place.averageRating:', place.averageRating);
        console.log('place.reviewsCount:', place.reviewsCount);
        console.log('place.reviewCount:', place.reviewCount);
        console.log('place.userRatingsTotal:', place.userRatingsTotal);
        console.log('place.totalReviews:', place.totalReviews);
        
        // Check all keys containing "rating" or "review"
        const ratingRelatedKeys = Object.keys(place).filter(k => 
          k.toLowerCase().includes('rating') || k.toLowerCase().includes('review') || k.toLowerCase().includes('score')
        );
        console.log('All rating/review related keys:', ratingRelatedKeys);
        
        // Print values for all rating-related keys
        ratingRelatedKeys.forEach(key => {
          console.log(`  ${key}:`, place[key]);
        });
      }
      
      results = datasetResponse.data.map(place => {
        console.log(`Place: ${place.title || place.name}`);
        console.log('  All keys:', Object.keys(place));
        console.log('  rating value:', place.rating);
        console.log('  phoneNumber:', place.phoneNumber);
        console.log('  temporarilyClosed:', place.temporarilyClosed);
        console.log('  permanentlyClosed:', place.permanentlyClosed);
        
        let closedStatus = null;
        if (place.temporarilyClosed) closedStatus = 'Temporarily Closed';
        else if (place.permanentlyClosed) closedStatus = 'Permanently Closed';
        
        // Try all possible rating field names
        const rating = place.rating || place.ratingScore || place.score || place.averageRating || place.totalRating || null;
        
        return {
          businessName: place.title || place.name,
          category: place.category || category,
          address: place.address,
          city: place.city || location,
          phone: place.phoneNumber || place.phone || '',
          phoneNumber: place.phoneNumber || place.phone || '',
          website: place.website || '',
          websiteStatus: place.website ? 'Has Website' : 'No Website',
          googleRating: rating,
          closedStatus: closedStatus
        };
      });
      
      console.log('===== FINAL APIFY RESULTS =====');
      console.log(JSON.stringify(results.slice(0, 3), null, 2));
    } else {
      const mapsApiKey = apiKey || process.env.GOOGLE_MAPS_API_KEY;
      
      const geocodeResponse = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json`,
        {
          params: {
            address: location,
            key: mapsApiKey
          }
        }
      );
      
      if (geocodeResponse.data.results.length === 0) {
        return res.status(400).json({ message: 'Location not found' });
      }
      
      const { lat, lng } = geocodeResponse.data.results[0].geometry.location;
      
      const placesResponse = await axios.get(
        `https://maps.googleapis.com/maps/api/place/nearbysearch/json`,
        {
          params: {
            location: `${lat},${lng}`,
            radius: 5000,
            keyword: category,
            key: mapsApiKey
          }
        }
      );
      
      console.log('===== GOOGLE NEARBYSEARCH RESPONSE =====');
      console.log('Status:', placesResponse.data.status);
      console.log('Number of results:', placesResponse.data.results?.length);
      if (placesResponse.data.results?.length > 0) {
        console.log('First place keys:', Object.keys(placesResponse.data.results[0]));
        console.log('First place sample:', JSON.stringify(placesResponse.data.results[0], null, 2));
      }
      
      for (const place of placesResponse.data.results) {
        let website = '';
        let websiteStatus = 'No Website';
        let rating = place.rating || null; // Try to get rating from nearbysearch first
        
        console.log(`Processing place: ${place.name}, place_id: ${place.place_id}, rating from nearbysearch: ${rating}`);
        
        if (place.place_id) {
          try {
            const detailsResponse = await axios.get(
              `https://maps.googleapis.com/maps/api/place/details/json`,
              {
                params: {
                  place_id: place.place_id,
                  fields: 'website,formatted_phone_number,rating,user_ratings_total',
                  key: mapsApiKey
                }
              }
            );
            
            console.log(`Place: ${place.name} - Details response status:`, detailsResponse.data.status);
            console.log(`Place: ${place.name} - Details result:`, JSON.stringify(detailsResponse.data.result, null, 2));
            
            website = detailsResponse.data.result?.website || '';
            websiteStatus = website ? 'Has Website' : 'No Website';
            
            // Use details rating if available, otherwise keep nearbysearch rating
            if (detailsResponse.data.result?.rating) {
              rating = detailsResponse.data.result.rating;
              console.log(`Place: ${place.name} - Got rating from details API: ${rating}`);
            } else {
              console.log(`Place: ${place.name} - No rating in details, using nearbysearch rating: ${rating}`);
            }
            
            results.push({
              businessName: place.name,
              category: place.types?.[0] || category,
              address: place.vicinity,
              city: location,
              phone: place.raw?.formatted_phone_number || '',
              website,
              websiteStatus,
              googleRating: rating
            });
          } catch (e) {
            console.log(`Place: ${place.name} - Details API error: ${e.message}, using nearbysearch rating:`, place.rating);
            results.push({
              businessName: place.name,
              category: place.types?.[0] || category,
              address: place.vicinity,
              city: location,
              phone: place.raw?.formatted_phone_number || '',
              website: '',
              websiteStatus: 'No Website',
              googleRating: place.rating || null
            });
          }
        } else {
          console.log(`Place: ${place.name} - No place_id, using nearbysearch rating:`, place.rating);
          results.push({
            businessName: place.name,
            category: place.types?.[0] || category,
            address: place.vicinity,
            city: location,
            phone: place.raw?.formatted_phone_number || '',
            website: '',
            websiteStatus: 'No Website',
            googleRating: place.rating || null
          });
        }
      }
    }

    console.log('===== FINAL RESULTS BEING SENT TO FRONTEND =====');
    console.log('Total results:', results.length);
    console.log('Results with ratings:', results.filter(r => r.googleRating !== null).length);
    console.log('Sample results:', JSON.stringify(results.slice(0, 3), null, 2));

    res.json(results);
  } catch (error) {
    console.error('Search error:', error.message);
    console.error('Error response:', error.response?.data);
    res.status(500).json({ 
      message: 'Error searching businesses: ' + error.message,
      details: error.response?.data
    });
  }
});

// ============== WHATSAPP ROUTES ==============

app.post('/api/whatsapp/send', auth, async (req, res) => {
  try {
    const { leadId, useEmailFallback } = req.body;
    console.log('WhatsApp send - leadId:', leadId, typeof leadId);
    console.log('WhatsApp send - userId:', req.user.id);
    
    if (!leadId) {
      return res.status(400).json({ message: 'Lead ID is required' });
    }
    
    const leadIdNum = parseInt(leadId);
    if (isNaN(leadIdNum)) {
      return res.status(400).json({ message: 'Invalid Lead ID' });
    }
    
    const settings = await Settings.findOne({ where: { userId: req.user.id } });
    const lead = await Lead.findOne({ where: { id: leadIdNum, userId: req.user.id } });
    
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    
    const message = settings.messageTemplate
      .replace('{{businessName}}', lead.businessName)
      .replace('{{category}}', lead.category)
      .replace('{{city}}', lead.city);
    
    const phoneNumberId = settings.whatsappPhoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = settings.whatsappAccessToken || process.env.WHATSAPP_ACCESS_TOKEN;
    
    let whatsappFailed = false;
    let whatsappError = null;
    
    if (lead.phone && phoneNumberId && accessToken) {
      try {
        const response = await axios.post(
          `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
          {
            messaging_product: 'whatsapp',
            to: lead.phone.replace(/\D/g, ''),
            type: 'text',
            text: { body: message }
          },
          {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            }
          }
        );
        
        lead.whatsappSent = true;
        lead.whatsappSentAt = Date.now();
        lead.followUpScheduled = new Date(Date.now() + (settings.followUpDelayHours || 48) * 60 * 60 * 1000);
        lead.messages.push({
          type: 'initial',
          content: message,
          sentAt: Date.now(),
          status: 'sent'
        });
        
        await lead.save();
        
        return res.json({ success: true, message: 'WhatsApp message sent', data: response.data });
      } catch (apiError) {
        console.error('WhatsApp API Error:', apiError.response?.data || apiError.message);
        whatsappFailed = true;
        whatsappError = apiError.response?.data || apiError.message;
      }
    } else {
      whatsappFailed = true;
      whatsappError = lead.phone ? 'WhatsApp API not configured' : 'No phone number available';
    }
    
    const emailFallbackEnabled = settings.emailFallbackEnabled || useEmailFallback;
    const hasEmailConfig = settings.smtpHost && settings.smtpUser && settings.smtpPass;
    const hasLeadEmail = lead.email;
    
    if (emailFallbackEnabled && hasEmailConfig && hasLeadEmail) {
      console.log('Falling back to email...');
      try {
        const emailMessage = settings.emailTemplate
          .replace('{{businessName}}', lead.businessName)
          .replace('{{category}}', lead.category)
          .replace('{{city}}', lead.city);
        
        await sendEmail(settings, lead.email, 'IT Services Inquiry - Genware Technologies', emailMessage);
        
        lead.whatsappSent = true;
        lead.whatsappSentAt = Date.now();
        lead.followUpScheduled = new Date(Date.now() + (settings.followUpDelayHours || 48) * 60 * 60 * 1000);
        lead.messages.push({
          type: 'email',
          content: message,
          sentAt: Date.now(),
          status: 'sent',
          to: lead.email,
          fallbackFrom: 'whatsapp_failed'
        });
        
        await lead.save();
        
        return res.json({ 
          success: true, 
          message: 'WhatsApp failed, email sent as fallback', 
          email: lead.email,
          whatsappError
        });
      } catch (emailError) {
        console.error('Email Fallback Error:', emailError.message);
        return res.status(500).json({ 
          message: 'Failed to send both WhatsApp and email', 
          whatsappError,
          emailError: emailError.message 
        });
      }
    }
    
    return res.status(500).json({ 
      message: 'Failed to send WhatsApp message', 
      error: whatsappError,
      emailFallbackAvailable: hasEmailConfig && hasLeadEmail
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/whatsapp/send-followup', auth, async (req, res) => {
  try {
    const { leadId } = req.body;
    
    const settings = await Settings.findOne({ where: { userId: req.user.id } });
    const lead = await Lead.findOne({ where: { id: leadId, userId: req.user.id } });
    
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    
    const message = settings.followUpTemplate
      .replace('{{businessName}}', lead.businessName)
      .replace('{{category}}', lead.category)
      .replace('{{city}}', lead.city);
    
    const phoneNumberId = settings.whatsappPhoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = settings.whatsappAccessToken || process.env.WHATSAPP_ACCESS_TOKEN;
    
    try {
      await axios.post(
        `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: lead.phone.replace(/\D/g, ''),
          type: 'text',
          text: { body: message }
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      lead.followUpSent = true;
      lead.messages.push({
        type: 'followup',
        content: message,
        sentAt: Date.now(),
        status: 'sent'
      });
      
      await lead.save();
      
      res.json({ success: true, message: 'Follow-up message sent' });
    } catch (apiError) {
      return res.status(500).json({ message: 'Failed to send follow-up' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/whatsapp/webhook', async (req, res) => {
  try {
    const { entry } = req.body;
    
    if (entry && entry[0]?.changes) {
      console.log('WhatsApp Webhook received:', JSON.stringify(req.body));
    }
    
    res.json({ status: 'ok' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/whatsapp/webhook', async (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  
  const verifyToken = 'leadgen_verify_token';
  
  if (mode === 'subscribe' && token === verifyToken) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// ============== EMAIL HELPER ==============

const sendEmail = async (settings, toEmail, subject, body) => {
  const transporter = nodemailer.createTransport({
    host: settings.smtpHost,
    port: parseInt(settings.smtpPort) || 587,
    secure: settings.smtpPort === '465',
    auth: {
      user: settings.smtpUser,
      pass: settings.smtpPass
    }
  });

  await transporter.sendMail({
    from: settings.smtpFromEmail || settings.smtpUser,
    to: toEmail,
    subject: subject,
    text: body
  });
};

// ============== EMAIL ROUTES ==============

app.post('/api/email/send', auth, async (req, res) => {
  try {
    const { leadId, email } = req.body;
    
    if (!leadId) {
      return res.status(400).json({ message: 'Lead ID is required' });
    }
    
    const leadIdNum = parseInt(leadId);
    if (isNaN(leadIdNum)) {
      return res.status(400).json({ message: 'Invalid Lead ID' });
    }
    
    const settings = await Settings.findOne({ where: { userId: req.user.id } });
    const lead = await Lead.findOne({ where: { id: leadIdNum, userId: req.user.id } });
    
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    
    if (!settings.smtpHost || !settings.smtpUser || !settings.smtpPass) {
      return res.status(400).json({ message: 'Email SMTP not configured' });
    }
    
    const targetEmail = email || lead.email;
    if (!targetEmail) {
      return res.status(400).json({ message: 'No email address available' });
    }
    
    const message = settings.emailTemplate
      .replace('{{businessName}}', lead.businessName)
      .replace('{{category}}', lead.category)
      .replace('{{city}}', lead.city);
    
    try {
      await sendEmail(settings, targetEmail, 'IT Services Inquiry - Genware Technologies', message);
      
      lead.whatsappSent = true;
      lead.whatsappSentAt = Date.now();
      lead.followUpScheduled = new Date(Date.now() + (settings.followUpDelayHours || 48) * 60 * 60 * 1000);
      lead.messages.push({
        type: 'email',
        content: message,
        sentAt: Date.now(),
        status: 'sent',
        to: targetEmail
      });
      
      await lead.save();
      
      res.json({ success: true, message: 'Email sent successfully', to: targetEmail });
    } catch (apiError) {
      console.error('Email Send Error:', apiError.message);
      return res.status(500).json({ message: 'Failed to send email', error: apiError.message });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/email/send-followup', auth, async (req, res) => {
  try {
    const { leadId, email } = req.body;
    
    if (!leadId) {
      return res.status(400).json({ message: 'Lead ID is required' });
    }
    
    const leadIdNum = parseInt(leadId);
    if (isNaN(leadIdNum)) {
      return res.status(400).json({ message: 'Invalid Lead ID' });
    }
    
    const settings = await Settings.findOne({ where: { userId: req.user.id } });
    const lead = await Lead.findOne({ where: { id: leadIdNum, userId: req.user.id } });
    
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    
    const targetEmail = email || lead.email;
    if (!targetEmail) {
      return res.status(400).json({ message: 'No email address available' });
    }
    
    const message = settings.emailFollowUpTemplate
      .replace('{{businessName}}', lead.businessName)
      .replace('{{category}}', lead.category)
      .replace('{{city}}', lead.city);
    
    try {
      await sendEmail(settings, targetEmail, 'Following up - Genware Technologies', message);
      
      lead.followUpSent = true;
      lead.messages.push({
        type: 'email_followup',
        content: message,
        sentAt: Date.now(),
        status: 'sent',
        to: targetEmail
      });
      
      await lead.save();
      
      res.json({ success: true, message: 'Follow-up email sent successfully' });
    } catch (apiError) {
      return res.status(500).json({ message: 'Failed to send follow-up email' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============== SETTINGS ROUTES ==============

app.get('/api/settings', auth, async (req, res) => {
  try {
    let settings = await Settings.findOne({ where: { userId: req.user.id } });
    if (!settings) {
      settings = await Settings.create({ userId: req.user.id });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/settings', auth, async (req, res) => {
  try {
    console.log('Saving settings for user:', req.user.id);
    console.log('Settings data:', req.body);
    
    const [settings] = await Settings.upsert(
      { userId: req.user.id, ...req.body },
      { returning: true }
    );
    res.json(settings);
  } catch (error) {
    console.error('Settings error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

// ============== DASHBOARD ROUTES ==============

app.get('/api/dashboard/stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const totalLeads = await Lead.count({ where: { userId } });
    const messagesSent = await Lead.count({ where: { userId, whatsappSent: true } });
    const repliesReceived = await Lead.count({ where: { userId, replyStatus: 'Replied' } });
    const dealsWon = await Lead.count({ where: { userId, dealStatus: 'Won' } });
    
    const revenueResult = await Lead.findAll({
      where: { userId, dealStatus: 'Won' },
      attributes: [[sequelize.fn('SUM', sequelize.col('deal_value')), 'total']]
    });
    
    const revenue = revenueResult[0]?.dataValues?.total || 0;
    
    const leadsByCategory = await Lead.findAll({
      where: { userId },
      attributes: ['category', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['category'],
      order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
      limit: 5
    });
    
    const leadsByCity = await Lead.findAll({
      where: { userId },
      attributes: ['city', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['city'],
      order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
      limit: 5
    });
    
    const leadsByMonth = await Lead.findAll({
      where: { userId },
      attributes: [[sequelize.fn('EXTRACT', sequelize.literal('MONTH FROM created_at')), 'month'], [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: [sequelize.fn('EXTRACT', sequelize.literal('MONTH FROM created_at'))],
      order: [[sequelize.literal('month'), 'ASC']]
    });
    
    res.json({
      totalLeads,
      messagesSent,
      repliesReceived,
      dealsWon,
      revenue,
      leadsByCategory: leadsByCategory.map(r => ({ _id: r.category, count: parseInt(r.dataValues.count) })),
      leadsByCity: leadsByCity.map(r => ({ _id: r.city, count: parseInt(r.dataValues.count) })),
      leadsByMonth: leadsByMonth.map(r => ({ _id: parseInt(r.dataValues.month), count: parseInt(r.dataValues.count) }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============== QUOTATION ROUTES ==============

app.post('/api/quotation/generate', auth, async (req, res) => {
  try {
    const { leadId, packageType, customAmount } = req.body;
    
    const lead = await Lead.findByPk(leadId);
    
    const pricing = {
      'Basic': 15000,
      'Business': 25000,
      'Premium': 40000
    };
    
    const amount = customAmount || pricing[packageType] || 15000;
    
    const doc = new PDFDocument({ margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=quotation-${lead?.businessName || 'client'}.pdf`);
    
    doc.pipe(res);
    
    doc.rect(0, 0, doc.page.width, 100).fill('#0F172A');
    
    doc.fillColor('#FFFFFF')
       .fontSize(28)
       .font('Helvetica-Bold')
       .text('GENWARE TECHNOLOGIES', 50, 35, { align: 'center' });
    
    doc.fontSize(12)
       .font('Helvetica')
       .text('IT Services | Web Development | Digital Marketing', 50, 65, { align: 'center' });
    
    doc.moveDown(3);
    
    doc.fillColor('#1E293B')
       .fontSize(24)
       .font('Helvetica-Bold')
       .text('QUOTATION', 50, 130);
    
    doc.moveDown(0.5);
    
    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#64748B')
       .text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 50);
    
    doc.moveDown(1);
    
    doc.fillColor('#1E293B')
       .fontSize(14)
       .font('Helvetica-Bold')
       .text('To:', 50);
    
    doc.font('Helvetica')
       .fontSize(12)
       .text(lead?.businessName || 'Client Name', 50);
    
    if (lead?.address) {
      doc.text(lead.address);
    }
    if (lead?.city) {
      doc.text(lead.city + (lead?.state ? ', ' + lead.state : ''));
    }
    if (lead?.phone) {
      doc.text('Phone: ' + lead.phone);
    }
    
    doc.moveDown(1);
    
    doc.fillColor('#1E293B')
       .fontSize(14)
       .font('Helvetica-Bold')
       .text('Proposed Solution:', 50);
    
    doc.moveDown(0.5);
    
    const packageDesc = {
      'Basic': 'Static Website with 5 pages, Contact Form, Basic SEO, Mobile Responsive',
      'Business': 'Dynamic Website with CMS, 10 pages, Contact Form, SEO, Social Media Integration, Analytics',
      'Premium': 'E-commerce/Full-featured Website, Unlimited pages, Advanced SEO, Social Media, Analytics, 1 Year Support'
    };
    
    doc.font('Helvetica')
       .fontSize(12)
       .text(`${packageType || 'Basic'} Package`, 50);
    doc.text(packageDesc[packageType] || packageDesc['Basic']);
    
    doc.moveDown(1);
    
    const tableTop = 350;
    
    doc.font('Helvetica-Bold')
       .fontSize(12);
    
    doc.rect(50, tableTop, 250, 25).fill('#E2E8F0');
    doc.rect(300, tableTop, 200, 25).fill('#E2E8F0');
    
    doc.fillColor('#1E293B')
       .text('Description', 55, tableTop + 8);
    doc.text('Amount (INR)', 305, tableTop + 8);
    
    doc.rect(50, tableTop + 25, 250, 30).stroke('#E2E8F0');
    doc.rect(300, tableTop + 25, 200, 30).stroke('#E2E8F0');
    
    doc.font('Helvetica')
       .fontSize(11)
       .fillColor('#1E293B')
       .text(`${packageType || 'Basic'} Package Services`, 55, tableTop + 33);
    doc.text(`₹${amount.toLocaleString('en-IN')}`, 305, tableTop + 33);
    
    doc.rect(50, tableTop + 55, 250, 30).stroke('#E2E8F0');
    doc.rect(300, tableTop + 55, 200, 30).stroke('#E2E8F0');
    
    doc.font('Helvetica-Bold')
       .text('Total', 55, tableTop + 63);
    doc.text(`₹${amount.toLocaleString('en-IN')}`, 305, tableTop + 63);
    
    doc.moveDown(3);
    
    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#64748B')
       .text('Terms & Conditions:', 50);
    doc.text('1. 50% advance payment required to start the project', 50);
    doc.text('2. Project delivery within 15-30 days depending on package', 50);
    doc.text('3. Additional changes will be charged separately', 50);
    doc.text('4. Quote valid for 30 days', 50);
    
    doc.moveDown(2);
    
    doc.fillColor('#3B82F6')
       .fontSize(12)
       .text('Contact us: info@genware.in | +91 98765 43210', 50);
    
    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============== SCHEDULED FOLLOW-UPS ==============

cron.schedule('*/15 * * * *', async () => {
  try {
    const now = new Date();
    const settingsList = await Settings.findAll({ where: { autoFollowUpEnabled: true } });
    
    for (const settings of settingsList) {
      const leads = await Lead.findAll({
        where: {
          userId: settings.userId,
          whatsappSent: true,
          followUpSent: false,
          replyStatus: 'No Reply',
          followUpScheduled: { [sequelize.Sequelize.Op.lte]: now }
        }
      });
      
      for (const lead of leads) {
        const message = settings.followUpTemplate
          .replace('{{businessName}}', lead.businessName);
        
        const phoneNumberId = settings.whatsappPhoneNumberId;
        const accessToken = settings.whatsappAccessToken;
        
        if (phoneNumberId && accessToken && lead.phone) {
          try {
            await axios.post(
              `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
              {
                messaging_product: 'whatsapp',
                to: lead.phone.replace(/\D/g, ''),
                type: 'text',
                text: { body: message }
              },
              {
                headers: {
                  'Authorization': `Bearer ${accessToken}`,
                  'Content-Type': 'application/json'
                }
              }
            );
            
            const currentMessages = lead.messages || [];
            await lead.update({
              followUpSent: true,
              messages: [...currentMessages, {
                type: 'followup',
                content: message,
                sentAt: new Date(),
                status: 'sent'
              }]
            });
            
            console.log(`Follow-up sent to ${lead.businessName}`);
          } catch (e) {
            console.error(`Failed to send follow-up to ${lead.businessName}`);
          }
        }
      }
    }
  } catch (error) {
    console.error('Scheduler error:', error.message);
  }
});

// ============== HEALTH CHECK ==============

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============== START SERVER ==============

sequelize.sync({ alter: true }).then(() => {
  console.log('PostgreSQL Connected & Models Synced');
  app.listen(PORT, () => {
    console.log(`LeadGen Engine API running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Database connection error:', err);
});
