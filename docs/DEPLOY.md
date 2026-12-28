# Putting the music search online

Joelito OS runs on Vercel and also answers music questions for the public Afterglow page on GitHub Pages. The webhook key stays on Vercel. Browsers never receive it.

Publish the portfolio first. The new Afterglow page depends on it.

## Before you start

- In n8n, the Afterglow workflows are published, and the ones that need a key use the "Afterglow Webhook Key" credential.
- You have looked at both apps on this computer and are happy with them.

## 1. Portfolio (Vercel)

1. In the Vercel project, open Settings, then Environment Variables.
2. Add these for Production. Mark the key as Sensitive.

| Name | Value |
| --- | --- |
| `N8N_WEBHOOK_BASE` | `https://jlsss.app.n8n.cloud/webhook` |
| `N8N_WEBHOOK_KEY` | The value in Afterglow's private `.env` file |
| `AFTERGLOW_ALLOWED_ORIGINS` | `https://123jols.github.io` |

3. Merge `feature/n8n-discovery` into `main` and push. If the project is connected to GitHub, Vercel publishes it. Changed variables only count from the next deployment.
4. Open `/api/discover/health` on the live site. It should say `"status":"online"`.

## 2. Afterglow (GitHub Pages)

1. Merge `feature/listener-app` into the branch GitHub Pages publishes, and push.
2. Open the live page, search for a song and open it. The official video should load.

If the portfolio's web address ever changes, update `PUBLIC` in Afterglow's `js/afterglow-api.js`.

## Going back

- Portfolio: in Vercel, open Deployments and promote the previous one.
- Afterglow: revert the merge commit and push.
- Backend: unpublish a workflow in n8n. The apps then say that search is resting and keep playing their own songs.
