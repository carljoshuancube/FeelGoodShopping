# FeelGoodShopping
A shopping network

Smiley bag supermarket: three ways to shop, one trolley, CHIKAFU recipe lists, personal shoppers and a shopping card.

Plain HTML, CSS and JavaScript. No build step: open `index.html` from any web server.

## The live shop

The site is plain HTML, CSS and JavaScript with no build step. On its own https address it uses a Neon Postgres database for stock, accounts, jobs and shopping cards. `api/auth.js` and `vercel.json` pass `/api/auth` and `/api/data` to Neon, so sign-in cookies belong to this site. Opened on localhost or in a preview, it runs as a demo.

- `db/schema.sql` tables, access rules and the functions that move money
- `db/seed.sql` the 29 products and opening stock
- Set who may claim Backstage by adding their email to `app.owner` in the database, not in this repo

Every push to `main` updates the live site.
