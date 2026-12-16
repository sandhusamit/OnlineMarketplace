#!/bin/bash
#
# Runs ON the EC2 server (as root, via Systems Manager Run Command or a Session
# Manager shell). Pulls the current release from S3 and (re)starts the stack.
# See "Running on AWS" in the README for how a release gets to S3.
#
# Never add `set -x` here: it would print the JWT secret into the command log.

set -euo pipefail

REGION=us-east-2
BUCKET=online-marketplace-deploy-759485678036
PUBLIC_URL=http://3.138.149.81
APP_DIR=/opt/marketplace

# The first-boot script installs Docker; wait for it on a brand-new server.
until [ -f "$APP_DIR/.bootstrapped" ]; do echo "waiting for first-boot setup"; sleep 5; done
cd "$APP_DIR"

echo "Fetching release from s3://$BUCKET/releases/current/"
aws s3 cp --region "$REGION" --no-progress "s3://$BUCKET/releases/current/compose.yaml" compose.yaml
aws s3 cp --region "$REGION" --no-progress "s3://$BUCKET/releases/current/images.tar.gz" - | gunzip | docker load

# Settings for compose, readable by root only.
umask 077
{
    echo "PUBLIC_URL=$PUBLIC_URL"
    printf 'JWT_SECRET=%s\n' "$(aws ssm get-parameter --region "$REGION" --name /online-marketplace/jwt-secret \
        --with-decryption --query Parameter.Value --output text)"
} > .env

docker compose up -d --wait --remove-orphans
docker image prune -f > /dev/null
docker compose ps
