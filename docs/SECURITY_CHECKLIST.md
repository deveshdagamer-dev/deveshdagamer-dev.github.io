# Security Checklist

This checklist is for the static public academic portfolio at `deveshbinwal.com`.

## Deployment

- Keep GitHub Pages HTTPS enabled.
- Keep DNS records correctly pointed at the approved GitHub Pages target.
- Keep `sitemap.xml`, `robots.txt`, and `.well-known/security.txt` deployed with the public site.
- If any API key, token, password, webhook URL, or private key was ever committed, revoke or rotate it in the provider dashboard. Deleting it from the current file is not enough.

## Static Site Scope

- Authentication is not applicable while the site has no login, user accounts, payments, private dashboards for users, or database.
- IDOR checks are not applicable while there is no user-specific data layer, profile ownership model, API, or database.
- Do not add fake backend, session, password, or database logic for this static portfolio.

## Cloudflare-Ready Controls

- Cloudflare can be added later for WAF, bot protection, rate limiting, response headers, and caching.
- After DNS migration, enable the Cloudflare proxy for the production hostname.
- Enable basic bot protection.
- Add rate limiting for suspicious repeated requests.
- Rate limiting is mainly useful if there are forms, APIs, login, generation tools, or repeated suspicious requests.
- Do not rate-limit verified search crawlers aggressively because it can affect SEO.
- Protect internal dashboard and tool paths such as `/tools/`, `/reports/`, and `/docs/`.
- Cache static assets aggressively while keeping HTML cache behavior conservative.

## Contact And Forms

- The current contact form is static and uses `mailto:`.
- Frontend validation should remain in place for name length, email format, message length, and script-like input.
- If a third-party form service is added later, real spam filtering and rate limiting must be configured in that service or through Cloudflare.

## Before every publication

- Only files named in `tools/security/release-files.txt` are published. Review new files for private content and photo metadata before adding them. Keep drafts and backups outside Git.
- Run `node tools/security/validate-static-security.mjs`, `python tools/security/assemble.py` and `pnpm audit`.
- Install Gitleaks from its official, checksum-verified release. Run `gitleaks git --pre-commit --staged --redact=100` before committing and `gitleaks git --log-opts=--all --redact=100` before pushing. Local Git hooks are per checkout and are not transferred by cloning the repository.
- The Pages job depends on both the release check and Gitleaks. The weekly review has read-only access. The old Hugo template workflows are archived, not active.
- The HTML policy allows only local scripts, styles, fonts and media. A single image endpoint counts views. Check that external requests contain no visitor input. Recheck the Contact privacy notice when this changes.
- GitHub Pages does not use the optional `_headers` template. Frame protection must be delivered in an HTTP response header on a compatible host.
- Require branch checks in GitHub settings, verify the domain, and enable push protection where available. A public push is visible before a workflow runs.
- Rotate any exposed credential immediately. Never paste scanner findings containing values into an issue or a log.
- Keep a separate backup. To restore, rebuild a known-good version in a private location, review the release list and privacy controls, and apply the corrected files in a new commit. Do not redeploy withdrawn documents.
