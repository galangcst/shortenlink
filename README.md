# ShortenLink

A lightweight PHP URL Shortener application.

## Domain Setup (`galangcs.my.id`)

1. **DNS Management**:
   Point your domain DNS records to VPS IP (`94.237.64.37`):
   - Type `A`: `@` -> `94.237.64.37`
   - Type `A`: `www` -> `94.237.64.37`

2. **Environment Configuration**:
   Update `.env`:
   ```env
   APP_URL=https://galangcs.my.id
   ```

3. **Nginx Configuration**:
   Nginx virtual host is configured in `/etc/nginx/sites-available/default` with:
   ```nginx
   server_name galangcs.my.id www.galangcs.my.id _;
   ```

4. **SSL (HTTPS)**:
   Generate SSL certificate via Certbot:
   ```bash
   sudo certbot --nginx -d galangcs.my.id -d www.galangcs.my.id
   ```