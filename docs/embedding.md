# Embedding YouTube Shorts Automation in Aurora

The `/embed` route renders the existing Automation Queue without the sidebar,
trial banner, or AI assistant.

## Required deployment configuration

Set the same exact Aurora Global production origin in both environments:

```text
AURORA_EMBED_ALLOWED_ORIGINS=https://aurora.example.com
VITE_AURORA_EMBED_ALLOWED_ORIGINS=https://aurora.example.com
```

The server value sets the `/embed` `Content-Security-Policy` `frame-ancestors`
directive. The Vite value limits ready and resize messages to the configured
parent. Do not use a wildcard or put access tokens in the iframe URL.

The Shorts panel retains Replit Auth and its existing subscription check. If a
user has no child-app session, it opens the child sign-in or subscription page
in a top-level tab instead of attempting OIDC inside an iframe.

When `AURORA_EMBED_ALLOWED_ORIGINS` is set, the session cookie switches to
`SameSite=None; Secure` so an already authenticated session can be sent to the
allowed Aurora iframe. Without that configured allow-list, it stays first-party
(`SameSite=Lax`).