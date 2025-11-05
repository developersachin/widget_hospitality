# Widget Tables - Quick Reference

## Tables Created

### 1. client_settings
- **Purpose**: Store widget configuration and branding per client
- **Key Fields**:
  - `api_key` (unique, pk_live_xxx format)
  - `brand_name`, `logo_url`, colors
  - `enabled_services[]` (hotel, restaurant)
  - `widget_position`, `welcome_message`
  - `status` (active/suspended/inactive)

### 2. api_keys
- **Purpose**: Track API key usage and manage access
- **Key Fields**:
  - `api_key` (unique)
  - `key_type` (live/test)
  - `is_active`, `rate_limit`
  - `usage_count`, `last_used_at`
  - `expires_at`, `revoked_at`

## Helper Functions

### validate_api_key(api_key)
Validates API key and returns client info:
```sql
SELECT * FROM validate_api_key('pk_live_test_dubai_hotel_demo_key_001');
```

Returns:
- `is_valid` (boolean)
- `client_id` (uuid)
- `enabled_services` (text[])
- `rate_limit` (integer)

### get_widget_config(api_key)
Retrieves full widget configuration:
```sql
SELECT * FROM get_widget_config('pk_live_test_dubai_hotel_demo_key_001');
```

Returns all branding/config for the widget.

### generate_api_key(prefix)
Generates new API key:
```sql
SELECT generate_api_key('pk_live');
-- Returns: pk_live_XyZ123AbC456...
```

## Usage in N8N

### 1. Widget Config Endpoint
Create new N8N workflow:

**Webhook**: GET /api/widget/config

**Supabase Query**:
```sql
SELECT * FROM get_widget_config('={{ $json.query.api_key }}');
```

**Response**:
```json
{
  "client_id": "...",
  "brand_name": "Dubai Grand Hotel",
  "logo_url": "...",
  "primary_color": "#1976d2",
  "enabled_services": ["hotel", "restaurant"],
  "has_partners": true,
  "widget_position": "bottom-right",
  "welcome_message": "Welcome..."
}
```

### 2. Update Message Router
Add API key validation at start:

**Before "Get Session" node**, add:

**Node**: Supabase Query (Validate API Key)
```sql
SELECT * FROM validate_api_key('={{ $json.body.api_key }}');
```

**Node**: Check if Valid (IF node)
```
Condition: {{ $json.is_valid }} === true
If FALSE: Return error "Invalid API key"
If TRUE: Continue to Get Session
```

## Test Data

**Test API Key**: `pk_live_test_dubai_hotel_demo_key_001`
**Test Client**: `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11`

## Creating New Client

```sql
-- 1. Generate API key
SELECT generate_api_key('pk_live') AS new_key;

-- 2. Insert client_settings
INSERT INTO client_settings (
  client_id,
  api_key,
  domain,
  brand_name,
  enabled_services
) VALUES (
  'client_uuid_here',
  'pk_live_generated_key',
  'clientdomain.com',
  'Client Name',
  ARRAY['hotel', 'restaurant']
);

-- 3. Insert api_keys record
INSERT INTO api_keys (
  api_key,
  client_id,
  key_type,
  key_name
) VALUES (
  'pk_live_generated_key',
  'client_uuid_here',
  'live',
  'Production Key'
);
```

## Security Notes

- API keys are PUBLIC (safe to expose in widget embed code)
- Rate limiting: 1000 requests/hour default
- Revoke keys by setting `is_active = false` or setting `revoked_at`
- Track usage via `usage_count` and `last_used_at`

## Widget Embed Code

```html
<script>
  (function(w,d,s,o,f,js,fjs){
    w['AIWidget']=o;w[o]=w[o]||function(){(w[o].q=w[o].q||[]).push(arguments)};
    js=d.createElement(s),fjs=d.getElementsByTagName(s)[0];
    js.id=o;js.src=f;js.async=1;fjs.parentNode.insertBefore(js,fjs);
  }(window,document,'script','aiWidget','https://cdn.yourapp.com/widget.js'));
  
  aiWidget('init', {
    apiKey: 'pk_live_test_dubai_hotel_demo_key_001'
  });
</script>
```
