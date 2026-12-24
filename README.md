# UniEvents - University Events Management

XHTML 1.0 Strict + CSS + JavaScript (AJAX with JSON and XML), PHP 8 REST-style API, MySQL.

## Run with XAMPP
1. Install XAMPP (https://www.apachefriends.org) and start **Apache** and **MySQL**.
2. Copy this `UniEvents` folder into `C:\xampp\htdocs\`.
3. Open http://localhost/UniEvents/
4. The first visit opens the setup page: create the administrator account.

The database `unievents` and its tables are created automatically (see `database/schema.sql`).
If MySQL has a password, edit `includes/config.php`.
To start again from zero, drop the `unievents` database in phpMyAdmin.

## Email verification
Students must enter a 6-digit code sent to their university email.
1. On the sending Google account, turn on 2-Step Verification.
2. Create an App Password at https://myaccount.google.com/apppasswords
3. Paste it into `pass` in `includes/mail.local.php`.

Do **not** upload `includes/mail.local.php` (with the password) to GitHub or put it on the CD.

## Roles
- Students register themselves with a `@ejust.edu.eg` email.
- To make a club organizer: the person registers, then the administrator changes the role in Dashboard > Users.
- Organizer events wait for administrator approval. Administrator events are published directly.

## Structure
    *.html              pages (structure only)
    css/style.css       presentation
    js/                 behaviour: config, api, validation, layout, events, home, auth, xml, calendar, dashboard
    api/auth.php        setup, register, login, logout
    api/events.php      list, create, update, delete, approve, register, cancel (JSON)
    api/feed.php        events as XML (read by the calendar page)
    api/registrants.php registrants, CSV export, attendance, ticket check-in
    api/admin.php       users, roles, statistics
    includes/           configuration, email sending, database (PDO), session helpers, server-side validation

## Security
Password hashing, HttpOnly SameSite session cookie, prepared statements, output escaping,
role checks on protected actions, JSON-only POST requests, login rate limit, transactions for the last seat.
Student sign-up also requires a code emailed to the university address.
