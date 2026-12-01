# HajiMink

[简体中文](README.md)

![Browsing a sample conversation, searching sessions and opening model settings](docs/diagrams/workspace-demo.gif)

Captured from the browser workspace on Windows using fixture conversations.

HajiMink is a desktop workspace and private browser gateway for existing Codex sessions. Open a project, follow live output, or continue a conversation from another device. Your Codex desktop app still controls execution and approvals.

## Get started

1. Download the Windows x64 ZIP from [GitHub Releases](https://github.com/yc5991/HajiMink/releases/latest).
2. Extract it, run `HajiMink.exe`, and start the local gateway in Settings.
3. For remote use, configure an HTTPS tunnel that supports WebSockets, then set up password, passkey, or Cloudflare Access authentication. Start in local mode for a first run on your computer.

The Windows executable is unsigned. Codex desktop compatibility varies by version. The DSH entry is a placeholder for a future integration.

## Architecture and development

![Browser and Electron desktop shell connect to the HajiMink gateway, which connects to Codex Desktop](docs/diagrams/architecture.svg)

Use Node.js 24 or newer. Run `npm ci`, `npm test`, and `npm run build` from the repository root. For deeper setup and coverage, see the [architecture notes](docs/ARCHITECTURE.md) and [verification history](VERIFICATION.md).

Windows release candidates are built from version tags. The workflow runs tests and checks the packaged files before attaching the installer, ZIP, and checksums to a draft release.

[MIT license](LICENSE)
