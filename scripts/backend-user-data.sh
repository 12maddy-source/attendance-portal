
#!/bin/bash
set -Eeuo pipefail

# AWS settings
AWS_REGION="ap-southeast-2"
BUCKET="attendance-portal-deployments-2026"
RELEASE="REPLACE_WITH_RELEASE_ID"

# Application locations
APP="/home/ec2-user/attendance-portal/backend"
TEMP_DIR="/tmp/backend-deployment"

# Secure configuration location
PARAMETER="/attendance-portal/backend/env"

export AWS_DEFAULT_REGION="$AWS_REGION"

# Create application directory
mkdir -p "$APP" "$TEMP_DIR"

# Download backend application from S3
aws s3 cp \
  "s3://${BUCKET}/releases/${RELEASE}/backend.zip" \
  /tmp/backend.zip

# Extract application files
unzip -q /tmp/backend.zip -d "$TEMP_DIR"

# Install application files
cp -a "$TEMP_DIR"/. "$APP"/

# Retrieve encrypted backend configuration
umask 077
aws ssm get-parameter \
  --name "$PARAMETER" \
  --with-decryption \
  --query 'Parameter.Value' \
  --output text > "$APP/.env"

# Set file ownership and permissions
chown -R ec2-user:ec2-user "$APP"
chmod 600 "$APP/.env"

# Start backend service
systemctl enable attendance-backend.service
systemctl restart attendance-backend.service

# Verify backend service
sleep 5
systemctl is-active --quiet attendance-backend.service

echo "Backend deployment completed successfully."
