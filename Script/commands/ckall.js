module.exports.config = {
  name: "ckall",
  aliases: ["checkall", "testall"],
  usePrefix: true,
  version: "1.0.0",
  hasPermssion: 2,
  credits: "SHAHADAT SAHU",
  description:
    "Run every command one by one in this thread and report which commands succeeded or failed",
  commandCategory: "System",
  usages: "[No args]",
  cooldowns: 5
};

// These would stop the check before it can finish, so they are not run:
// - ckall: running itself would start nested check runs forever.
// - restart: exits the bot process.
// - load: replaces the whole command registry while it is being checked.
const SKIP_COMMANDS = new Map([
  ["ckall", "self check skipped to avoid recursion"],
  ["restart", "would restart the bot"],
  ["load", "would reload all commands"]
]);

const COMMAND_TIMEOUT_MS = 10000;
const SEND_DRAIN_MS = 3000;
const SUMMARY_CHUNK_LENGTH = 3500;

let isCheckingAll = false;

function getPrefix(threadID) {
  const threadData = global.data && global.data.threadData;
  const threadSetting =
    (threadData && typeof threadData.get === "function"
      ? threadData.get(String(threadID)) ||
        threadData.get(threadID) ||
        threadData.get(parseInt(threadID))
      : null) || {};

  return String(
    threadSetting.PREFIX || (global.config && global.config.PREFIX) || "/"
  );
}

function withTimeout(value, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`timeout after ${ms}ms`));
    }, ms);

    Promise.resolve(value).then(
      result => {
        clearTimeout(timer);
        resolve(result);
      },
      error => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

async function drainPendingSends(pending) {
  if (!pending.length) return;

  let timer = null;
  const timeout = new Promise(resolve => {
    timer = setTimeout(resolve, SEND_DRAIN_MS);
  });

  await Promise.race([Promise.allSettled(pending.slice()), timeout]);
  clearTimeout(timer);
}

async function safeSend(apiRef, threadID, text) {
  try {
    const result = apiRef.sendMessage(text, threadID);
    if (result && typeof result.then === "function") {
      await result.catch(() => {});
    }
    return result;
  } catch {
    return undefined;
  }
}

function errorText(error) {
  if (!error) return "Unknown error";

  const text = String(error.message || error)
    .split("\n")[0]
    .trim();

  return text ? text.slice(0, 200) : "Unknown error";
}

function getRunFunction(command) {
  if (command && typeof command.run === "function") return command.run;
  if (typeof command === "function") return command;
  return null;
}

function buildGetText(command) {
  const language = (global.config && global.config.language) || "en";
  const languages =
    command && command.languages && typeof command.languages === "object"
      ? command.languages
      : null;
  const langData = languages
    ? languages[language] || languages.en || null
    : null;

  if (!langData || typeof langData !== "object") return () => "";

  return (...values) => {
    let text = langData[values[0]] || "";
    for (let i = values.length - 1; i > 0; i--) {
      text = text.replace(new RegExp("%" + i, "g"), values[i]);
    }
    return text;
  };
}

function createApiWrapper(apiRef, tracker) {
  if (
    !apiRef ||
    (typeof apiRef !== "object" && typeof apiRef !== "function") ||
    typeof apiRef.sendMessage !== "function"
  ) {
    return apiRef;
  }

  const wrappedApi = Object.create(apiRef);
  wrappedApi.sendMessage = function (...sendArgs) {
    tracker.count += 1;

    const result = apiRef.sendMessage(...sendArgs);

    if (result && typeof result.then === "function") {
      tracker.pending.push(Promise.resolve(result).catch(() => {}));
    }

    return result;
  };

  return wrappedApi;
}

function getCommandEntries(commandsArg) {
  const registry =
    commandsArg || (global.client && global.client.commands);

  if (!registry) return null;

  if (typeof registry.entries === "function") {
    try {
      return Array.from(registry.entries());
    } catch {
      return null;
    }
  }

  if (Array.isArray(registry)) {
    const entries = [];
    for (const item of registry) {
      if (Array.isArray(item)) {
        entries.push([item[0], item[1]]);
      } else if (item && item.config && item.config.name) {
        entries.push([item.config.name, item]);
      }
    }
    return entries;
  }

  if (typeof registry === "object") return Object.entries(registry);

  return null;
}

async function sendSummary(apiRef, threadID, lines) {
  let chunk = "";

  const flush = async () => {
    if (!chunk) return;
    const text = chunk;
    chunk = "";
    await safeSend(apiRef, threadID, text);
  };

  for (const line of lines) {
    const piece = chunk ? chunk + "\n" + line : line;
    if (piece.length > SUMMARY_CHUNK_LENGTH && chunk) {
      await flush();
      chunk = line;
    } else {
      chunk = piece;
    }
  }

  await flush();
}

module.exports.run = async function ({
  api,
  event,
  args,
  models,
  Users,
  Threads,
  Currencies,
  permssion,
  commands: commandsArg
}) {
  const threadID = event && event.threadID;
  const rootApi = api || (global.client && global.client.api);

  if (
    !threadID ||
    !rootApi ||
    typeof rootApi.sendMessage !== "function"
  ) {
    return;
  }

  if (isCheckingAll) {
    return safeSend(
      rootApi,
      threadID,
      "⚠️ ckall is already running. Please wait for it to finish."
    );
  }

  const entries = getCommandEntries(commandsArg);

  if (!entries) {
    return safeSend(
      rootApi,
      threadID,
      "❌ Command list not found. No commands were checked."
    );
  }

  const prefix = getPrefix(threadID);
  const startedAt = Date.now();
  const ok = [];
  const failed = [];
  const skipped = [];

  isCheckingAll = true;

  try {
    for (let index = 0; index < entries.length; index++) {
      const [rawName, command] = entries[index];
      const key = String(rawName || "").trim();
      const configName = String(
        (command && command.config && command.config.name) || ""
      ).trim();
      const invocationName = key || configName;

      if (!invocationName) {
        skipped.push("(empty) — empty command name");
        continue;
      }

      const skipReason =
        SKIP_COMMANDS.get(invocationName.toLowerCase()) ||
        SKIP_COMMANDS.get(configName.toLowerCase());

      if (skipReason) {
        skipped.push(`${invocationName} — ${skipReason}`);
        continue;
      }

      await safeSend(
        rootApi,
        threadID,
        `🔍 [${index + 1}/${entries.length}] Testing ${prefix}${invocationName}`
      );

      const tracker = { count: 0, pending: [] };
      const wrappedApi = createApiWrapper(rootApi, tracker);

      const testEvent = Object.assign({}, event, {
        body: `${prefix}${invocationName}`,
        timestamp: Date.now(),
        messageReply: undefined,
        mentions: {},
        attachments: []
      });

      try {
        const runFunction = getRunFunction(command);
        if (typeof runFunction !== "function") {
          throw new Error("run function not found");
        }

        const runPromise = (async () =>
          runFunction({
            api: wrappedApi,
            event: testEvent,
            args: [],
            models,
            Users,
            Threads,
            Currencies,
            permssion,
            getText: buildGetText(command),
            commandName: configName || invocationName,
            usedName: invocationName
          }))();

        await withTimeout(runPromise, COMMAND_TIMEOUT_MS);
        await drainPendingSends(tracker.pending);

        ok.push(invocationName);

        if (tracker.count === 0) {
          await safeSend(
            rootApi,
            threadID,
            `⚠️ ${prefix}${invocationName} finished with no output.`
          );
        }
      } catch (error) {
        await drainPendingSends(tracker.pending);

        const message = errorText(error);
        failed.push({ name: invocationName, error: message });

        await safeSend(
          rootApi,
          threadID,
          `❌ ${prefix}${invocationName} error: ${message}`
        );
      }
    }

    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);

    const lines = [
      "╭━━━━━━━━━━━━━━━━╮",
      "┃ 🧪 𝐂𝐊𝐀𝐋𝐋 𝐑𝐄𝐒𝐔𝐋𝐓",
      "┣━━━━━━━━━━━━━━━━┫",
      `┃ 📦 Total: ${entries.length}`,
      `┃ ✅ OK / Success: ${ok.length}`,
      `┃ ❌ Error / Failed: ${failed.length}`,
      `┃ ⏭️ Skipped: ${skipped.length}`,
      `┃ ⏱️ Time: ${elapsed}s`,
      "┣━━━━━━━━━━━━━━━━┫",
      `┃ ✅ 𝐎𝐊 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 (${ok.length}):`,
      ...(ok.length
        ? ok.map(name => `┃ ${prefix}${name}`)
        : ["┃ None"]),
      "┣━━━━━━━━━━━━━━━━┫",
      `┃ ❌ 𝐄𝐑𝐑𝐎𝐑 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 (${failed.length}):`,
      ...(failed.length
        ? failed.map(
            item => `┃ ${prefix}${item.name} — ${item.error}`
          )
        : ["┃ None"]),
      "┣━━━━━━━━━━━━━━━━┫",
      `┃ ⏭️ 𝐒𝐤𝐢𝐩𝐩𝐞𝐝 (${skipped.length}):`,
      ...(skipped.length ? skipped.map(item => `┃ ${item}`) : ["┃ None"]),
      "╰━━━━━━━━━━━━━━━━╯"
    ];

    await sendSummary(rootApi, threadID, lines);
  } finally {
    isCheckingAll = false;
  }
};
