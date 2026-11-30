# ADR-012: HTTPS for n8n with DuckDNS and Caddy
Status: Accepted · 2026-11-30
## Context
Telegram and WhatsApp webhooks, and the website's calls to n8n, need a public HTTPS address with a valid certificate. The owner has no domain and everything must be free.
## Options
1. DuckDNS free subdomain + Caddy (automatic Let's Encrypt certificate)
2. Cloudflare Tunnel (free tunnels need a domain on Cloudflare; quick tunnels change their address)
3. Buy a domain (costs money)
## Decision
Option 1. Caddy runs in the same Docker Compose as n8n and keeps the certificate renewed.
## Consequences
+ Free, valid HTTPS, almost no setup.
− Depends on the free DuckDNS service staying up; if it fails, move to a bought domain and change the webhook URLs.
− Ports 80 and 443 must be opened both in Oracle's network rules and in the VM's own firewall.
− Two more free tools (DuckDNS, Caddy) to keep in mind during maintenance.
