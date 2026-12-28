# Putting the redesign on test.griffitystudios.com

The test site runs beside the live site, in its own folder, container and port (3101).
Nothing here touches the live site. These steps assume Ubuntu or Debian with Docker and nginx.

## First time

1. **DNS:** add an `A` record named `test` that points to the server's IP address.
2. **Google reCAPTCHA:** add `test.griffitystudios.com` to the allowed domains of the key.
3. **Code and settings:**

   ```bash
   git clone -b redesign https://github.com/Griffitystudios/website-griffity.git ~/griffity-test
   cd ~/griffity-test
   cp deploy/test.env.example .env
   nano .env          # fill in the empty lines
   chmod 600 .env
   docker compose up -d --build
   curl -I http://127.0.0.1:3101     # should say 200 OK
   ```

4. **Password, nginx and HTTPS:**

   ```bash
   sudo apt install -y apache2-utils
   sudo htpasswd -c /etc/nginx/.htpasswd-griffity-test griffity     # asks you to choose a password
   sudo cp deploy/test.griffitystudios.com.conf /etc/nginx/sites-available/test.griffitystudios.com
   sudo ln -s /etc/nginx/sites-available/test.griffitystudios.com /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d test.griffitystudios.com
   ```

Open https://test.griffitystudios.com and sign in with `griffity` and your password.

## Admin panel

See [OFFICE.md](OFFICE.md) for the first account and backups.

## After every change

```bash
cd ~/griffity-test && git pull && docker compose up -d --build
```

## Remove it

```bash
cd ~/griffity-test && docker compose down
sudo rm /etc/nginx/sites-enabled/test.griffitystudios.com && sudo systemctl reload nginx
```
