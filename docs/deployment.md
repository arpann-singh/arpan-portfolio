# Creative Studio Ecosystem — Production Deployment Runbook

Comprehensive step-by-step launch runbook for deploying the personal creative portfolio ecosystem across **Firebase**, **Vercel**, and **Expo EAS**.

---

## 1. Environment Topology

The ecosystem supports two isolated operational environments: **Staging** and **Production**.

| Layer              | Component                       | Staging Environment                                        | Production Environment                              |
| ------------------ | ------------------------------- | ---------------------------------------------------------- | --------------------------------------------------- |
| **Public Website** | Next.js App Router              | Vercel Preview / Staging Domain (`staging.yourdomain.com`) | Vercel Production (`yourdomain.com`)                |
| **Android CMS**    | Expo / React Native             | Expo EAS Preview Profile (Internal APK distribution)       | Expo EAS Production Profile (Google Play Store AAB) |
| **Backend API**    | Cloud Functions v2 (Node.js 22) | Firebase Project: `studio-portfolio-staging`               | Firebase Project: `studio-portfolio-prod`           |
| **Database**       | Cloud Firestore                 | `(default)` in Staging Project                             | `(default)` in Production Project                   |
| **Authentication** | Clerk Identity Provider         | Clerk Development/Staging Instance (`pk_test_...`)         | Clerk Production Instance (`pk_live_...`)           |
| **Media Hosting**  | ImgBB API                       | Staging ImgBB Account / Key                                | Production ImgBB Account / Key                      |

---

## 2. Step-by-Step Launch Runbook

### Phase A: Firebase & Cloud Functions Setup

1. **Authenticate and Select Project**:

   ```bash
   firebase login
   firebase projects:list
   firebase use studio-portfolio-prod
   ```

2. **Provision Cloud Firestore**:
   - In the Firebase Console, create a Cloud Firestore database in Native mode (recommended location: `us-central1`).
   - Upgrade the Firebase project to the **Blaze (pay-as-you-go)** plan. Outbound HTTPS traffic (to Clerk, ImgBB, and Vercel) requires the Blaze plan.

3. **Configure Firebase Secret Manager**:
   Store all sensitive server credentials securely in Cloud Secret Manager (never commit these or put them in `.env` files):

   ```bash
   firebase functions:secrets:set CLERK_SECRET_KEY
   firebase functions:secrets:set IMGBB_API_KEY
   firebase functions:secrets:set REVALIDATION_SECRET
   firebase functions:secrets:set PREVIEW_SECRET
   firebase functions:secrets:set CONTACT_IP_SALT
   ```

   _Note: `REVALIDATION_SECRET`, `PREVIEW_SECRET`, and `CONTACT_IP_SALT` must each be at least 32 characters long. Generate them with `openssl rand -hex 24`._

4. **Deploy Firestore Security Rules & Composite Indexes**:

   ```bash
   firebase deploy --config firebase/firebase.json --only firestore:rules,firestore:indexes
   ```

   _Verification: Firestore rules deny all direct client reads/writes by design. All access is brokered through the Admin SDK in Cloud Functions._

5. **Build and Deploy Cloud Functions**:

   ```bash
   pnpm --filter @studio/functions build
   firebase deploy --config firebase/firebase.json --only functions
   ```

   Note the deployed function URL (e.g. `https://us-central1-studio-portfolio-prod.cloudfunctions.net/api`).

6. **Bootstrap Initial Administrator Account**:
   Before logging into the Android CMS, authorize your Clerk User ID as `owner` in Firestore:

   ```bash
   pnpm --filter @studio/functions provision:admin user_2xxxxxxxxxxxxxxxxxxxx owner "Your Name"
   ```

7. **Seed Initial Portfolio Content (Optional)**:
   Seed initial studio profiles, projects, artwork, photography, and design tokens:
   ```bash
   pnpm --filter @studio/functions seed:studio
   ```

---

### Phase B: Public Website Deployment on Vercel

1. **Connect Repository to Vercel**:
   - In the Vercel Dashboard, import the Git repository.
   - Set **Root Directory** to `apps/website`.
   - Vercel will automatically detect **Next.js**.

2. **Configure Build Settings**:
   - **Framework Preset**: Next.js
   - **Root Directory**: `apps/website`
   - **Install Command**: `pnpm install`
   - **Build Command**: `pnpm --filter @studio/website build` (or leave default if root directory is set to `apps/website`)

3. **Configure Environment Variables in Vercel**:
   Add the following variables in Project Settings → Environment Variables:

   | Variable Name              | Environment | Sample Value                                                       | Notes                                |
   | -------------------------- | ----------- | ------------------------------------------------------------------ | ------------------------------------ |
   | `APP_ENV`                  | Production  | `production`                                                       | Set to `staging` on preview branches |
   | `NEXT_PUBLIC_SITE_URL`     | Production  | `https://yourdomain.com`                                           | Base website canonical URL           |
   | `NEXT_PUBLIC_API_BASE_URL` | Production  | `https://us-central1-studio-portfolio-prod.cloudfunctions.net/api` | Public API endpoint for contact form |
   | `PORTFOLIO_API_BASE_URL`   | Production  | `https://us-central1-studio-portfolio-prod.cloudfunctions.net/api` | Server-side data-fetching endpoint   |
   | `REVALIDATION_SECRET`      | Production  | _(Same secret set in Firebase Secret Manager)_                     | HMAC key for on-demand cache purge   |
   | `PREVIEW_SECRET`           | Production  | _(Same secret set in Firebase Secret Manager)_                     | HMAC key for draft preview tokens    |

4. **Deploy & Verify**:
   - Trigger the deployment.
   - Verify that all static pages and dynamic routes generate cleanly without build errors.
   - Verify security headers with `curl -I https://yourdomain.com`.

---

### Phase C: Android CMS Deployment with Expo EAS

1. **Install EAS CLI and Authenticate**:

   ```bash
   npm install -g eas-cli
   eas login
   ```

2. **Configure Project in `apps/admin`**:

   ```bash
   cd apps/admin
   eas project:init
   ```

3. **Configure EAS Environment Secrets**:
   Set client-safe public variables in your EAS project dashboard or via CLI:

   ```bash
   eas secret:create --scope project --name EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY --value "pk_live_..." --type string
   eas secret:create --scope project --name EXPO_PUBLIC_API_BASE_URL --value "https://us-central1-studio-portfolio-prod.cloudfunctions.net/api" --type string
   eas secret:create --scope project --name EXPO_PUBLIC_WEBSITE_URL --value "https://yourdomain.com" --type string
   ```

4. **Build APK for Internal Testing & Device Verification**:

   ```bash
   eas build --platform android --profile preview
   ```
   - Download the generated `.apk` file directly onto an Android device.
   - Log in using your authorized Clerk credentials.
   - Test creating a draft project, uploading a cover image, and publishing.

5. **Build Production Android App Bundle (AAB)**:
   ```bash
   eas build --platform android --profile production
   ```
   - Submit to Google Play Console:
   ```bash
   eas submit --platform android --profile production
   ```

---

## 3. Pre-Flight Verification Checklist

Before public launch, complete this checklist:

- [ ] **Health Check**: `GET https://<region>-<project>.cloudfunctions.net/api/public/health` returns `{"status":"ok"}`.
- [ ] **RBAC Authorization**: Non-allowlisted Clerk users receive `403 Forbidden` with code `AUTH_NOT_AUTHORIZED` when accessing CMS endpoints.
- [ ] **Media Uploads**: Uploading a `.jpg` or `.png` through the Android CMS uploads to ImgBB and returns a tracked media record.
- [ ] **Cache Invalidation**: Publishing a project in the CMS immediately triggers an HMAC-signed `POST /api/revalidate` to Vercel, purging the cached `/work` route.
- [ ] **Draft Previews**: Clicking "Preview Draft" in the Android CMS opens the website in Draft Mode with the temporary HMAC preview token.
- [ ] **Spam & Rate Limiting**: The public `/contact` form rejects honeypot submissions and throttles repeated submissions from the same IP.
- [ ] **Security Headers**: `curl -I https://yourdomain.com` confirms `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, and `Strict-Transport-Security`.
- [ ] **Theme Switching**: Visitor theme choice (`light` / `dark` / `system`) persists across sessions and passes WCAG AA contrast standards.

---

## 4. Maintenance & Operations

### Rotating Secrets

If any secret is compromised:

1. Generate new 32-character secrets: `openssl rand -hex 24`.
2. Update Firebase Secret Manager: `firebase functions:secrets:set REVALIDATION_SECRET`.
3. Update Vercel Project Settings for `REVALIDATION_SECRET`.
4. Redeploy Cloud Functions and trigger a new Vercel deployment.

### Adding New Admin Users

1. Have the user sign up via Clerk to obtain their Clerk User ID (`user_...`).
2. Run the admin provisioning CLI:
   ```bash
   pnpm --filter @studio/functions provision:admin <clerk_user_id> editor "Editor Name"
   ```
3. The new user will now have editor access to manage drafts and view inquiries.
