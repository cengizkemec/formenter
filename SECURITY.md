# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.x | Yes |

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

Use GitHub's private vulnerability reporting:

<https://github.com/cengizkemec/formenter/security/advisories/new>

Include:

- the affected version and Firefox version,
- a minimal reproduction (a local HTML page is ideal),
- the impact you believe it has,
- any suggested fix.

You can expect an acknowledgement within a few days. Please give a reasonable amount of time for a fix before publishing details.

## Scope

Formenter has no backend and makes no network requests. In scope are issues such as:

- script injection into the extension's shadow-root UI,
- unintended disclosure of profile or clipboard data to a web page,
- bypassing the extension's UI isolation,
- unsafe handling of Firefox Sync data,
- permission misuse.

Issues in Firefox itself or in Mozilla Add-ons should be reported to Mozilla.
