# Security Analysis Report

**Date:** 2026-02-11
**Scope:** Full codebase review of code-cli-any-llm

## Summary

| Severity | Count |
|----------|-------|
| Critical | 4 |
| High     | 5 |
| Medium   | 4 |
| Low      | 2 |

---

## Critical Issues

### 1. Command Injection via Shell Spawning
**File:** `src/cli/upgrade-utils.ts:26-29`

```typescript
const child = spawn(command, {
  shell: true,
  stdio: 'inherit',
});
```

The `runUpgradeCommand()` function passes a string directly to `spawn()` with `shell: true`. If the `command` parameter ever contains user-controllable input, arbitrary shell commands can be executed.

**Recommendation:** Use argument arrays instead of shell strings, or strictly validate/sanitize the command input.

### 2. API Key Logged in Debug Output
**File:** `src/providers/openai/openai.provider.ts:110-116`

The first 20 characters of the API key are logged in debug mode. Full request bodies (which may contain sensitive user data) are also logged.

**Recommendation:** Never log any portion of API keys. Redact request bodies or use structured logging with sensitive field filtering.

### 3. Rate Limiting is Effectively Disabled
**File:** `src/config/performance.config.ts:19-21`

Default rate limit is **100,000,000 requests per 15 minutes** — this provides no protection against abuse or denial of service.

**Recommendation:** Set a reasonable default (e.g., 100-1000 requests/15min) and allow override via environment variable.

### 4. 4GB Request Body Limit
**File:** `src/config/performance.config.ts:13`

```typescript
maxRequestBodySize: '4gb' as const,
```

This allows extremely large payloads that can exhaust server memory.

**Recommendation:** Reduce to a reasonable limit (e.g., 10-50MB) unless there's a specific need for large payloads.

---

## High Issues

### 5. CORS Allows All Origins in Development
**File:** `src/config/cors.config.ts:19-22`

When `NODE_ENV === 'development'`, all origins are accepted. If this mode is accidentally active in a deployed environment, CSRF protection is bypassed.

**Recommendation:** Use an explicit allowlist even in development mode, or ensure NODE_ENV is never "development" in deployed environments.

### 6. Origin-less Requests Always Accepted
**File:** `src/config/cors.config.ts:14-17`

Requests without an `Origin` header are always allowed. While necessary for some tools (Postman, CLI), this weakens CORS protection since attackers can sometimes omit the Origin header.

**Recommendation:** Document this as an accepted risk or add alternative authentication for non-browser clients.

### 7. Inconsistent File Permissions on Sensitive Config Files
**Files:**
- `src/cli/cal-code.ts:191` — uses `mode: 0o600` (correct)
- `src/cli/cal-code.ts:1793` — no mode specified (insecure)
- `src/cli/cal-gateway.ts:1328` — no mode specified (insecure)

Settings files containing API keys and tokens may be world-readable when written without explicit `mode: 0o600`.

**Recommendation:** Always use `mode: 0o600` when writing files that contain credentials.

### 8. `dangerousDirectBrowserAccess` Defaults to `true`
**File:** `src/config/global-config.service.ts:350`

A flag named "dangerous" defaults to enabled. This suggests the developer recognized the risk but chose an unsafe default.

**Recommendation:** Default to `false` and require explicit opt-in.

### 9. Hardcoded OAuth Client ID
**File:** `src/providers/codex/codex.provider.ts:18`

```typescript
const CLIENT_ID = 'app_EMoamEEZ73f0CkXaXp7hrann';
```

Hardcoded credentials in source code can be extracted by anyone with repository access.

**Recommendation:** Move to environment variable or configuration file.

---

## Medium Issues

### 10. Auth Tokens Written Without Restrictive Permissions
**File:** `src/providers/codex/chatgpt-auth.manager.ts:183`

Auth tokens (idToken, accessToken, refreshToken) are written to disk without specifying file permissions.

**Recommendation:** Write with `mode: 0o600`.

### 11. No Input Validation on Custom Headers
**File:** `src/providers/claude-code/claude-code.provider.ts:35`

```typescript
extraHeaders?: Record<string, string>;
```

Arbitrary headers can be injected without validation.

**Recommendation:** Validate header names/values against an allowlist.

### 12. SSRF Risk via Configurable baseURL
**File:** Multiple providers

The `baseURL` for API requests is user-configurable. Without validation, it could point to internal services.

**Recommendation:** Validate baseURL against allowed domains or restrict to known provider endpoints.

### 13. Error Messages May Leak Internal Details
**File:** `src/filters/global-exception.filter.ts:58-60`

Stack traces are hidden in production, but error messages themselves may still reveal implementation details.

**Recommendation:** Sanitize error messages before returning to clients in production mode.

---

## Low Issues

### 14. Console.log Used Instead of Logger
**File:** `src/proxy.ts:307,313`

Using `console.log` bypasses the structured logging system, creating gaps in audit trails.

### 15. Subdomain Matching May Be Too Permissive
**File:** `src/config/cors.config.ts:30-36`

The wildcard subdomain check (`*.example.com`) uses `origin.endsWith(domain)`, which could match unintended domains (e.g., `evil-example.com` matches `*.example.com`).

**Recommendation:** Ensure the check validates the full subdomain boundary (e.g., check for a preceding dot).

---

## Overall Assessment

The application has a solid NestJS architecture with good separation of concerns. However, it needs security hardening before production use:

1. **Immediate action needed:** Fix command injection, API key logging, and rate limiting defaults
2. **Before deployment:** Address CORS configuration, file permissions, and request size limits
3. **Ongoing:** Implement proper input validation on all external-facing endpoints
