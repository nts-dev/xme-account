# XME account page

Where companies on the XME map sign in and change their own details: opening hours, phone,
email, website and description. Name and address stay with NTS. Built with React and Vite.

This is separate from the User Management Program (`E:\xme-user-management`), which is for NTS
staff. Both use the same API, in the XME backend (`three-project-ws`, port 4000) at
`/api/xme-user-management`, so they share one set of logins. See `docs/user-management.md` in that repo.

## Pages

- **Sign in** with the username and password from NTS.
- **Choose a password** after signing in with a temporary one.
- **Invite link** (`#/setup/<token>`): the link in an invite email. The company chooses its
  password and is signed in. Links work once and expire after 7 days.
- **Company page:** opening hours (weekly editor) and contact details, plus changing the password.

Staff accounts that sign in here are told to use the User Management Program instead.

## Run locally

1. Start the backend in `three-project-ws` (`node server.js`, port 4000) with its `UM_` settings.
   For invite links to open this page, set `UM_PUBLIC_URL=http://localhost:3003/xme-account/` there.
2. Here: `npm install` (once), then `npm run dev`.
3. Open http://localhost:3003/xme-account/

The dev server forwards `/three-api/xme-user-management` to `/api/xme-user-management` on
`http://127.0.0.1:4000`. Set `UM_API_TARGET` in `.env.local` to use another backend.

## Settings

- `.env`: the API path (`VITE_API_BASE`), the same online and locally. It is built into `dist/`.
- `.env.local`: this PC only; which backend the dev server forwards the API to (`UM_API_TARGET`).
  Do not put `VITE_` settings here: Vite also reads this file in `npm run build`, so they would end up online.

## Build for xme.com.my

`npm ci` and `npm run build` put static files in `dist/`. Apache serves them at
`https://xme.com.my/xme-account/`: `httpd-vhosts.conf` in this folder has the lines (an `Alias` to
`C:/Projects/xme-account/dist/`).
Online, the API is the backend behind react.nts.nl: xme.com.my's Apache forwards
`/three-api/xme-user-management/` to `https://react.nts.nl/three-api/xme-user-management/` (also in
`httpd-vhosts.conf`). The browser only talks to xme.com.my, so the sign-in cookie works, Safari included.
That backend's `UM_PUBLIC_URL` defaults to this address, so invite links open here.
