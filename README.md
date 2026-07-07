# Bloom Basket E-commerce Store

This is a complete beginner-friendly e-commerce project using:

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js and Express.js
- Database: SQLite
- Features: product listings, product details, shopping cart, user registration/login, checkout, order history
- Deployment target: Render Web Service

## Project Structure

```text
ecommerce-store/
  package.json
  server.js
  render.yaml
  .env.example
  .gitignore
  public/
    index.html
    css/
      styles.css
    js/
      app.js
  test/
    app.test.js
```

## How To Run Locally

1. Install Node.js 20 or newer from `https://nodejs.org/`.

2. Open a terminal in this project folder.

3. Install dependencies:

```bash
npm install
```

4. Create your environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

5. Start the website:

```bash
npm start
```

6. Open the browser:

```text
http://localhost:3000
```

## Test Commands

Run:

```bash
npm test
```

The tests check that the backend is alive and products are loaded from the database.

## Important Files

### `server.js`

This file contains the Express backend. It:

- Starts the server
- Creates SQLite database tables
- Adds sample products automatically
- Handles registration and login
- Handles product APIs
- Handles checkout and orders
- Serves the frontend from the `public` folder

### `public/index.html`

This is the main frontend page.

### `public/css/styles.css`

This makes the website attractive, responsive, and user friendly.

### `public/js/app.js`

This connects the frontend to the backend APIs. It controls:

- Product listing
- Search and category filter
- Product details modal
- Cart
- Login/register forms
- Checkout
- Order display

## GitHub Upload Steps

1. Create a new GitHub repository, for example:

```text
bloom-basket-store
```

2. In your terminal, open this project folder.

3. Initialize Git:

```bash
git init
```

4. Add files:

```bash
git add .
```

5. Commit:

```bash
git commit -m "Initial e-commerce store"
```

6. Connect your GitHub repository:

```bash
git remote add origin https://github.com/YOUR_USERNAME/bloom-basket-store.git
```

7. Push:

```bash
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

## Render Deployment Steps

These steps follow Render's Web Service flow for Node/Express apps. Render's docs say to create a Web Service from your Git repo, set the language to Node, use a build command like `npm install`, and a start command like `npm start` or `node app.js`.

1. Go to Render:

```text
https://dashboard.render.com
```

2. Sign up or log in.

3. Click **New**.

4. Click **Web Service**.

5. Connect your GitHub account.

6. Select the repository you pushed.

7. Fill the service form:

```text
Name: bloom-basket-store
Language: Node
Branch: main
Build Command: npm install
Start Command: npm start
```

8. Add environment variables:

```text
NODE_ENV=production
SESSION_SECRET=any-long-random-secret-text
DB_PATH=/var/data/store.sqlite
```

Use a long random value for `SESSION_SECRET`, for example:

```text
change-this-into-a-long-private-random-secret-12345
```

9. Add a persistent disk in Render advanced settings:

```text
Name: store-data
Mount Path: /var/data
Size: 1 GB
```

This keeps your SQLite database and user orders even after redeploys.

10. Click **Create Web Service**.

11. Wait for Render to build and deploy.

12. After deployment, Render gives you a URL like:

```text
https://bloom-basket-store.onrender.com
```

Open that URL and test:

- Product listing loads
- Product details opens
- Registration works
- Login works
- Add to cart works
- Checkout creates an order
- Orders show after checkout

## Alternative Render Blueprint Deployment

This project also includes `render.yaml`. If you use Render Blueprint, Render can read this file and automatically configure:

- Node web service
- Build command
- Start command
- Environment variables
- Persistent disk

Manual deployment is easier for beginners, but the blueprint file is included for convenience.

## Common Render Errors And Fixes

### Error: `Cannot find module`

Fix:

```text
Build Command must be: npm install
```

### Error: Website deploys but page does not open

Fix:

The backend already binds to `0.0.0.0` and uses `process.env.PORT`, which Render requires for web services.

### Error: Login does not stay after refresh

Fix:

Make sure `SESSION_SECRET` is set in Render environment variables.

### Error: Orders disappear after redeploy

Fix:

Make sure the Render persistent disk is added and `DB_PATH` is:

```text
/var/data/store.sqlite
```

### Error: Native dependency install problem

Fix:

Use Node 20 or newer. The project already has this in `package.json`:

```json
"engines": {
  "node": ">=20"
}
```

## Notes

- This is a strong learning project and starter store.
- It does not include online payment integration.
- For a real production store, add Stripe/Razorpay, admin product management, email receipts, rate limiting, and stronger session storage.

## Official Render References

- Render Node/Express guide: `https://render.com/docs/deploy-node-express-app`
- Render Web Services guide: `https://render.com/docs/web-services`
- Render Persistent Disks guide: `https://render.com/docs/disks`
