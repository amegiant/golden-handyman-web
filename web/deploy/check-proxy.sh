#!/bin/sh
# Feed the staging template on stdin inside a disposable, offline nginx:alpine.
# Only bind loopback. There is deliberately no TLS material or user database.
set -eu
test -f /.dockerenv
work=$(mktemp -d)
{
    printf 'pid %s/nginx.pid;\nevents {}\nhttp {\n' "$work"
    sed -e 's/listen 80;/listen 127.0.0.1:8080;/' \
        -e 's/listen 443 ssl;/listen 127.0.0.1:8443;/' \
        -e '/^[[:space:]]*ssl_/d' \
        -e 's@/etc/nginx/private/staging.htpasswd@/dev/null@g'
    printf '}\n'
} > "$work/nginx.conf"
nginx -t -c "$work/nginx.conf"
nginx -c "$work/nginx.conf"
trap 'nginx -s quit -c "$work/nginx.conf"' EXIT
request() {
    response=$(printf 'GET %s HTTP/1.1\r\nHost: new.golden-handyman.com\r\nConnection: close\r\n\r\n' "$2" |
        nc -w 2 127.0.0.1 "$1" | tr -d '\r')
    echo "$response" | grep -qi '^X-Robots-Tag: noindex$'
    echo "$response" | grep -qi '^Cache-Control: private, no-store$'
}
redirect() {
    request 8080 "$1"
    echo "$response" | grep -q '^HTTP/1.1 301 '
    echo "$response" | grep -Fxq "Location: https://new.golden-handyman.com$2"
}
redirect / /
redirect /services /services/
redirect '/services/plumbing-fixtures?test=1' '/services/plumbing-fixtures/?test=1'
redirect /handyman-denver/ /handyman-denver/
redirect /api/lead /api/lead
redirect /sitemap.xml /sitemap_index.xml
redirect /feed /blog/
redirect /robots.txt /robots.txt
for path in / /services /api/lead /admin/ /robots.txt /llms.txt /sitemap_index.xml /_next/static/test.js /enhance/test.js /media/test.webp /missing/; do
    request 8443 "$path"
    echo "$response" | grep -q '^HTTP/1.1 401 '
    echo "$response" | grep -qi '^WWW-Authenticate: Basic'
done
echo "Checked 8 HTTP redirects and 11 authentication challenges with noindex."
