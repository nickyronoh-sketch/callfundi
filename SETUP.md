# CallFundi — setting up the Google Sheet

Until this is done, the website still works: forms open WhatsApp with the customer's details filled in.

1. Create a new Google Sheet called **CallFundi** (use the nicky@nyumbhutni.co.ke account).
2. **Extensions → Apps Script**. Delete what is there, paste all of `backend/Code.gs`, click **Save**.
3. Choose **setup** in the function list, click **Run**, and allow the permissions.
   The sheet now has **Requests** and **Fundis** tabs.
4. Optional: **Project Settings (⚙) → Script Properties → Add**: `NOTIFY_EMAIL` = the email that should get an alert for each new request.
5. **Deploy → New deployment → Web app** — Execute as: **Me**, Who has access: **Anyone**. Copy the link (ends in `/exec`).
6. In `assets/app.js`, paste the link between the quotes of `ENDPOINT: ''`, and upload app.js to GitHub.
7. Also change `VERSION` in `sw.js` (e.g. `itafundi-v2`) so phones load the update.

## Daily use
- **Requests** tab: change **Status** as you work (NEW → CONTACTED → FUNDI ASSIGNED → DONE), and fill in the fundi, job value, fee and rating.
- **Fundis** tab: set **ID checked?** and **Verified?** to YES only after you have seen the fundi's ID and called the reference. Only send jobs to verified, active fundis.
