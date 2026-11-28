#!/bin/sh
# Starts the local demo Postgres (embedded-postgres binaries in .local-db/).
# Data lives in .local-db/data. Stop with Ctrl+C.
cd "$(dirname "$0")/.." || exit 1
exec .local-db/node_modules/@embedded-postgres/darwin-arm64/native/bin/postgres \
  -D .local-db/data -p 5432 -h 127.0.0.1 -c max_connections=100
