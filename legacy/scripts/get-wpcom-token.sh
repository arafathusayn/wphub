#!/usr/bin/env bash
# Exchange WP.com app credentials + your account credentials for an OAuth
# access token via the password grant.
# Docs: https://developer.wordpress.com/docs/oauth2/#other-authentication-methods
#
# Prereq: register an app at https://developer.wordpress.com/apps/ (type: Web),
# then run this and paste the resulting token back to Claude.

set -euo pipefail

prompt() { local var="$1" msg="$2" silent="${3:-0}"
  if [[ "$silent" == "1" ]]; then read -rsp "$msg: " "$var"; echo
  else read -rp "$msg: " "$var"; fi
}

prompt CLIENT_ID     "Client ID"
prompt CLIENT_SECRET "Client Secret"  1
prompt USERNAME      "WP.com username (or email)"
prompt PASSWORD      "WP.com password"             1

response=$(curl -sS -X POST 'https://public-api.wordpress.com/oauth2/token' \
  --data-urlencode "client_id=${CLIENT_ID}" \
  --data-urlencode "client_secret=${CLIENT_SECRET}" \
  --data-urlencode "grant_type=password" \
  --data-urlencode "username=${USERNAME}" \
  --data-urlencode "password=${PASSWORD}")

token=$(printf '%s' "$response" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d.get("access_token",""))')

if [[ -z "$token" ]]; then
  echo "Failed to obtain token. Raw response:" >&2
  printf '%s\n' "$response" >&2
  exit 1
fi

# Persist for the seeder, with restrictive perms.
out="$(dirname "$0")/../.wpcom-token"
umask 077
printf '%s' "$token" > "$out"
echo "Token saved to $(cd "$(dirname "$out")" && pwd)/$(basename "$out") (chmod 600)"
echo
echo "Token:"
echo "$token"
