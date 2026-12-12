# Setting up the shared bookings (about 10 minutes, once)

With this, a booking added on one phone appears on everyone's phone within a few seconds. It uses
Google Firebase (the database part, called Firestore), on the free plan. No card is needed.

> Use a private Google account, not a work account. Everything in it is made-up Utopia data.

## 1. Create the project

1. Open **console.firebase.google.com** and sign in.
2. **Create a project.** Name it, for example, `utopia-radar`. Google adds a few letters to make
   the **project ID** unique, for example `utopia-radar-1a2b3`. Note the project ID.
3. Google Analytics: **switch it off** (not needed). **Create project**.

## 2. Create the database

1. In the menu on the left: **Build → Firestore Database → Create database**.
2. Location: a European one, for example **europe-north1** or **eur3**.
3. Choose **Start in production mode**, then **Create**.

## 3. Paste the rules

1. In Firestore Database, open the **Rules** tab.
2. Replace everything with the text of `tools/firestore.rules` from the repository.
3. **Publish**.

The rules allow only small booking records, and **writing stops on 1 February 2027**. To keep
the app open longer, change the date in the rules and publish again.

## 4. Tell Claude the project ID

Send the project ID in the chat. It is not a secret, but it stays out of the repository: it only
travels in the QR code. Claude then tests the connection from the preparation session.

## 5. Make the QR code

Open `tools/make-qr.html` on your own computer and fill in:

- **App address:** Main version (or Test version)
- **Chat key:** the demo key
- **Shared bookings: Firebase project ID:** the project ID

Everyone who scans that code sees the same list, and the "● Live" marker appears on the overview.

## Good to know

- **Free plan limits:** 50,000 reads and 20,000 writes a day. Each phone reads one small record
  every few seconds while the app is open, and the full list only when something has changed. A
  meeting with twenty phones stays far below the limits.
- **Start again:** "Start again with the sample bookings" (under About) resets the shared list for
  everyone. Do it before the meeting.
- **Switch it off:** set the date in the rules to today and publish, or delete the project.
- **At work** this would be a store the organisation runs, for example a SharePoint list, with
  real permissions. That is an amber point for the traffic light.
