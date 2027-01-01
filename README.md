# Project Management SaaS

A project-management portfolio app built with Next.js, TypeScript, PostgreSQL, Prisma and Auth.js. Prisma uses its PostgreSQL adapter, which depends on `pg` internally.

## Features

- Sign in with GitHub.
- Create private workspaces and projects.
- Create tasks in a modal with descriptions, priorities and assignees.
- Move tasks across a Kanban board by dragging or using the accessible status menu. Drag-and-drop transfers a task ID using a dedicated data type.
- Server-side workspace membership checks for project and task changes.

Workspaces currently only contain their creator. Inviting teammates, editing and deleting items, and billing are not implemented.

## Run locally

Requirements: Node.js 22, PostgreSQL, and a GitHub account.

1. Start PostgreSQL and create a database and a dedicated login role for the app. For example, connect to PostgreSQL as an administrator using `psql`, then run:

   ```sql
   CREATE ROLE project_user WITH LOGIN;
   ```

   Set the role's password interactively using `\password project_user`, then create its database:

   ```sql
   CREATE DATABASE project_saas OWNER project_user;
   ```

2. Copy `.env.example` to `.env` if `.env` does not already exist. Set `DATABASE_URL` to your local database, using the role name, password, port and database name you created. URL-encode special characters in the username or password. If you already configured a different local database, keep its existing connection settings.
3. Generate an `AUTH_SECRET` with `node -p "require('crypto').randomBytes(32).toString('hex')"`, then put the result in `.env`.
4. Register a [GitHub OAuth app](https://github.com/settings/developers). Use `http://localhost:3000` for its homepage and `http://localhost:3000/api/auth/callback/github` for its redirect URI. Put its client ID and client secret into `.env`.
5. In PowerShell, from this folder, install dependencies, apply the database migrations, and start the app. Installation generates the Prisma client from `prisma/schema.prisma`:

   ```powershell
   npm.cmd ci
   npm.cmd run db:migrate
   npm.cmd run dev
   ```

6. Open `http://localhost:3000` and sign in.

Never commit `.env` or your OAuth credentials. On networks that require an approved TLS inspection certificate, set `NODE_EXTRA_CA_CERTS` to the trusted PEM file in the same PowerShell window before running the commands above:

```powershell
$env:NODE_EXTRA_CA_CERTS = (Resolve-Path .\local-trusted-roots.pem).Path
```

Only use certificates you trust; this does not disable TLS verification. The PEM file is excluded from Git.

Prisma models are defined in `prisma/schema.prisma`. Migrations remain SQL files in `migrations`: `node-pg-migrate` records applied migrations in the `pgmigrations` table, so rerunning the command only applies new migrations. When changing the data model, update both the Prisma schema and the SQL migrations. The initial migration is intended for a new, empty database and does not provide an automatic rollback.

**Existing databases:** Do not run the initial migration against an existing schema without the matching `pgmigrations` history. Prisma's migration history is not automatically transferred. Back up the database, verify its schema, and plan a separate baselining or data migration before switching.

### Checks

Unit tests use Jest.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

The PostgreSQL integration test is opt-in. Use a separate test database and a role allowed to create schemas. The test creates a uniquely named schema and drops that schema after the test:

```powershell
$testDbUrl = Read-Host "Test database URL" -AsSecureString
$env:TEST_DATABASE_URL = [System.Net.NetworkCredential]::new("", $testDbUrl).Password
try {
  npm.cmd run test:integration
} finally {
  Remove-Item Env:\TEST_DATABASE_URL -ErrorAction SilentlyContinue
  Remove-Variable testDbUrl -ErrorAction SilentlyContinue
}
```

Without `TEST_DATABASE_URL`, the integration test is skipped.

## Deploy to Vercel and Neon

Vercel Hobby and Neon Free have usage limits. Vercel Hobby is intended for personal, non-commercial projects; check the providers' current terms and pricing before launching commercially.

1. Push the project to a GitHub repository, without `.env`.
2. Create a Neon PostgreSQL database. Save its pooled connection string for the app and its direct connection string for migrations; require SSL as directed by Neon.
3. Register a **separate production GitHub OAuth app** to keep production credentials separate. Set its homepage to your Vercel production URL and its redirect URI to `https://YOUR-DOMAIN/api/auth/callback/github`.
4. Import the repository in Vercel. Set these **production** environment variables in the Vercel dashboard:
   - `DATABASE_URL`: Neon pooled connection string.
   - `AUTH_SECRET`: a new random secret.
   - `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET`: production OAuth credentials.
   - `AUTH_URL`: your exact production URL, without a trailing slash.
5. Before using the deployed app, apply migrations to the production database. In a separate PowerShell window from the project directory, enter the Neon **direct** connection string when prompted:

   ```powershell
   $databaseUrl = Read-Host "Neon direct database URL" -AsSecureString
   $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $databaseUrl).Password
   try {
     npm.cmd run db:migrate
     if ($LASTEXITCODE -ne 0) { throw "Production migration failed." }
   } finally {
     Remove-Item Env:\DATABASE_URL -ErrorAction SilentlyContinue
     Remove-Variable databaseUrl -ErrorAction SilentlyContinue
   }
   ```

   Use a database credential with the required migration permissions. The connection string is kept out of the command history; protect the PowerShell session and do not share its environment.
6. Deploy and test sign-in, workspace creation and task changes. Use a separate database and OAuth configuration for preview deployments; do not point previews at production data.

`npm run build` generates the Next.js production build. Production migrations are an explicit step and do not run automatically during the Vercel build. GitHub Actions runs lint, tests and a build on pushes and pull requests.
