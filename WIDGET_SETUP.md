# AI Widget - Setup Guide

## 📦 Files

```
widget.js        - Main widget JavaScript
widget.css       - Widget styles
demo.html        - Demo page (for testing)
```

## 🚀 Quick Start

### 1. Host Files

Upload `widget.js` and `widget.css` to your CDN or web server.

**Recommended: AWS S3 + CloudFront**

```bash
# Upload to S3
aws s3 cp widget.js s3://your-bucket/widget/v1/widget.js --acl public-read
aws s3 cp widget.css s3://your-bucket/widget/v1/widget.css --acl public-read

# Set content types
aws s3 cp widget.js s3://your-bucket/widget/v1/widget.js --content-type "application/javascript" --acl public-read
aws s3 cp widget.css s3://your-bucket/widget/v1/widget.css --content-type "text/css" --acl public-read
```

**Alternative: Serve from N8N EC2**

```bash
# SSH into EC2
ssh -i your-key.pem ubuntu@54.242.174.227

# Create widget directory
mkdir -p /var/www/widget
cd /var/www/widget

# Upload files (from local machine)
scp -i your-key.pem widget.js widget.css ubuntu@54.242.174.227:/var/www/widget/

# Configure nginx to serve files
sudo nano /etc/nginx/sites-available/widget

# Add this configuration:
server {
    listen 80;
    server_name 54.242.174.227;
    
    location /widget/ {
        root /var/www;
        add_header Access-Control-Allow-Origin *;
        add_header Cache-Control "public, max-age=3600";
    }
}

# Enable and restart
sudo ln -s /etc/nginx/sites-available/widget /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 2. Embed Widget on Client Website

Add this code before closing `</body>` tag:

```html
<!-- AI Widget -->
<link rel="stylesheet" href="https://your-cdn.com/widget/v1/widget.css">
<script src="https://your-cdn.com/widget/v1/widget.js"></script>
<script>
  aiWidget('init', {
    apiKey: 'pk_live_your_client_api_key_here'
  });
</script>
```

### 3. Advanced Embed (Async Loading)

For better performance, use async loading:

```html
<script>
  (function(w,d,s,o,f,js,fjs){
    w['AIWidget']=o;w[o]=w[o]||function(){(w[o].q=w[o].q||[]).push(arguments)};
    js=d.createElement(s),fjs=d.getElementsByTagName(s)[0];
    js.id=o;js.src=f;js.async=1;fjs.parentNode.insertBefore(js,fjs);
  }(window,document,'script','aiWidget','https://your-cdn.com/widget/v1/widget.js'));
  
  aiWidget('init', {
    apiKey: 'pk_live_your_client_api_key_here',
    position: 'bottom-right',      // or 'bottom-left'
    primaryColor: '#1976d2',        // Optional: override brand color
    welcomeMessage: 'How can we help?' // Optional: custom message
  });
</script>
<link rel="stylesheet" href="https://your-cdn.com/widget/v1/widget.css">
```

## ⚙️ Configuration Options

```javascript
aiWidget('init', {
  // Required
  apiKey: 'pk_live_xxx',           // Client's API key
  
  // Optional
  position: 'bottom-right',        // 'bottom-right' | 'bottom-left'
  primaryColor: '#1976d2',         // Override theme color
  secondaryColor: '#424242',       // Override secondary color
  welcomeMessage: 'Hello!',        // Custom welcome message
});
```

## 🔌 Backend Integration

### 1. Create Widget Config Endpoint in N8N

**Workflow**: Widget Config API

**Webhook**: `GET /webhook/widget-config`

**Query Parameters**: `api_key`

**Supabase Node**:
```sql
SELECT * FROM get_widget_config('={{ $json.query.api_key }}');
```

**Response Node**:
```json
{
  "client_id": "...",
  "domain": "...",
  "brand_name": "...",
  "logo_url": "...",
  "primary_color": "#1976d2",
  "secondary_color": "#424242",
  "enabled_services": ["hotel", "restaurant"],
  "has_partners": true,
  "widget_position": "bottom-right",
  "welcome_message": "..."
}
```

### 2. Update Message Router (API Key Validation)

Add at the start of Message Router workflow:

**Node**: Validate API Key (Supabase)
```sql
SELECT * FROM validate_api_key('={{ $json.body.api_key }}');
```

**Node**: Check Valid (IF)
```javascript
// Condition
{{ $json.is_valid === true }}

// If FALSE: Return error
{
  "error": "Invalid API key",
  "code": "INVALID_API_KEY"
}
```

## 📋 API Endpoints

Widget expects these endpoints:

### 1. Send Message
```
POST /webhook/chat
Content-Type: application/json

{
  "api_key": "pk_live_xxx",
  "client_id": "uuid",
  "domain": "clientdomain.com",
  "message": "user message",
  "session_id": "uuid or null"
}

Response:
{
  "response": "AI response text",
  "session_id": "uuid",
  "status": "completed",
  "timestamp": "2025-10-31T..."
}

Or for async:
{
  "status": "processing",
  "task_id": "uuid",
  "session_id": "uuid",
  "estimated_time": 5000
}
```

### 2. Get Widget Config
```
GET /webhook/widget-config?api_key=pk_live_xxx

Response:
{
  "client_id": "uuid",
  "domain": "clientdomain.com",
  "brand_name": "Client Name",
  "logo_url": "https://...",
  "primary_color": "#1976d2",
  "secondary_color": "#424242",
  "enabled_services": ["hotel", "restaurant"],
  "has_partners": true,
  "widget_position": "bottom-right",
  "welcome_message": "Welcome message"
}
```

### 3. Poll Status (Optional - for async)
```
GET /webhook/chat/status?task_id=uuid

Response:
{
  "status": "completed",
  "result": {
    "response": "AI response"
  }
}
```

## 🧪 Testing

### Local Testing

1. Open `demo.html` in browser
2. Update widget.js endpoints to point to localhost/dev
3. Click widget button and test

### Test Queries

```
- "hotels in dubai"
- "show me restaurants in london"
- "hotels in singapore"
- "find hotels in new york"
- "restaurants in new delhi"
```

### Test API Key

```
pk_live_test_dubai_hotel_demo_key_001
```

## 🎨 Customization

### White-Label Branding

All branding comes from database (`client_settings` table):

- Brand name
- Logo URL
- Primary color
- Secondary color
- Welcome message
- Widget position

Update via SQL:

```sql
UPDATE client_settings
SET 
  brand_name = 'Your Hotel Name',
  logo_url = 'https://your-domain.com/logo.png',
  primary_color = '#FF5722',
  welcome_message = 'Welcome to our hotel!'
WHERE api_key = 'pk_live_your_key';
```

### CSS Customization

Override styles by adding CSS after widget.css:

```html
<link rel="stylesheet" href="https://cdn.../widget.css">
<style>
  .ai-widget-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
  }
  
  .ai-widget-button {
    background: #FF5722 !important;
  }
</style>
```

## 📱 Mobile Support

Widget automatically adapts:
- **Desktop**: 400x600px floating window
- **Mobile**: Full screen overlay

## 🔒 Security

- API keys are public (safe in embed code)
- Rate limiting: 1000 req/hour per key
- CORS enabled for widget domain
- Session-based authentication

## 🐛 Troubleshooting

### Widget not appearing
- Check console for errors
- Verify widget.js and widget.css loaded
- Confirm API key is valid

### "Invalid API key" error
- Run: `SELECT * FROM validate_api_key('your_key');`
- Check `api_keys` table `is_active` = true
- Verify client_settings.status = 'active'

### Styling conflicts
- Widget uses `#ai-widget-container` as root
- All styles scoped to prevent conflicts
- Uses CSS variables for theming

### CORS errors
- Add CORS headers to N8N endpoints
- Or serve widget from same domain as N8N

## 📊 Analytics (Future)

Track widget usage:
- Widget opens
- Messages sent
- Conversions
- Average session duration

## 🚀 Deployment Checklist

- [ ] Upload widget files to CDN/server
- [ ] Create Widget Config endpoint in N8N
- [ ] Add API key validation to Message Router
- [ ] Test with demo.html locally
- [ ] Generate client API key
- [ ] Insert client_settings record
- [ ] Give embed code to client
- [ ] Test on client's staging site
- [ ] Monitor for errors
- [ ] Deploy to production

## 📞 Support

For issues:
1. Check browser console for errors
2. Verify API key in Supabase
3. Test N8N endpoints with curl
4. Check N8N workflow execution logs

---

**Version**: 1.0.0 (Phase 1)
**Last Updated**: 2025-10-31
