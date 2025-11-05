# Widget Quick Reference Card

## 📁 Files Created

```
widget.js                          - Main widget (400+ lines)
widget.css                         - Styles (600+ lines)
demo.html                          - Demo page
WIDGET_SETUP.md                    - Complete guide
WIDGET_BUILD_SUMMARY.md            - Build overview
N8N_Widget_Config_Workflow.json    - N8N workflow
add_widget_tables.sql              - Database schema
widget_tables_guide.md             - DB reference
```

---

## ⚡ Quick Deploy

### 1️⃣ Database (Already Done ✅)
```sql
-- Tables created: client_settings, api_keys
-- Test key: pk_live_test_dubai_hotel_demo_key_001
```

### 2️⃣ N8N Workflow
```
1. Import: N8N_Widget_Config_Workflow.json
2. Update Supabase credential
3. Activate
4. URL: http://54.242.174.227:5678/webhook/widget-config
```

### 3️⃣ Host Widget
```bash
# Option A: S3 + CloudFront
aws s3 cp widget.js widget.css s3://bucket/widget/v1/

# Option B: EC2 Nginx
scp widget.* ubuntu@54.242.174.227:/var/www/widget/
```

### 4️⃣ Update Endpoints in widget.js
```javascript
// Line 10-14
const CONFIG = {
  apiEndpoint: 'http://54.242.174.227:5678/webhook/chat',
  configEndpoint: 'http://54.242.174.227:5678/webhook/widget-config',
  ...
};
```

### 5️⃣ Test
```bash
open demo.html
# Try: "hotels in dubai"
```

---

## 🔌 Embed Code (Give to Client)

```html
<link rel="stylesheet" href="https://your-cdn.com/widget/v1/widget.css">
<script src="https://your-cdn.com/widget/v1/widget.js"></script>
<script>
  aiWidget('init', {
    apiKey: 'pk_live_client_api_key_here'
  });
</script>
```

---

## 🧪 Test Commands

### Test Config Endpoint
```bash
curl "http://54.242.174.227:5678/webhook/widget-config?api_key=pk_live_test_dubai_hotel_demo_key_001"
```

### Test Chat Endpoint
```bash
curl -X POST http://54.242.174.227:5678/webhook/chat \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "pk_live_test_dubai_hotel_demo_key_001",
    "client_id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
    "domain": "dubaihotel.com",
    "message": "hotels in dubai"
  }'
```

### Test Queries
```
✓ "hotels in dubai"
✓ "restaurants in london"
✓ "hotels in singapore"
✓ "find hotels in new york"
✓ "restaurants in new delhi"
```

---

## 🎨 Create New Client

### Generate API Key
```sql
SELECT generate_api_key('pk_live');
-- Returns: pk_live_xxxxx
```

### Insert Client Settings
```sql
INSERT INTO client_settings (
  client_id,
  api_key,
  domain,
  brand_name,
  logo_url,
  primary_color,
  enabled_services
) VALUES (
  'new-client-uuid',
  'pk_live_generated_key',
  'client-domain.com',
  'Client Hotel Name',
  'https://example.com/logo.png',
  '#1976d2',
  ARRAY['hotel', 'restaurant']
);
```

### Insert API Key Record
```sql
INSERT INTO api_keys (
  api_key,
  client_id,
  key_type,
  key_name
) VALUES (
  'pk_live_generated_key',
  'new-client-uuid',
  'live',
  'Production Key'
);
```

---

## 📊 Widget Config Options

```javascript
aiWidget('init', {
  // Required
  apiKey: 'pk_live_xxx',
  
  // Optional (override DB config)
  position: 'bottom-right',     // or 'bottom-left'
  primaryColor: '#FF5722',
  secondaryColor: '#424242',
  welcomeMessage: 'Hello!'
});
```

---

## 🔍 Troubleshooting

### Widget Not Appearing
```
1. Check console for errors
2. Verify widget.js/css loaded
3. Confirm API key valid:
   SELECT * FROM validate_api_key('pk_live_xxx');
```

### Invalid API Key
```sql
-- Check key status
SELECT * FROM api_keys WHERE api_key = 'pk_live_xxx';

-- Activate key
UPDATE api_keys SET is_active = true WHERE api_key = 'pk_live_xxx';

-- Check client status
SELECT * FROM client_settings WHERE api_key = 'pk_live_xxx';
```

### CORS Errors
```
Add to N8N response headers:
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, OPTIONS
```

---

## 📦 Tech Stack

### Frontend
- Vanilla JavaScript (ES6+)
- CSS3 with CSS Variables
- No external dependencies

### Backend
- N8N workflows (8 total)
- MCP Servers (5 Lambda handlers)
- Supabase PostgreSQL (19 tables)
- Claude API (Sonnet 4.5)

### Infrastructure
- AWS Lambda (MCP hosting)
- AWS S3 + CloudFront (widget CDN)
- EC2 (N8N + Nginx)

---

## 🎯 Features Status

| Feature | Status | Notes |
|---------|--------|-------|
| Text Chat | ✅ Done | Fully functional |
| Voice I/O | 🔜 Phase 2 | Button disabled |
| Payments | 🔜 Phase 2 | Button disabled |
| Cart | ✅ Done | Basic UI only |
| White-label | ✅ Done | DB-driven theming |
| Mobile | ✅ Done | Responsive |
| Async | ✅ Done | Polling implemented |
| Multi-tenant | ✅ Done | API key auth |

---

## 📞 Support Checklist

Before contacting support:
- [ ] Check browser console
- [ ] Verify API key in Supabase
- [ ] Test N8N endpoints with curl
- [ ] Check N8N execution logs
- [ ] Verify CORS headers
- [ ] Test on different browser

---

## 🚀 Performance

Current: ~12s response time
Target: <3s (Phase 2)

Optimization options:
- Switch AI model
- Add caching
- Use streaming
- Optimize MCP calls

---

## 📝 Important URLs

```
Widget Demo: file:///path/to/demo.html
N8N UI: http://54.242.174.227:5678
MCP API: https://ppve41wv3f.execute-api.us-east-1.amazonaws.com/mcp
Supabase: https://cbtgdrvsrbfizhcmqisa.supabase.co
```

---

## ✅ Deployment Checklist

- [ ] Database tables created
- [ ] N8N workflow imported
- [ ] Widget files uploaded
- [ ] Endpoints updated in widget.js
- [ ] Demo tested locally
- [ ] API key generated for client
- [ ] Client settings added to DB
- [ ] Embed code provided to client
- [ ] Tested on staging
- [ ] Deployed to production
- [ ] Monitoring enabled

---

**Version**: 1.0.0  
**Status**: Ready for Testing  
**Last Updated**: 2025-10-31

Need help? Check WIDGET_SETUP.md for detailed instructions.
