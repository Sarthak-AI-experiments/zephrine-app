#!/bin/bash

cd "$(dirname "$0")"

source venv/bin/activate

python3 export_users.py >> /tmp/user_export.log 2>&1
