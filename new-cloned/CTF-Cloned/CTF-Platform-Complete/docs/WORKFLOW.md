# Development Workflow Documentation

## 🔄 Complete Development Guide

This document outlines the development workflow, deployment process, testing procedures, and contribution guidelines for the CTF Challenge Platform.

---

## 🚀 Quick Start

### Prerequisites

**Required:**
- Modern web browser (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)

**Optional (for development server):**
- Node.js 14.x or higher
- npm or yarn (comes with Node.js)

**Not Required:**
- No build tools
- No package dependencies
- No transpilation
- No frameworks

---

## 📦 Installation

### Option 1: Clone and Run

```bash
# Navigate to project
cd CTF-Platform-Complete

# Start development server
node server.js

# Open in browser
http://localhost:8080/src/index.html
```

### Option 2: Direct File Access

```bash
# Simply open the HTML file
open src/index.html  # macOS
xdg-open src/index.html  # Linux
start src/index.html  # Windows
```

**Note:** Some features (API calls) may not work due to CORS restrictions when using `file://` protocol.

---

## 🛠️ Development Setup

### Project Structure

```
CTF-Platform-Complete/
├── src/
│   ├── index.html      # Edit HTML structure
│   ├── styles.css      # Edit styles/theme
│   └── platform.js     # Edit functionality
├── docs/
│   └── *.md           # Documentation files
└── server.js          # Development server
```

### Development Server

The included `server.js` provides:
- Static file serving (port 8080)
- Mock API endpoints (port 3001)
- CORS headers for development
- Hot reload (manual refresh)

**Start Server:**
```bash
node server.js
```

**Output:**
```
╔════════════════════════════════════════════════════════════╗
║        CTF Platform - Development Servers Running         ║
╚════════════════════════════════════════════════════════════╝

  🌐 Static Server:  http://localhost:8080
  🔌 API Server:     http://localhost:3001
  
  📂 Serving from:   /path/to/CTF-Platform-Complete
  🚀 Open platform:  http://localhost:8080/src/index.html
```

---

## 🔧 Making Changes

### Editing HTML (src/index.html)

**When to edit:**
- Adding new UI sections
- Modifying layout structure
- Changing element IDs

**Best practices:**
- Keep markup semantic
- Use meaningful IDs and classes
- Maintain grid area structure
- Don't inline styles (use CSS)

**Example: Add new panel section**
```html
<div id="mod_new_feature">
    <h3 class="mod_column_title">NEW FEATURE</h3>
    <div class="feature_content">
        <!-- Content here -->
    </div>
</div>
```

### Editing Styles (src/styles.css)

**When to edit:**
- Changing theme colors
- Modifying layout
- Adjusting spacing
- Adding animations

**Best practices:**
- Use CSS variables for colors
- Follow existing naming conventions
- Group related styles
- Comment major sections

**Example: Add new component style**
```css
/* New Feature Module */
#mod_new_feature {
    background: var(--color_light_black);
    border: 2px solid rgba(var(--color_r), var(--color_g), var(--color_b), 0.3);
    padding: 10px;
    margin-bottom: 20px;
}

.feature_content {
    font-family: var(--font_mono);
    font-size: 12px;
    color: rgb(var(--color_r), var(--color_g), var(--color_b));
}
```

### Editing JavaScript (src/platform.js)

**When to edit:**
- Adding new functionality
- Modifying component behavior
- Changing API endpoints
- Adding event handlers

**Best practices:**
- Follow ES6 class structure
- Use async/await for API calls
- Add error handling
- Comment complex logic
- Keep functions focused (single responsibility)

**Example: Add new component**
```javascript
class NewFeatureModule {
    constructor() {
        this.container = document.getElementById('mod_new_feature');
    }
    
    init() {
        this.loadData();
        setInterval(() => this.update(), 5000);
    }
    
    async loadData() {
        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}/feature`);
            const data = await response.json();
            this.render(data);
        } catch (error) {
            console.error('Failed to load feature:', error);
            this.renderFallback();
        }
    }
    
    update() {
        // Update logic
    }
    
    render(data) {
        this.container.innerHTML = `<p>${data.value}</p>`;
    }
    
    renderFallback() {
        this.container.innerHTML = '<p>Feature unavailable</p>';
    }
}

// Add to CTFPlatform constructor
class CTFPlatform {
    constructor() {
        // ... existing components
        this.newFeature = new NewFeatureModule();
    }
    
    async init() {
        // ... existing initialization
        this.newFeature.init();
    }
}
```

---

## 🧪 Testing

### Manual Testing Checklist

**Boot Sequence:**
- [ ] Boot messages display correctly
- [ ] Messages appear sequentially
- [ ] Transition to main UI is smooth
- [ ] No console errors during boot

**System Monitoring:**
- [ ] Clock updates every second
- [ ] System info detects browser correctly
- [ ] CPU graph animates smoothly
- [ ] RAM bar updates correctly

**Filesystem:**
- [ ] FILES tab loads files
- [ ] Noodles.txt opens AI chat
- [ ] EMPLOYEE PORTAL displays form
- [ ] AI CHAT sends/receives messages
- [ ] Tab switching works

**Tools:**
- [ ] Tools list loads
- [ ] Tool click opens modal
- [ ] Arguments can be entered
- [ ] File picker works
- [ ] Execute button functions
- [ ] Modal closes properly

**Keyboard:**
- [ ] All keys render correctly
- [ ] Keypresses highlight keys
- [ ] Key release removes highlight
- [ ] Special keys (Ctrl, Alt, etc.) work

**Responsive:**
- [ ] Desktop layout (1200px+)
- [ ] Tablet layout (900px-1200px)
- [ ] Mobile layout (<900px)

### Browser Testing

Test in all supported browsers:
- [ ] Chrome 90+
- [ ] Firefox 88+
- [ ] Safari 14+
- [ ] Edge 90+

### Performance Testing

**Metrics to check:**
- Initial load: <1 second
- Boot sequence: 3 seconds
- CPU graph: 60 FPS
- Memory usage: <50 MB
- No memory leaks

**Tools:**
- Chrome DevTools Performance tab
- Firefox Performance Monitor
- Safari Web Inspector

---

## 🐛 Debugging

### Common Issues

#### 1. "API calls failing"

**Symptoms:** Files/tools not loading, console errors

**Solutions:**
```javascript
// Check API URL in platform.js
const CONFIG = {
    API_BASE_URL: 'http://localhost:3001/api', // Correct?
};

// Verify server is running
node server.js

// Check CORS headers in server.js
res.setHeader('Access-Control-Allow-Origin', '*');

// Test API directly
curl http://localhost:3001/api/files
```

#### 2. "Boot sequence stuck"

**Symptoms:** Boot screen doesn't transition

**Solutions:**
```javascript
// Check for JavaScript errors in console
// Verify boot messages exist
console.log(CONFIG.BOOT_MESSAGES);

// Test manually
const boot = new BootSequence();
await boot.start();
```

#### 3. "Theme not applying"

**Symptoms:** Wrong colors displaying

**Solutions:**
```css
/* Verify CSS variables in styles.css */
:root {
    --color_r: 0;     /* Check values */
    --color_g: 255;
    --color_b: 255;
}

/* Clear browser cache */
Ctrl+Shift+R (Chrome/Firefox)
Cmd+Shift+R (Safari)

/* Check browser DevTools Computed styles */
```

#### 4. "Keyboard not responding"

**Symptoms:** Keys don't highlight on press

**Solutions:**
```javascript
// Check event listeners
document.addEventListener('keydown', (e) => {
    console.log('Key pressed:', e.key);
});

// Verify keyboard rendered
console.log(document.querySelectorAll('.key').length);

// Check for JavaScript errors
```

### Debug Mode

Add debug logging:

```javascript
// In platform.js, add to CONFIG
const CONFIG = {
    // ...
    DEBUG: true
};

// Use throughout code
if (CONFIG.DEBUG) {
    console.log('[Clock] Time updated:', time);
    console.log('[Files] Loaded:', files);
    console.log('[Tools] Executing:', toolName);
}
```

---

## 📦 Building for Production

### Step 1: Optimize Files

**Minify CSS:**
```bash
# Using cssnano or similar
npx cssnano src/styles.css src/styles.min.css
```

**Minify JavaScript:**
```bash
# Using terser or similar
npx terser src/platform.js -o src/platform.min.js
```

**Update HTML:**
```html
<link rel="stylesheet" href="styles.min.css">
<script src="platform.min.js"></script>
```

### Step 2: Configure API Endpoint

```javascript
// In platform.js or platform.min.js
const CONFIG = {
    API_BASE_URL: 'https://your-production-api.com/api',
    // ...
};
```

### Step 3: Test Production Build

1. Serve with production server
2. Test all functionality
3. Check console for errors
4. Verify API connections

---

## 🚀 Deployment

### Option 1: Static Hosting (GitHub Pages, Netlify, Vercel)

**GitHub Pages:**
```bash
# Push to repository
git add .
git commit -m "Production build"
git push origin main

# Enable GitHub Pages in repository settings
# Set source to /src folder
```

**Netlify:**
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --dir=src --prod
```

**Vercel:**
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### Option 2: Traditional Web Server

**Apache:**
```apache
# .htaccess
RewriteEngine On
RewriteBase /

# Serve index.html for all routes
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^.*$ src/index.html [L]

# Enable CORS if needed
Header set Access-Control-Allow-Origin "*"
```

**Nginx:**
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    root /path/to/CTF-Platform-Complete;
    index src/index.html;
    
    location / {
        try_files $uri $uri/ /src/index.html;
    }
    
    # Enable CORS if needed
    add_header Access-Control-Allow-Origin *;
}
```

### Option 3: CDN Deployment

Upload `src/` folder to:
- AWS S3 + CloudFront
- Google Cloud Storage
- Azure Blob Storage

**AWS S3 Example:**
```bash
# Install AWS CLI
aws configure

# Sync files
aws s3 sync src/ s3://your-bucket-name/

# Make public
aws s3 website s3://your-bucket-name/ --index-document index.html
```

---

## 🔄 Version Control

### Git Workflow

**Branching Strategy:**
```bash
main          # Production-ready code
├── develop   # Development branch
└── feature/* # Feature branches
```

**Making Changes:**
```bash
# Create feature branch
git checkout -b feature/new-tool

# Make changes
# ... edit files ...

# Commit
git add .
git commit -m "Add new tool: XYZ"

# Push
git push origin feature/new-tool

# Create pull request
# Merge to develop after review
# Merge develop to main for release
```

### Commit Message Format

```
type(scope): subject

body (optional)

footer (optional)
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting
- `refactor`: Code restructuring
- `test`: Testing
- `chore`: Maintenance

**Examples:**
```
feat(tools): add SQL injection scanner
fix(keyboard): handle special key combinations
docs(api): update endpoint specifications
style(css): improve button hover effects
refactor(filesystem): optimize file rendering
```

---

## 📊 Performance Optimization

### Best Practices

**1. Minimize DOM Operations**
```javascript
// Bad: Multiple DOM updates
for (let i = 0; i < 100; i++) {
    container.innerHTML += `<div>${i}</div>`;
}

// Good: Single DOM update
let html = '';
for (let i = 0; i < 100; i++) {
    html += `<div>${i}</div>`;
}
container.innerHTML = html;
```

**2. Debounce Frequent Events**
```javascript
let timeout;
window.addEventListener('resize', () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
        // Handle resize
    }, 250);
});
```

**3. Use RequestAnimationFrame for Animations**
```javascript
function animate() {
    // Update animation
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
```

**4. Lazy Load Resources**
```javascript
// Load only when needed
async loadHeavyFeature() {
    if (!this.heavyData) {
        this.heavyData = await fetch('/api/heavy');
    }
    return this.heavyData;
}
```

---

## 🤝 Contributing

### Contribution Guidelines

1. **Fork the repository**
2. **Create feature branch**
3. **Make changes following style guide**
4. **Test thoroughly**
5. **Submit pull request**

### Code Style

**JavaScript:**
- Use ES6+ features
- 4-space indentation
- Semicolons required
- camelCase for variables/functions
- PascalCase for classes
- UPPER_CASE for constants

**CSS:**
- 4-space indentation
- kebab-case for class names
- Alphabetical property order
- Comments for major sections

**HTML:**
- 4-space indentation
- Semantic tags
- Meaningful IDs/classes
- Accessibility attributes

### Pull Request Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] All manual tests pass
- [ ] Tested in Chrome
- [ ] Tested in Firefox
- [ ] Tested in Safari
- [ ] Responsive on mobile

## Screenshots
If applicable, add screenshots

## Additional Notes
Any additional information
```

---

## 📝 Changelog Management

### Format

```markdown
# Changelog

## [1.1.0] - 2025-11-14
### Added
- New SQL injection tool
- Dark mode toggle

### Changed
- Improved keyboard responsiveness

### Fixed
- API timeout handling
- Modal close button

## [1.0.0] - 2025-11-13
### Added
- Initial release
- All core features
```

---

**Workflow Documentation Version:** 1.0.0  
**Last Updated:** November 13, 2025
