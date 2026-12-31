const axios = require("axios");

const REMOTE_COMMAND =
  "https://gitlab.com/shahadat-sahu/SHAHADAT-CHAT-BOT/-/raw/main/Script/commands/4k.js";

// After a failed fetch, wait this long before trying GitLab again.
// Without it, every /4k use (and previously every chat message)
// triggered a fresh request with a 30s timeout.
const RETRY_DELAY_MS = 5 * 60 * 1000;

let remoteCommand = null;
let loadingPromise = null;
let lastFailure = null;
let lastFailureAt = 0;

async function loadRemoteCommand() {
  if (remoteCommand) return remoteCommand;

  if (loadingPromise) return loadingPromise;

  if (lastFailure && Date.now() - lastFailureAt < RETRY_DELAY_MS) {
    throw lastFailure;
  }

  loadingPromise = (async () => {
    const { data } = await axios.get(REMOTE_COMMAND, {
      timeout: 30000,
      responseType: "text"
    });

    if (typeof data !== "string" || !data.includes("module.exports")) {
      throw new Error("Remote 4K command did not return JavaScript");
    }

    // The URL above points at this same loader stub. Compiling and
    // calling it would make run() load itself forever, so treating
    // a self-reference as a load failure is the safe behaviour.
    if (data.includes("REMOTE_COMMAND") || data.includes(REMOTE_COMMAND)) {
      throw new Error(
        "Remote 4K command is the same loader stub (self-reference)"
      );
    }

    const Module = module.constructor;
    const remoteModule = new Module(REMOTE_COMMAND, module);

    remoteModule.filename = REMOTE_COMMAND;
    remoteModule.paths = module.paths;

    remoteModule._compile(data, REMOTE_COMMAND);

    remoteCommand = remoteModule.exports;
    lastFailure = null;
    return remoteCommand;
  })().catch(err => {
    loadingPromise = null;
    lastFailure = err;
    lastFailureAt = Date.now();
    console.error("[4K Remote Loader] Failed to load remote command:", err.message);
    throw err;
  });

  return loadingPromise;
}

module.exports.config = {
  name: "4k",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "SHAHADAT SAHU",
  description: "Enhance image to 4K",
  commandCategory: "image",
  usages: "[reply image]",
  cooldowns: 5
};

// Intentionally NO module.exports.handleEvent here.
//
// handleCommandEvent() calls every registered handleEvent on EVERY
// message (see includes/listen.js). The old handleEvent tried to fetch
// the remote file for every single chat message and, when that fetch
// failed, replied "⚠️ Command load failed. Please try again later." —
// so the bot spammed that reply into the group on unrelated messages
// like "/" or "/offbot". A /4k command only needs run(), which only
// executes when a user explicitly invokes it.

module.exports.run = async function ({ api, event, args }) {
  try {
    const command = await loadRemoteCommand();

    if (!command || typeof command.run !== "function") {
      throw new Error("Remote command does not contain run()");
    }

    return command.run({
      api,
      event,
      args
    });
  } catch (error) {
    // Only reached when a user explicitly runs /4k, so a single
    // reply here is expected and not spam.
    return api.sendMessage(
      "⚠️ 4K command failed. Please try again later.",
      event.threadID,
      event.messageID
    );
  }
};
