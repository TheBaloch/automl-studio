#!/usr/bin/env bash
# renew-cert.sh
# Let's Encrypt certificates last 90 days. This script asks certbot to renew
# the certificate (it only does so when fewer than 30 days are left), then
# tells Nginx to reload so it starts using the new one.
# Run it from the project folder; cron runs it once a week (see README).

set -e                      # stop at the first error
cd "$(dirname "$0")"        # work from the project folder, wherever cron starts us

docker run --rm \
  -v "$PWD/certbot/www:/var/www/certbot" \
  -v "$PWD/certbot/conf:/etc/letsencrypt" \
  certbot/certbot renew --webroot -w /var/www/certbot --quiet

docker compose exec nginx nginx -s reload
