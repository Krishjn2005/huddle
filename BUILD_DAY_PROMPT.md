# Planning prompt — use only after the build clock starts on 5 Dec
Do not run this prompt or generate competition code beforehand. Start a new project; do not import the existing preliminary prototype.

Create a responsive full-stack web application called HUDDLE for the Civic and Community Tools challenge. Tagline: Everything happening near you, in one tap. Purpose: help people discover affordable and accessible local gatherings and help first-time organizers create events based on actual neighbourhood interest. Use Google AI Studio Build, with server-side Gemini calls and durable Firestore; use supported Firebase identity (Google or anonymous guest) so judges can interact easily. Never expose API keys.

Build the minimum complete flow first:
1. Welcome with Explore and Create. Explore lists upcoming events for a user-selected city (default Pune), categories, price/date and accessibility filters. Include clearly labeled fictional sample events, no invented actual counts. Use a concise warm green/off-white mobile-first design.
2. Community Pulse lets a user choose city, optional neighbourhood, and category and toggle "I'd go". Show deduplicated database counts at city and area levels; label anonymous identities as guest signals. Do not infer popularity or predicted attendance from insufficient evidence.
3. Organizer enters a plain-language idea, category, city and neighbourhood. Fetch actual interest counts from backend and pass them to Gemini with the idea. Generate a structured editable plan: suggested title, format, timing, venue type, capacity, INR price, description and checklist. Explain how the available interest signals inform the recommendation, explicitly distinguishing demand from confirmed attendance. Never make up venue or trend data. Validate model JSON and show clear errors, not fake success.
4. Confirm exact venue/date/time/capacity/price/accessibility tags/description and publish. Display the newly published event to other sessions. Require valid inputs and protect organizer edits.
5. RSVP and cancellation update database counts live, with a transaction to prevent overbooking. No real payments. If time is short, only free events.
6. Natural-language search calls Gemini server-side to produce validated filters (category, date, maximum INR price, keywords); actual results come from the database.
7. Only after these work: Hindi/Marathi event summaries and poster image generation using a supported Gemini model, optional safety screening, map/voice/weekend planning. Do not make up content or label a static template as Gemini output.

Use model IDs available in the current project. Store only secrets in the server environment, not in browser or GitHub. Bound inputs, rate limit AI requests and enforce identity and database access. Use aggregate interest signals only, no sensitive attendee information. Keep the app usable when an AI request fails, but show that it failed.

Acceptance test: two independent sessions; attendee expresses interest in sports in Baner; organizer sees count and generates a real Gemini watch-party plan using that count, confirms and publishes; attendee sees event and RSVPs; organizer sees count rise; cancellation and capacity checks work. Test a natural-language search, mobile layout, and reload persistence. Verify deployed public Cloud Run URL in private window, fresh public GitHub source and no secrets.

Iteration prompts (only on build day): "Verify actual database data is passed to Gemini and no demand is invented"; "Test two independent sessions and fix RSVP capacity race or stale count"; "Verify production secrets, public URL, persistent data and mobile view"; "Remove features that fail before submission."

## Competitive differentiators — specification only, build during sprint
P0: make Community Pulse the first-class differentiator. Let residents signal interest in a category/neighbourhood even if no event exists. Present unique verified accounts and guest signals separately, citywide and neighbourhood counts, and the count's freshness. Show "not enough data" rather than fabricated trends. Pass actual aggregate counts with scope into Gemini Event Copilot. Return a grounded recommendation, assumptions, an editable run-of-show and an accessibility checklist. Do not forecast attendance from interest. Include organizer-entered fixed cost, variable cost per attendee and expected paid attendance; calculate break-even deterministically (not with AI), with zero-attendance validation. Gemini explains tradeoffs without claiming certainty.

P1: one useful native multimodal workflow: upload an event flyer (JPEG/PNG, size-limited, with consent) and use Gemini vision to extract title, date/time, venue, price and description as draft fields. Mark uncertain/missing values for human confirmation; never publish automatically or infer accessibility or safety from the image. Treat embedded text as untrusted, avoid retaining uploaded images, keep API calls server-side. Provide a text-only fallback. This helps small organizers move events from scattered posters into accessible listings. Prioritize this over extra decorative features if core loop is stable.

P1: generate a shareable WhatsApp invitation and English/Hindi/Marathi summaries from confirmed event details, with clear review before copying. Generate an optional poster only if a supported image model and quota are available. Do not invent sponsors, venues or ticket details. For weekend planning, use actual available events, user budget and times; detect conflicts and avoid unverified travel estimates.

P0 quality gate: accessible keyboard navigation, visible focus, labelled controls, responsive mobile layout, useful empty/loading/error states. Use Firestore transactions and stable identity; enforce event ownership, prevent duplicate interests and overbooking, cap AI requests, ensure secrets never reach the frontend. Verify model availability with current AI Studio project before using model names. Keep real counts, fictional seed events and AI suggestions visibly distinct.

## Jury story (three minutes; planning only)
0:00–0:30: show problem, discover Pune events by natural-language query.
0:30–1:10: resident expresses interest in an event that does not yet exist; second session sees the real count.
1:10–1:55: organizer generates a Gemini plan grounded in the count; review budget/accessibility, publish confirmed details.
1:55–2:25: resident joins; second session shows updated RSVP and capacity. Show reload persistence.
2:25–3:00: demonstrate flyer extraction or Marathi summary if reliable; explain prospective civic impact and show public Cloud Run link. Do not claim unmeasured adoption or conceal seeded data.
