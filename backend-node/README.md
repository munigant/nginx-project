# backend-node

Express and MongoDB authentication API. The server loads configuration from
`backend-node/.env`, connects to MongoDB, and listens on port `3000` by default.

## Requirements

- Node.js and npm
- MongoDB Community Edition running locally, or another MongoDB URI
- OpenSSL to create the development JWT key pair


## Run the server

From `backend-node/`:

```bash
npm start
```

The server connects to MongoDB before listening. The default API base URL is
`http://localhost:3000`.

Open the interactive Swagger UI at
[`http://localhost:3000/api-docs`](http://localhost:3000/api-docs), or view the
raw OpenAPI document at
[`http://localhost:3000/openapi.json`](http://localhost:3000/openapi.json).

## HTTP endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create a user |
| `POST` | `/api/auth/login` | Log in USER or MANAGER accounts and set HTTP-only auth cookies |
| `POST` | `/api/auth/admin/login` | Log in ADMIN accounts and set HTTP-only auth cookies |
| `POST` | `/api/auth/refresh` | Rotate the refresh token and renew the access token |
| `POST` | `/api/auth/logout` | Revoke the refresh session and clear auth cookies |
| `GET` | `/api/users/profile` | Get the authenticated user's profile |
| `GET` | `/api/users/admin/dashboard` | Admin-only example route |
| `GET` | `/api/users/admin/users` | List all registered users; ADMIN only |
| `PATCH` | `/api/users/admin/users/:id/role` | Change a user role; ADMIN only |
| `GET` | `/api/users/admin/manager` | Admin- or manager-only example route |
| `GET` | `/api/users/api/health` | Health check |

The health check is currently declared as `/api/health` inside the user router,
which is mounted at `/api/users`; therefore its full path is
`/api/users/api/health`.

### Register

Passwords must be at least 8 characters and no more than 72 UTF-8 bytes.
Registration hashes the password and returns `201`; it does not log the user in.

```bash
curl -i -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com","password":"correct-horse-battery-staple"}'
```

### Log in and access a protected route

The login response sets `accessToken` and `refreshToken` cookies. Keep them in a
cookie jar for subsequent requests. Standard login accepts USER and MANAGER
accounts; administrator accounts use `/api/auth/admin/login`.

```bash
curl -i -c /tmp/backend-node-cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com","password":"correct-horse-battery-staple"}' \
  http://localhost:3000/api/auth/login

curl -i -c /tmp/backend-node-admin-cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"correct-horse-battery-staple"}' \
  http://localhost:3000/api/auth/admin/login

curl -i -b /tmp/backend-node-cookies.txt \
  http://localhost:3000/api/users/profile
```

### Refresh and log out

```bash
curl -i -b /tmp/backend-node-cookies.txt \
  -c /tmp/backend-node-cookies.txt \
  -X POST http://localhost:3000/api/auth/refresh

curl -i -b /tmp/backend-node-cookies.txt \
  -c /tmp/backend-node-cookies.txt \
  -X POST http://localhost:3000/api/auth/logout
```

Cookies are `HttpOnly`, use `SameSite=Lax`, and are marked `Secure` when
`NODE_ENV=production`; production use therefore requires HTTPS.

### Other routes

```bash
curl -i http://localhost:3000/api/users/api/health
```

The admin routes require an active login cookie and an account with the
appropriate role. Registration creates accounts with the default `USER` role,
so a newly registered account receives `403` from those routes.

## Install MongoDB on Ubuntu

These steps install MongoDB 8.0 Community Edition on Ubuntu 24.04 LTS. For other
supported Ubuntu releases, use the matching instructions in the
[official MongoDB installation guide](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-ubuntu/).

```bash
sudo apt-get update
sudo apt-get install -y gnupg curl
```
```bash
curl -fsSL https://pgp.mongodb.com/server-8.0.asc | \
  sudo gpg -o /usr/share/keyrings/mongodb-server-8.0.gpg --dearmor
```
```bash
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu noble/mongodb-org/8.0 multiverse" | \
  sudo tee /etc/apt/sources.list.d/mongodb-org-8.0.list
```
```bash
sudo apt-get update
sudo apt-get install -y mongodb-org
```
```bash
sudo systemctl enable --now mongod
sudo systemctl status mongod --no-pager
```

The official `mongodb-org` package is used above; Ubuntu's `mongodb` package is
different and can conflict with it. Confirm the local server responds:

```bash
mongosh --eval 'db.runCommand({ ping: 1 })'
```



## Inspect the MongoDB data

The connection string above uses the `myapp` database. MongoDB creates it when
the first document is written. After registering and logging in, connect with:

```bash
mongosh "mongodb://127.0.0.1:27017/myapp"
```

In the `mongosh` prompt, select the database and list its collections:

```javascript
use myapp
show collections
```

Mongoose stores the `User` model in `users` and the `RefreshSession` model in
`refreshsessions`. Inspect user documents without displaying password hashes:

```javascript
db.users.find({}, { passwordHash: 0 }).pretty()
db.users.findOne(
  { email: "alice@example.com" },
  { passwordHash: 0 }
)
```

Inspect refresh-session documents without displaying token hashes:

```javascript
db.refreshsessions.find({}, { tokenHash: 0 }).pretty()
```

User documents contain `email`, `passwordHash`, `role`, `disabled`, and
timestamps. Refresh-session documents contain `userId`, `tokenHash`,
`expiresAt`, `revokedAt`, and timestamps. Passwords and refresh tokens are not
stored as plaintext; avoid publishing database output that includes their
hashes.
### Quick MongoDB command reference

| Command | Purpose |
| --- | --- |
| `show dbs` | List databases |
| `use authentication_db` | Select database |
| `show collections` | List collections |
| `db.users.find()` | View user documents |
| `db.users.countDocuments()` | Count users |
| `db.getName()` | Current database name |