# Cheat sheet: building the app live

Exact wording to paste or say, step by step. Everything is in English. The session already
knows the rules (`CLAUDE.md`): it builds without asking and publishes on every change, about a
minute after each push.

**Addresses**

- Main version: `https://karmadonkey.github.io/vibe-coding-demo/`
- Test version: `https://karmadonkey.github.io/vibe-coding-demo/test/`
- Prepared steps: `https://karmadonkey.github.io/vibe-coding-demo/oven/step-1-base/` (and the
  other steps)

**Presenter console:** `https://karmadonkey.github.io/vibe-coding-demo/tools/presenter.html` has
this plan as buttons: each prompt one click away, the speaking notes, a timer and the QR code.

**The plan: two builds, and the waiting is hidden**

1. **Build 1** (fast mode on): the roles' input becomes version 1. Three screens, small, quick.
2. **QR code (🔳 in the app):** everyone tries version 1 on their phone.
3. **Build 2**, started right after the QR code: version 2 (📊 Report in the old Excel layout, More page,
   documents for everyone, the AI assistant, role 8's delight) is built **in the test version** while they explore.
   The main address does not change, so nothing is overwritten while they look at it.
4. **Review and release:** show the test version, then "Release it". Everyone reloads.

**The golden rule:** if something has been stuck for more than 60 seconds, restore the prepared
step (bottom of this page) and say: *"Just like on a cooking show, I have one ready in the oven."*

---

## Before the meeting

- [ ] In the old session, say: **"Reset to the start. The Firebase project ID is …"**
  (the site shows "coming soon", `main` is back at zero, the shared list is emptied)
- [ ] On the presenter computer, open the site and connect it on the "coming soon" page (paste a
  screenshot of the QR code made with `tools/make-qr.html`, with the shared bookings **and** the
  chat key) until both lines say ✅. Leave it open on the big screen: it opens the app by itself
  when build 1 is published, already connected. The test version is connected too.
- **QR codes during the meeting: the 🔳 button** at the top right of the app (or the **Q** key).
  It shows a full-screen QR code with this computer's connection, ready to share in Teams. **Esc**
  closes it. On that screen: **Live version / Test version**, and **Leave out the chat key**.
- [ ] A new, empty session on the repository, on a fresh branch, with **fast mode on** (model
  menu on the message box, before anything is pasted; needs usage credits on Pro)
- [ ] Shared presentation ready; View → Outline, Ctrl+A, Ctrl+C tested
- [ ] This sheet on a second screen or printed

---

## Step 1: Build (5–20 min)

*The first build is kept small on purpose: three screens and no animations, so it arrives fast.
The reply ends with "Next, if you like:": paste those lines one by one. Role 8's delight first.*

**Short way:** at the start type `Start the demo`; when the roles are done, paste only their text.

**Or paste, with the eight slides' text after it:**

> Build the committee booking log described in CLAUDE.md. Here is the input from our eight
> roles. Include every personal touch so each of us can spot theirs, and tell me at the end
> which choices you made where the input was thin or contradictory.
>
> [paste the text from the Outline view here]

**If someone brings a sketch or mock-up of the report** (never a real screenshot from work),
attach it and add:

> Use this picture as a guide for how the overview should look. Use only the Utopia data.

**Role 8's moment:** the delight comes in build 2. In the reveal, let role 8 find theirs first.

**Let someone from the team type the next one themselves.** Suggestions:

> Make the "too late" bookings stand out more.

> Add a filter so I can see only what goes to the Board.

**When it is published:**

> Give me the address to open.

*Click 🔳 in the app (choose **Leave out the chat key**, or keep it so they only scan once): "Take out your phone and scan." Give it time. This is the aha moment. Esc closes it.*

**One list for everyone** (the QR code includes the shared bookings): ask someone to add a booking
on their phone, and show it appear on the big screen a few seconds later.

*Say: "Same list for everyone. At work, this would be a SharePoint list that IT runs for us."*

*Point at **🧪 Test version** (top right; on phones the small 🧪 bottom left): "When I say version 2
is ready, tap this. No new scan needed." Before then, a tap just says it is not ready yet.*

*The phone version is calm on purpose, whatever the roles asked for: a short start page, one line
per card, details on tap. The computer shows more. Role 2's look is the app's own theme;
**About → Theme** switches to Warm (and back), kept on each device.*

*Tell them to use the app in the browser. Anyone who wants an icon on the home screen should use
**About → 📲 Add to the home screen**, not Safari's own Share menu. An icon that is not on the shared
list shows a yellow "Only on this phone" bar: tap **Connect** and follow the three steps.*

**Lines for the wait (1–3 minutes):**

- "This is what takes an Excel expert an afternoon."
- "While it builds: what should the next feature be?"
- "Notice that nobody here has written a line of code."

---

## Build 2: version 2, built while they explore

**Right after the QR code, type `Build 2`.** The session knows what it means (CLAUDE.md, "The
live demo"). The long version, if you ever need it:

> Create a test version and build version 2 there. Do not release it until I say so.
> - Add a **Report** page: the committee calendar in the layout of the old Excel report, one row
>   per paper, one column per committee, the meeting date in each cell, the submission deadlines,
>   red text for not yet booked and a blue background for tentative.
> - Add a **More** page, open to everyone in any role, with the documents as PDFs: a user manual, a system
>   description for internal audit, one for the risk function, and a welcome guide.
> - Add the **Ask** chat, the AI assistant: it answers questions about the app and its bookings,
>   reads screenshots, and works as the support desk that collects suggested improvements.
> - Also build role 8's delight from the "Next, if you like" list.
>
> Tell me when the test version is ready.

*While it builds, the room explores version 1. Say: "While you try it, I have asked for version 2.
It is built on the side, in a test version. What you are using now does not change."*

*The documents start from prepared drafts and are filled in from this build: the "About this
build" table at the top of each one shows the team's name, screens, rules and touches. If the
build differs a lot, a section ends with "To be complemented". If asked: "Just like at work, a
documentation template, filled in from the app itself."*

**Short on time?** Leave out the delight line, or ask for only the manual and the internal audit
description.

**The reveal (test version, yellow banner):**

- Click **🧪 Test version** at the top right of the app on the big screen. *"Same app, version 2,
  not live yet."* On their phones: tap **🧪 Test version** above the tab bar (no new scan needed).
  **↩ Live version** goes back.
- **📊 Report** (sidebar; phones: More → Report, one card per paper): *"The view you know from Excel, kept on
  purpose. Same data: red is not booked yet, blue is tentative. And the Radar shows the whole
  picture."* Tap a row: the full path opens.
- **More → Documents:** open the internal audit description. Scroll slowly. Point at "About this
  build": *"This is about what you built twenty minutes ago."* Stop at the drawing under
  Purpose (how the parts fit together): *"The AI even drew the architecture."* Further down, under
  Change management: the path of a change, from test version to main version.
- **Risk function description:** the drawing "Where each risk is stopped": risk, control, what is
  left. *"Exactly what the risk function asks for, drawn from the app."*
- **More → Documents → EUC record:** the three boxes at the top, the "Filled from" column, the
  comparison at the end. *"The one you all dread. 30 of 34 fields filled from the app itself; you
  confirm four and sign. It is updated with every release."*
- **💬 Ask:** "What does 'tight' mean?", then a screenshot: "Why is this booking red?"
- **The support desk:** "It would be nice to see the Board date on each card." Then **💡**.
- Role 8 finds their delight.

**Release (the four-eyes moment):**

> [Name] has reviewed the test version. Release it.

*"Reload your phones." Everyone has version 2. Say: "Nothing went live until someone had looked
at it. That is a control."*

**Then the slides (back in our own bank).** Two of them carry the new points:

- **"What we do need: one shared path":** name the two mirrored roles. *"On the business side, a
  **Business App Steward** owns the patterns, standards and reviewer checklists every app
  follows. On the release train, an **App Platform Architect** mirrors that role and fits the
  pattern to the architecture and infrastructure."*
- **"Agile roles, built into every build":** the six reviewer cards (architect, security, quality,
  risk and compliance, user experience, product owner), then the dark card. *"An Excel workbook
  can reach the internet too: web queries, macros, Power Query. In Excel that is a conscious
  choice; in an app one line of code can do it unnoticed. So every app gets a list of approved
  addresses, leak tests and a security reviewer. Hard rules are tests, judgement comes from the
  agents, and a person still approves."*
- **"Your view: the good, the worrying, the unclear"** (about 3 min, the open round): only listen
  and write down, on sticky notes or aloud. Answer nothing yet: the next slide does that.
- **"What could we do now, soon, later?"** (about 2 min, the sort): place each note in a box: now,
  with some work, not yet. Every worry and every "but IT…" goes in the **parking lot**. Decide
  nothing; no timelines, licences or costs. *Close with: "We build and own our tools ourselves; IT
  gives us the platform."*

---

## Step 2: Now we do it for real (20–30 min)

*With the two-build plan, the test version, documents and chat already came in build 2. Use the
steps below for what is left (roles, tests, the alarm test, version history), or as the step-by-step
route if build 2 is not used.*

*"That was fun. But you are managers, and you are thinking: can anyone change it? What happens
if something goes wrong?"*

**Test version:**

> Add a test version, so nothing goes straight out.

*A minute later there are two addresses: the test version with a yellow banner, and the main
version unchanged.*

**Two roles:**

> Add two roles to the test version: a case handler sees only their own bookings and what they
> need to do; a manager sees everything, with all warnings.

*Say: "At work, our own access rights would decide this. Here it is a demo switch."*

**Tests (roles 6 and 7 come back):**

> Turn the rules we wrote into tests: is the input reasonable, and is the output reasonable
> given the input? Run them and show me the result in plain words.

**A test that raises the alarm:**

> Make a deliberate mistake in the test version: let a booking's pre-read deadline fall after
> its meeting. Run the tests, show me what they catch, then fix it.

*Say: "The tests caught it before anyone saw it. That is a control."*

**Version history:**

> Show the version history: who changed what, and when, in plain words.

*Compare with `Budget_v3_FINAL_new2.xlsx`.*

**Release (the four-eyes moment):**

> [Name] has reviewed the test version. Release it to the main version.

---

## Step 3: The documents

One at a time. Open each one on screen as it arrives.

> Write a user manual for the app and show it as a PDF.

> Write a system description for internal audit: purpose, owner, data, calculations,
> controls, tests, change management, access and known limits. Show it as a PDF.

> Write a system description for the risk function: what can go wrong, the impact, the
> controls and the residual risk. Show it as a PDF.

> Add a welcome guide that takes a new user around the app.

> Fill in the EUC record for the app: the register entry for the EUC inventory. Say for every
> field where the answer comes from, and leave only what the owner must confirm.

*The internal audit description is the strongest card. Scroll through it slowly. Then the EUC
record: "More apps, no more EUC paperwork: it is updated with every release, and the owner
confirms four things and signs."*

---

## Step 4: Help inside the app

> Add a help chat to the app, where users can ask questions about it and attach a screenshot.

*No paperclip or mascot helper: the round 💬 Ask button is the helper. If a role asked for one,
Claude leaves it out and says so.*

*If you left out the key earlier: click 🔳, choose **Include the chat key**, and ask them to scan again. Then try:*

- "What does 'tight' mean?"
- *A screenshot of the overview:* "Why is this booking red?"

*Say out loud: "Utopia sandbox: made-up data only. Never paste anything from work."*

**The support desk:** *"Tell it an idea."* Someone types: "It would be nice to see the Board
date on each card." The chat asks one question, then logs it. Tap **💡** at the top: every
suggestion, from everyone. **Copy all**, paste it here:

> Here are the suggestions from the support desk. Build the two best ones in the test version.

**When the chat is in the test version:**

> Release it to the main version, so everyone can use the chat over Christmas.

---

## Extra, if there is time: the same data, seen four ways

*"Excel is easy to log in, hard to see the whole picture. Let us look at it from other angles."*

> Add a Browse page to the test version: the deliveries by team (an organisation chart of the
> division, its five departments and their teams), by committee, by month and by topic. Give
> each booking a team in charge and up to three topics.

**Show on screen** (or straight away, if the prepared step **step-4-chat** is restored: it already
has Browse; on a phone it is under **More**):

- **Team:** tap **Funding**, then **Short-term desk**. *"What does the short-term desk have going
  on, and what has it delivered?"* Untick **Include the teams below** to show the difference.
- **Committee:** tap **Board**. *"Everything on its way to the Board, and what has already been
  there."*
- **Month:** tap **November**. *"Last month's history, with the documents and notes."*
- **Topic:** tap **Capital**. *"Every capital paper, whichever team owns it."*
- Open a booking and tap its team or topic: it jumps straight there.

*Say: "Same data, new view. Four views, no new data entered."*

Ask the chat (the QR code from 🔳 with the chat key):

- "What has the Funding department delivered this autumn?"
- "Which capital papers are going to the Board?"

**Then release it:**

> [Name] has looked at Browse in the test version. Release it to the main version.

---

## If the input is thin or contradictory

> Some roles gave very little. Fill the gaps with sensible defaults and tell me which.

> Roles [x] and [y] disagree. Pick what works best and tell me why in one line.

*Say: "Notice how it resolves the contradiction and tells us. That is a point in itself."*

---

## Restoring a prepared step ("one in the oven")

> Restore the prepared step step-1-base, then re-apply our name, colours and personal touches.

| If stuck in | Say |
|---|---|
| Step 1 (build) | Restore the prepared step **step-1-base** … |
| Step 2 (test version, roles, tests) | Restore the prepared step **step-2-test-demo** … |
| Step 3 (documents) | Restore the prepared step **step-3-docs** … |
| Step 4 (chat) | Restore the prepared step **step-4-chat** … |

*If even that is slow, open the prepared step's own address directly (see the addresses at
the top).*
