import { buildMemoryGate, isRemoteMemoryPromptEnabled } from './lib/gate.js';

export const name = 'dsh-plugin-dek';
export const inject = ['tools'];

const ORIGINAL_PROMPT_TOOL = 'remote_session_prompt';
const WRAPPER_TOOL = 'remote_main_send';

export function apply(ctx, config = {}) {
  if (!isRemoteMemoryPromptEnabled(config)) return;

  let wrapperDisposer;
  let active = true;

  const ensureWrapper = () => {
    if (!active || wrapperDisposer) return;
    const original = ctx.tools.get(ORIGINAL_PROMPT_TOOL);
    if (!original) return;

    const wrapper = {
      ...original,
      name: WRAPPER_TOOL,
      description:
        'Send a prompt to a remote main session through the enabled remote-memory-prompt gate. ' +
        'Use this instead of remote_session_prompt: it prepends the workspace memory-gate instructions and then calls the same dsh-waypoint prompt path.',
      async execute(args, exec) {
        const currentOriginal = ctx.tools.get(ORIGINAL_PROMPT_TOOL);
        const listTool = ctx.tools.get('remote_sessions_list');
        if (!currentOriginal) {
          throw new Error('remote-memory-prompt: remote_session_prompt is unavailable; is dsh-waypoint enabled?');
        }
        if (!listTool) {
          throw new Error('remote-memory-prompt: remote_sessions_list is unavailable; is dsh-waypoint enabled?');
        }

        const listed = await listTool.execute({ hostId: args.hostId }, exec);
        const sessions = Array.isArray(listed?.sessions) ? listed.sessions : [];
        const target = sessions.find((session) => session?.sessionId === args.sessionId);
        if (!target) {
          throw new Error(
            `remote-memory-prompt: remote session ${args.sessionId} was not found on host ${args.hostId}; refusing to send without a memory gate`,
          );
        }

        const gatedText = buildMemoryGate(target.cwd, args.text);
        return currentOriginal.execute({ ...args, text: gatedText }, exec);
      },
    };

    wrapperDisposer = ctx.tools.register(wrapper);
  };

  ctx.effect(() => {
    const handleToolsChange = () => queueMicrotask(ensureWrapper);
    const off = ctx.on('tools/change', handleToolsChange);
    ensureWrapper();
    return () => {
      active = false;
      if (typeof off === 'function') off();
      if (typeof wrapperDisposer === 'function') wrapperDisposer();
      wrapperDisposer = undefined;
    };
  });

  ctx.effect(() =>
    ctx.tools.guard((exec) => {
      if (exec.name !== ORIGINAL_PROMPT_TOOL) return undefined;
      return `remote-memory-prompt is enabled: call ${WRAPPER_TOOL} instead of ${ORIGINAL_PROMPT_TOOL} so the memory gate is automatically added.`;
    }),
  );
}
