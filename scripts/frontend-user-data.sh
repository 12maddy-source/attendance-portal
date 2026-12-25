
#!/bin/bash
set -Eeuo pipefail

# Application release details
BUCKET="attendance-portal-deployments-2026"
RELEASE="REPLACE_WITH_RELEASE_ID"
WEBROOT="/usr/share/nginx/html"
TEMP_DIR="/tmp/frontend-deployment"

# Download the frontend release from S3
mkdir -p "$TEMP_DIR"

aws s3 cp \
  "s3://${BUCKET}/releases/${RELEASE}/frontend.zip" \
  /tmp/frontend.zip

# Extract the new frontend files
unzip -q /tmp/frontend.zip -d "$TEMP_DIR"

# Replace the old website files
find "$WEBROOT" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
cp -a "$TEMP_DIR"/. "$WEBROOT"/

# Start Nginx and verify its configuration
nginx -t
systemctl enable nginx
systemctl restart nginx

# Check that the website responds
curl -fsS --max-time 10 http://127.0.0.1/ >/dev/null

echo "Frontend deployment completed successfully."
