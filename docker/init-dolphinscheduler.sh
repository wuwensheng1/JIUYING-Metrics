#!/bin/bash
echo "Waiting for MySQL to be ready..."
until mysql -h mysql -u root -proot -e "SELECT 1;" &>/dev/null; do
  echo "MySQL not ready, waiting..."
  sleep 3
done

mysql -h mysql -u root -proot -e "CREATE DATABASE IF NOT EXISTS dolphinscheduler DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

echo "DolphinScheduler database created!"
