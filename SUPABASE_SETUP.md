# CCC New Glory International — Supabase setup

The existing website is retained. This update adds an admin route and a direct Supabase client integration.

## 1. Create the Supabase project
1. Open https://supabase.com/dashboard and create a project.
2. In Project Settings → API, copy the Project URL and the anon/publishable key.
3. Do not use the service-role key in the website or browser.

## 2. Create the database and security policies
1. Open SQL Editor in your Supabase project.
2. Open the companion file `supabase/schema.sql` from this app source.
3. Run the complete SQL script.
4. It creates the content tables, relationships to Supabase Auth, RLS policies, and the public `church-media` Storage bucket.

## 3. Create the first administrator
1. Open Authentication → Users → Add user.
2. Create the church administrator with email and password. Keep public sign-ups disabled in Authentication settings.
3. Copy the user's UUID.
4. In SQL Editor, run the bootstrap INSERT at the bottom of `supabase/schema.sql`, replacing `YOUR_ADMIN_EMAIL` with the exact email used above.
5. The administrator record grants dashboard access. Never expose the service-role key.

## 4. Connect this website
1. Visit the website URL followed by `/admin-setup`.
2. Paste the Project URL and anon/publishable key.
3. Continue to `/admin` and sign in with the administrator credentials.

The URL and anon/publishable key are public client configuration and are stored in this browser. RLS remains the security boundary. If you want the dashboard to work from another device, enter the same project configuration on that device too.

## 5. Verify
- Add an unpublished test event, confirm it is not visible publicly, then publish it.
- Upload a sample image to Gallery and confirm it is stored in Storage.
- Submit the public contact form and confirm the message appears in the admin inbox.
- Confirm a signed-out visitor cannot access `/admin`.
