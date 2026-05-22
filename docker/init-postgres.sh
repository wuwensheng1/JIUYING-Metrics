#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE DATABASE metric_platform;
    GRANT ALL PRIVILEGES ON DATABASE metric_platform TO $POSTGRES_USER;
EOSQL
