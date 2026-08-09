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

## Blacknode account login

The website remains static, has no account backend, and does not persist
account credentials. Its **Log in** button opens an on-page account dialog and
sends requests directly to the hosted Editor's existing account endpoints at
`https://app.blacknoderobotics.com`.
The Editor keeps the Cloud bearer token in its server-side session behind an
HttpOnly, Secure, SameSite cookie. The website never receives that token and
does not write account data to browser storage.

For the copied site to work on the production VPS:

- Serve the website over HTTPS from `https://blacknoderobotics.com` or
  `https://www.blacknoderobotics.com`.
- Configure the hosted Editor with
  `BLACKNODE_HOSTED_ACCOUNT_ORIGINS=https://blacknoderobotics.com,https://www.blacknoderobotics.com`.
- If the website's Content Security Policy defines `connect-src`, include
  `https://app.blacknoderobotics.com`.

Only account status, display-name updates, login, registration, logout, and the
consent-based newsletter endpoint accept requests from those exact website
origins. Editor graphs and all other APIs remain isolated. Signed-in users receive an avatar/name menu and can
open `account.html` to update their display name, review verification, and see
their available GPU-second credits. Payment methods remain unavailable until
Cloud credit purchasing launches.
The production subdomains are same-site, so opening Blacknode after login uses
the same secure Editor session. A preview served from `localhost` can display
the dialog, but browser cookie policy may prevent it from retaining the
production session because localhost is a different site.

The newsletter form stores each normalized email once in Blacknode Cloud. Google
Analytics records `newsletter_signup`, `sign_up`, and `login` website events;
Cloud aggregate statistics remain the authoritative interest counts. Owner email
alerts are enabled on the Cloud service by setting
`BLACKNODE_CLOUD_ADMIN_NOTIFICATION_EMAIL` while SMTP delivery is configured.
