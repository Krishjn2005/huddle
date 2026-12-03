# HUDDLE | Pre-event preparation only
Date: 3 December 2026. Source: GDG Pune event rules supplied by the team.
Competition implementation must be created on 5 December, during the authorized build sprint. Do not import, copy, deploy or submit the preliminary HUDDLE code in this directory unless GDG Pune explicitly authorizes it. Keep this directory separate from the new competition project. This document is a plan, not a working implementation.

## Stage 1 (today, 23:59 IST)
Choose Civic and Community Tools; submit IDEA_SUBMISSION.md text; confirm team size 1–4 and one team per person. No live app, video or repository required at this stage. Confirm seat on 4 December if shortlisted. Carry ID, charged laptop, power bank, backup hotspot.

## Technical readiness (today or 4 December)
- Sign in at https://aistudio.google.com/apps and ensure Build mode is accessible. Optionally install/sign in to https://antigravity.google/ as fallback.
- Open https://aistudio.google.com/apikey. Verify a Gemini API project/key exists; never paste its value in chat, a build prompt, a public repo, or browser code. AI Studio Build automatically configures a server-side key for new web apps.
- In a generic playground prompt unrelated to HUDDLE, confirm a text model can return JSON; if image generation is available, test a generic image prompt independently. Record the model IDs that actually work and quota/billing availability, not secret values.
- Create/select a Google Cloud project at https://console.cloud.google.com/; confirm Cloud Run access, billing/credits and project permissions. Perform the required generic Hello World deployment using https://docs.cloud.google.com/run/docs/quickstarts/deploy-container. Verify the HTTPS service URL in a private window. Do not deploy HUDDLE before 5 December. Remove the generic service when no longer needed if appropriate.
- If using AI Studio for deployment, also check that Publish is available and the intended Cloud project is selectable. Check GitHub login and ability to authorize AI Studio's GitHub integration; use a new public repository for the fresh build during the sprint.
- Check Firebase availability/permissions for durable Firestore and authentication, ideally in the chosen Cloud project. No HUDDLE schema, application code or data to be created before the build clock.
- Current local check: Node 22.14.0 and Git 2.47.1 installed; gcloud, gh and antigravity commands not found on PATH; no .env or GEMINI_API_KEY environment variable. Existing local Git repo has no commits or remotes. No live API or cloud checks completed yet; account access and billing must be verified by the team.

## Product scope
Primary story: express interest -> inspect real signals -> Gemini creates event plan grounded in counts -> confirm/publish -> independent user joins -> live RSVP.
P0: guest or Google identity, city and category selection, interest capture and deduplication, demand count, Gemini plan with actual counts, editable form, publish, event listing and RSVP/capacity, Gemini search, public Cloud Run and source repo.
P1: accessibility tags, Hindi/Marathi summaries, poster generation, simple reporting/safety screening. P2: map, voice, weekend recommendations. No payment processing in competition MVP.
UI sketches: Welcome (Explore / Create); Explore (city, search, filters, card list); Community Pulse (city/neighbourhood, activity cards, actual counts and interest button); Event Studio (idea, demand, plan, confirm form, poster if time); Event detail (description, tags, RSVP).
Use Pune neighbourhoods for examples but fictional listings must be explicitly labeled and have zero actual RSVP/interest initially. Count distinct accounts or guest IDs, explain guest signals are sessions; never claim verified citizens or measured social impact. AI never creates counts, real venues or attendance predictions. Safety screening cannot certify events; accessibility is organizer-declared.

## Data design (specification only)
Users: stable ID (Google or anonymous auth), optional locale. Interests: unique user/category/city/area combination, timestamp; deduplicate city and area totals by user. Events: title, category, city, area, venue, date/time IST, capacity, price INR, tags, description, ownerId, createdAt, optional coordinates. RSVPs: unique user/event combination, transactional capacity check and cancel. Store state in Firestore, enforce ownership and access, use server validation; no exact attendee location needed. All Gemini calls server-side; limit abuse, validate outputs and show actual errors. Only pass aggregate counts to AI.

## Sprint (5 Dec)
Build clock starts on departure; scheduled 11:00–13:00. Start fresh in AI Studio Build (or Antigravity). 11:00–11:15 UI and data/auth setup; 11:15–11:40 interests and Gemini planner; 11:40–12:00 publish and RSVP; 12:00–12:15 search + accessibility; 12:15–12:25 optional translation/poster if stable; 12:25–12:45 Cloud Run and fresh GitHub repo; 12:45–13:00 test public app end to end. Stop implementation at organizer cutoff. After disembarking finalize submission by 13:30 if permitted, absolute deadline before 14:00 IST.
Roles: if two or more, one person builds UI/AI, one verifies data/deployment and writeup; if solo, prioritize P0, deploy early, omit optional items. Avoid concurrent edits in AI Studio; use one driver.

## Stage 2 release gate
- Real Gemini request returns a validated plan grounded in actual database interest.
- Two independent sessions see newly published event and RSVP count; capacity enforced, cancellation works, state persists after reload.
- Public Cloud Run URL opens without judge credentials; valid API quota, secrets absent from public browser/repo; source repo public and matches deployed build.
- App has no pretend AI successes; any sample data is labeled, no fabricated engagement. Remove unsupported feature claims.
- Writeup <250 words, what/how/why/impact; include both real public links. Optional video 1–2 minutes. LinkedIn post tag GDG Pune and #BuildwithGemini. Keep service running through judging. Follow metro rules and staff instructions.
- Impact (40): explain community participation; technical (30): demonstrate grounded Gemini + database; creativity (20): demand-to-event loop; presentation (10): clean two-session story.

## Official product references
https://ai.google.dev/gemini-api/docs/aistudio-build-mode
https://ai.google.dev/gemini-api/docs
https://docs.cloud.google.com/run/docs/quickstarts/deploy-container
https://docs.cloud.google.com/run/docs/configuring/services/secrets

