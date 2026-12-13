# Interegrated student life cycle management system deployment

One Render Node web service hosts Angular and Express. MongoDB runs separately.
Use the repository root as the service root. The build and start commands are in render.yaml.

## Before publishing

1. Replace any MongoDB credentials previously stored in Git and revoke the old ones. Use a dedicated database user limited to the application database. Rotate any other exposed secrets. Removing files from the index leaves previous commits intact.
2. Verify that git ls-files backend/.env backend/.env.local.backup backend/node_modules returns nothing. Commit the source, lockfiles, proxy.conf.json and render.yaml along with the staged removals. Keep the repository private if it contains sensitive history.
3. In Render, choose New > Blueprint and connect the repository. Select the branch with render.yaml. Supply MONGO_URI using the Atlas connection string including the database name. URL-encode special characters in credentials. The Blueprint generates a fresh JWT_SECRET. Existing sessions will need to sign in again.
4. Allow the service outbound IP ranges in the Atlas network access list. If the initial deployment failed before this was configured, redeploy after adding the ranges. Check the deployment logs and open /healthz. Expect HTTP 200 with ready true.
5. Open /login and verify both roles. Refresh /dashboard as an admin and /student-portal as a student. The free web service can sleep when idle.

For a new empty database only, run node seedAdminAccount.js once from backend on a trusted local machine with MONGO_URI and a unique TEST_ADMIN_PASSWORD set in the environment (12 characters minimum, 72 bytes maximum). The script creates admin@example.com. Clear the temporary password variable after use. Do not run demo seeds on production data.

## Local development

Use Node 24.15 or later in the 24.x series and npm. In backend copy .env.example to .env only if missing. Set MONGO_URI and a random JWT_SECRET of at least 32 characters. Run npm ci and npm start. Keep port 3000 for the Angular development proxy.

In frontend/frontend-app run npm ci --include=dev and npm start. Open http://localhost:4200. Requests under /api go to Express.

## Verification

From frontend/frontend-app run npm run build and npm test -- --watch=false.
Then from backend run node --test server.test.js. This smoke test requires the compiled frontend and does not connect to MongoDB.

Render reference https://render.com/docs/blueprint-spec
