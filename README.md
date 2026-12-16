# Online Marketplace (Agora)

A COMP303 marketplace where independent sellers run "stalls", customers browse, buy and
track orders, and admins moderate. It is built as Spring Boot microservices with a React
storefront and server-rendered (Thymeleaf) pages.

**Live demo:** <http://3.138.149.81> (AWS, us-east-2; see [Running on AWS](#running-on-aws)).

## How it fits together

| Part | Folder | Port | What it does |
|---|---|---:|---|
| React client | `marketplace-client` | 5173 (local), 80 (AWS) | The storefront |
| Gateway (MS2) | `marketplace-gateway` | 8080 | The API the React client calls; finds MS1 through Eureka |
| Marketplace service (MS1) | `marketplace-service` | 8081 | Business logic, MongoDB, security, sign-in and Thymeleaf pages |
| Discovery server | `discovery-server` | 8761 | Eureka service registry |
| MongoDB | (stock `mongo:8.0`) | 27018 on your machine | Database |

```
browser ──► React client ──► gateway :8080 ──► marketplace-service :8081 ──► MongoDB
   │                             └── Eureka :8761 ──┘
   └──► sign-in / register pages on :8081 (hand a token back to the React client)
```

Docker runs this as **two images** plus MongoDB:

- `marketplace-backend`: discovery server, marketplace-service and gateway in one container,
  built by [docker/backend.Dockerfile](docker/backend.Dockerfile) and started in order by
  [docker/start-backend.sh](docker/start-backend.sh)
- `marketplace-client`: the React app

### Signing in

Sign-in and registration are server-rendered by marketplace-service (`/login`, `/register`
on port 8081). The React client's "Sign in" sends you there with `?client=react`. After a
successful sign-in, the service redirects back to `<client>/auth/callback#token=…` and the
client stores the JWT. The Thymeleaf pages use a normal session cookie instead.

## Run it locally

You need Docker Desktop.

1. Create a `.env` file in the repository root (it is git-ignored) with a JWT signing key.
   The key must be base64 and at least 256 bits:

   ```bash
   echo "JWT_SECRET=$(openssl rand -base64 32)" > .env
   ```

   [.env.example](.env.example) lists the other optional settings.

2. Start everything:

   ```bash
   docker compose up -d --build --wait
   ```

3. Open:

   | | |
   |---|---|
   | Storefront | <http://localhost:5173> |
   | Thymeleaf pages | <http://localhost:8081/products> |
   | API health | <http://localhost:8080/api/health> |
   | Eureka dashboard | <http://localhost:8761> |

The database starts empty. Register a customer or seller from the storefront. There is no
admin sign-up; promote an existing account from the database:

```bash
docker compose exec mongodb mongosh online_marketplace \
  --eval 'db.users.updateOne({email: "you@example.com"}, {$set: {role: "ADMIN"}})'
```

Stop with `docker compose down`. Your data stays in the `mongo-data` volume; add `-v` only
if you want to wipe it.

## Development

- **React:** the source is mounted into the client container, so edits hot-reload. Lint
  with `npm run lint` in `marketplace-client`.
- **Java:** rebuild the backend image after changes:
  `docker compose up -d --build --wait marketplace-backend`. Only the app you changed is
  recompiled.
- **Logs:** `docker compose logs -f marketplace-backend`. Each line is prefixed with the app
  it came from, such as `[marketplace-service]`.
- **Backend tests:** they need the JWT key and a MongoDB. Use the compose MongoDB with a
  separate test database:

  ```bash
  cd marketplace-service
  export $(grep JWT_SECRET ../.env)
  MONGODB_URI=mongodb://localhost:27018/online_marketplace_test sh mvnw test
  ```

More detail: [docs/DEVELOPER_WORKFLOW.md](docs/DEVELOPER_WORKFLOW.md).

## Running on AWS

The demo runs on one EC2 server in **us-east-2 (Ohio)**. The AWS organization's policy only
allows EC2 in that region. The server runs the same two images with
[docker/aws/compose.yaml](docker/aws/compose.yaml). The difference from local is that the
client is a production build served by nginx
([marketplace-client/Dockerfile.prod](marketplace-client/Dockerfile.prod)).

| Resource | Name / ID |
|---|---|
| Server | `i-0b7d988eedb86c26e` (t4g.medium, Amazon Linux 2023, ARM) |
| Public address | `3.138.149.81` (Elastic IP, survives stop/start) |
| Open ports | 80 (storefront), 8080 (API), 8081 (sign-in pages); Eureka, MongoDB and SSH are closed |
| Firewall | security group `online-marketplace` |
| Releases | S3 bucket `online-marketplace-deploy-759485678036`, folder `releases/current/` |
| JWT key | Parameter Store `/online-marketplace/jwt-secret` (encrypted, never stored in the repo) |
| Server role | `online-marketplace-ec2` (Systems Manager access, read-only on the bucket and the key) |

Everything is tagged `Project=OnlineMarketplace`. There is no SSH key. To get a shell, open
the instance in the EC2 console and choose **Connect → Session Manager**, then run
`sudo -i; cd /opt/marketplace`.

### Deploying a new version

You need the AWS CLI signed in to the account. The server is ARM, so on an Intel machine add
`--platform linux/arm64` to both builds.

```bash
IP=3.138.149.81
BUCKET=s3://online-marketplace-deploy-759485678036/releases/current

# 1. Build the images. The client has the public addresses baked in.
docker build -f docker/backend.Dockerfile -t marketplace-backend:aws .
docker build -f marketplace-client/Dockerfile.prod \
  --build-arg VITE_API_BASE_URL=http://$IP:8080/api \
  --build-arg VITE_AUTH_BASE_URL=http://$IP:8081 \
  -t marketplace-client:aws marketplace-client

# 2. Upload the release.
docker save marketplace-backend:aws marketplace-client:aws | gzip -1 > /tmp/images.tar.gz
aws s3 cp /tmp/images.tar.gz $BUCKET/images.tar.gz --region us-east-2
aws s3 cp docker/aws/compose.yaml $BUCKET/compose.yaml --region us-east-2
aws s3 cp docker/aws/deploy-on-server.sh $BUCKET/deploy-on-server.sh --region us-east-2

# 3. Tell the server to load it and restart.
aws ssm send-command --region us-east-2 --instance-ids i-0b7d988eedb86c26e \
  --document-name AWS-RunShellScript --comment "Deploy Online Marketplace" \
  --parameters 'commands=["aws s3 cp --region us-east-2 s3://online-marketplace-deploy-759485678036/releases/current/deploy-on-server.sh - | bash"]'
```

[docker/aws/deploy-on-server.sh](docker/aws/deploy-on-server.sh) runs on the server. It
loads the images, writes the server's `.env` (public address and JWT key) and runs
`docker compose up`. The database is kept between deploys.

### Cost and shutting it down

It costs roughly **US $30 a month** while running: server, 20 GB disk and public IP.

- **Pause:** stop the instance in the EC2 console. You then pay only for the disk and the
  IP, about $5 a month. Starting it again brings the app back on the same address.
- **Remove everything:**
  1. Terminate the instance.
  2. Release the Elastic IP.
  3. Delete the security group.
  4. Empty and delete the S3 bucket.
  5. Delete the parameter.
  6. Delete the role and instance profile.

## Project documents

- [Developer workflow](docs/DEVELOPER_WORKFLOW.md)
- [Startup and services](docs/startup-and-services.md)
- [API error contract](docs/api-error-contract.md)
- API contracts: [products](docs/product-api-contract.md), [sellers](docs/seller-api-contract.md), [commerce](docs/commerce-api-contract.md)
- [Environment-variable template](.env.example)
