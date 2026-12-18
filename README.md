# dsh-plugin-dek

Local-side companion plugin for DeepSeek Harness (`dsh`), authored by dek.

## Features

### remote-memory-prompt (optional, default off)

The feature is designed for use beside `dsh-waypoint`. It makes a local agent's message to a remote main session carry a memory-reading gate automatically, without installing any plugin on the remote host.

When enabled:

- registers `remote_main_send` as the supported way to send a prompt to a remote main session;
- resolves the target remote session's `cwd` through `remote_sessions_list`;
- prepends a gate that points to `<cwd>/AGENTS.md`, `<cwd>/.agent/general/README.md`, and the task's session plan/state when present;
- asks the remote main to reread on compaction/restart, before phase changes or risky actions, and before the final report;
- blocks a direct call to raw `remote_session_prompt` with a message telling the caller to use `remote_main_send`;
- refuses to send if it cannot resolve the remote workspace, rather than silently sending a prompt without the gate.

The remote-side files remain the source of truth. This is a prompt-level gate, not a remote enforcement plugin; a remote agent can still skip required reading. No timer is included in v0.1.0.

## Enable

Install the local bundle in the DSH profile, then override its row in the profile's `cordis.patch.yml`:

```yaml
- id: dsh-plugin-dek
  name: dsh-plugin-dek
  config:
    remoteMemoryPrompt: true
```

The bundle's default is `false`. Set it back to `false` (or remove the override and reload the plugin) to return to raw `remote_session_prompt` without a guard or wrapper.

`remote-memory-prompt` targets the `dsh-waypoint` tool layout used by this workspace: `remote_session_prompt`, `remote_sessions_list`, and a remote session with a POSIX `cwd`. It does not install or change anything on the remote host.

## Development

The feature implementation is in `index.js` and `lib/gate.js`. Run:

```powershell
npm test
```

## License

MIT
