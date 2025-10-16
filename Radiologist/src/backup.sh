#!/bin/bash

TIMESTAMP=$(date +%F_%H-%M-%S)
BACKUP_DIR="./backups/$TIMESTAMP"
mkdir -p $BACKUP_DIR

# Replace with your actual DB container name, user, and db
docker exec your_db_container pg_dump -U user dbname > $BACKUP_DIR/db_backup.sql

# Copy your source code
cp -r ./src $BACKUP_DIR/app_code

# Compress
tar -czf ./backups/$TIMESTAMP.tar.gz -C ./backups $TIMESTAMP

# Remove uncompressed folder
rm -rf $BACKUP_DIR

echo "Backup completed: ./backups/$TIMESTAMP.tar.gz"