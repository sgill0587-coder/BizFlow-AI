# VidPulse direct YouTube upload setup

The app now has a server-side YouTube OAuth flow and a Public upload action in the YouTube MP4 Studio.

## Google Cloud setup

1. Open Google Cloud Console and select/create a project.
2. Enable **YouTube Data API v3**.
3. Configure the OAuth consent screen. While the app is in Testing, add the Google account that owns the BizPulse YouTube channel as a test user.
4. Create an OAuth 2.0 Client ID with application type **Web application**.
5. Add this exact Authorized redirect URI:

   `https://bizflow-ai-dmiq.onrender.com/api/youtube/oauth/callback`

6. Copy the Client ID and Client Secret.

## Render environment variables

Set these in the VidPulse Render service's Environment settings:

- `YOUTUBE_CLIENT_ID` = Google OAuth Client ID
- `YOUTUBE_CLIENT_SECRET` = Google OAuth Client Secret
- `APP_URL` = `https://bizflow-ai-dmiq.onrender.com`
- `SESSION_SECRET` = keep the existing strong 64-character-or-longer secret unchanged

Do not put OAuth secrets in frontend code, GitHub commits, screenshots, or chat messages. Redeploy the Render service after setting the variables.

## Connect and upload

1. Sign in to VidPulse.
2. Select the YouTube channel and generate an MP4.
3. In the MP4-ready panel, select **Connect YouTube Account** and approve access for the Google account that owns the channel.
4. After returning to VidPulse, select **Publish Public on YouTube**. This is an explicit upload action; the app does not publish automatically just because rendering finished.
5. The app records the returned YouTube video ID and watch URL only after YouTube confirms the upload.

## Notes

- Uploads use the YouTube Data API v3 and Google OAuth. Google may show an unverified-app warning until the OAuth consent screen is verified; during Testing, only listed test users can authorize.
- Google OAuth apps left in External / Testing can have refresh tokens expire after seven days for scopes beyond basic identity. For durable production use, configure the consent screen and publishing status appropriately.
- YouTube API quota applies to uploads. This feature does not use vidIQ credits.
- The current app stores its generated MP4s under `public/exports`; if the Render instance loses its local files during a restart/redeploy, generate the MP4 again before uploading.
