# Cloud Run release checklist — use only for an organizer-authorized build

This repo is a pre-event experiment. Do not submit or reuse it as the eligible competition implementation without express organizer permission.

## Prerequisites
- Google Cloud billing linked and Cloud Run, Cloud Build, Artifact Registry, Secret Manager enabled.
- Runtime service account: `huddle-backend@huddle-516610.iam.gserviceaccount.com` (Cloud Datastore User). Use attached identity; do not make private keys.
- Create two Secret Manager secrets via Cloud Console: `huddle-gemini-key` and `huddle-session-secret` (at least 32 random characters). Grant Secret Manager Secret Accessor only on those secrets to the runtime account. Do not put secret values in shell history, source files or GitHub.
- Deploy only source that is permitted. Cloud Run uses the default Firestore database via ADC. Use a separate test project/database if testing; do not mix pre-event test records with the competition data.
- On a fresh authorized source checkout, run npm ci and npm test.

Example source deployment (adjust project, service account and secret names for the authorized environment):
```bash
gcloud run deploy huddle --source . \
  --project huddle-516610 --region asia-south1 \
  --service-account huddle-backend@huddle-516610.iam.gserviceaccount.com \
  --set-env-vars FIRESTORE_PROJECT_ID=huddle-516610,GOOGLE_CLIENT_ID=274042210481-e2eiq2aef1rcusi58j3jpdgaem5t40im.apps.googleusercontent.com \
  --set-secrets GEMINI_API_KEY=huddle-gemini-key:latest,HUDDLE_SESSION_SECRET=huddle-session-secret:latest \
  --allow-unauthenticated --max-instances 2 --timeout 60s
```
Do not set the Vercel federation variables on Cloud Run. Use the service account identity directly. If organization policies prohibit public access, ask the project administrator; do not disable organization security settings to bypass policy.

## Post-deploy
Copy the HTTPS Cloud Run URL; add the exact origin to your Google OAuth client's authorized JavaScript origins. Verify /health, /api/config, /api/events, Google sign-in, persistent Community Pulse, two-session RSVP and private invitation approval. Check Gemini models and actual image generation; test mobile, poster downloads and flyer extraction. Confirm the final public source link and URL work from an incognito window.

Official docs: https://docs.cloud.google.com/run/docs/deploying-source-code and https://docs.cloud.google.com/run/docs/configuring/services/secrets .
