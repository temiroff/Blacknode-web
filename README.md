# Blacknode website

Static landing page for Blacknode Robotics.

## Preview

From this directory:

```powershell
python -m http.server 8080
```

Open `http://localhost:8080`.

The page has no build dependencies. Deploy the folder directly to GitHub Pages,
Netlify, Cloudflare Pages, or any static web host.

## Build

The production worker is generated from the same static files:

```powershell
npm run build
```
