"use strict";

// v4 health check: syntax, config sanity, duplicate commands, dependency census.
// Hard problems fail with exit code 1; missing local runtime files are warnings.
// Run: npm run check   (also wired as npm test and used by GitHub Actions CI)

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { builtinModules } = require("module");

const ROOT = path.join(__dirname, "..");
let failures = 0;
let warnings = 0;

function fail(message) {
  failures += 1;
  console.log("FAIL  " + message);
}

function warn(message) {
  warnings += 1;
  console.log("WARN  " + message);
}

function ok(message) {
  console.log("OK    " + message);
}

function walk(dir, out) {
  const result = out || [];
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, result);
    else if (entry.name.endsWith(".js")) result.push(full);
  }
  return result;
}

// 1) Syntax check every JS file that ships with the bot.
const files = [
  ...walk(path.join(ROOT, "Script")),
  ...walk(path.join(ROOT, "utils")),
  ...walk(path.join(ROOT, "includes")),
  ...walk(path.join(ROOT, "scripts")),
  path.join(ROOT, "Main.js"),
  path.join(ROOT, "Sahu.js")
].filter(function (file) {
  return fs.existsSync(file);
});

let syntaxPassed = 0;
for (const file of files) {
  try {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
    syntaxPassed += 1;
  } catch (error) {
    const detail = String(error.stderr || error.message).split("\n")[0];
    fail("syntax: " + path.relative(ROOT, file) + " :: " + detail);
  }
}
ok("syntax check passed for " + syntaxPassed + "/" + files.length + " files");

// 2) config.json sanity (values are never printed).
let config = null;
try {
  config = JSON.parse(
    fs.readFileSync(path.join(ROOT, "config.json"), "utf8")
  );
  ok("config.json is valid JSON");
} catch (error) {
  fail("config.json is not valid JSON: " + error.message);
}

if (config) {
  const requiredKeys = ["BOTNAME", "PREFIX", "ADMINBOT", "DEVELOPER", "APPSTATEPATH"];
  for (const key of requiredKeys) {
    if (!(key in config)) fail("config.json is missing required key: " + key);
  }
  if (!Array.isArray(config.ADMINBOT)) {
    fail("config.json ADMINBOT must be an array");
  }
  if (!Array.isArray(config.DEVELOPER)) {
    fail("config.json DEVELOPER must be an array");
  }
  if (typeof config.BOTNAME !== "string" || !config.BOTNAME.trim()) {
    fail("config.json BOTNAME must be a non-empty string");
  }
  if (typeof config.PREFIX !== "string") {
    fail("config.json PREFIX must be a string");
  }

  const appstateRel = config.APPSTATEPATH || "appstate.json";
  const appstatePath = path.join(ROOT, appstateRel);
  if (!fs.existsSync(appstatePath)) {
    warn(
      appstateRel +
        " not found - copy appstate.example.json to " +
        appstateRel +
        " and fill in your Facebook cookies before npm start"
    );
  } else {
    try {
      JSON.parse(fs.readFileSync(appstatePath, "utf8"));
    } catch (error) {
      warn(
        appstateRel +
          " is not valid JSON yet - replace it using appstate.example.json as a template"
      );
    }
  }
}

// 3) Duplicate command names / aliases (static scan of command headers).
const commandDir = path.join(ROOT, "Script", "commands");
const commandNames = new Map();
const commandAliases = new Map();

for (const fileName of fs
  .readdirSync(commandDir)
  .filter(function (name) {
    return name.endsWith(".js");
  })) {
  const source = fs.readFileSync(path.join(commandDir, fileName), "utf8");
  const runIndex = source.indexOf("module.exports.run");
  const header =
    runIndex > 0 ? source.slice(0, runIndex) : source.slice(0, 4000);

  const nameMatch = header.match(/\bname\s*:\s*["']([^"']+)["']/);
  if (nameMatch) {
    const key = nameMatch[1].toLowerCase();
    if (commandNames.has(key)) {
      fail(
        'duplicate command name "' +
          nameMatch[1] +
          '" in ' +
          fileName +
          " and " +
          commandNames.get(key)
      );
    } else {
      commandNames.set(key, fileName);
    }
  }

  const aliasMatch = header.match(/\baliases\s*:\s*\[([^\]]*)\]/);
  if (aliasMatch) {
    for (const alias of aliasMatch[1].matchAll(/["']([^"']+)["']/g)) {
      const key = alias[1].toLowerCase();
      if (commandAliases.has(key)) {
        fail(
          'duplicate alias "' +
            alias[1] +
            '" in ' +
            fileName +
            " and " +
            commandAliases.get(key)
        );
      } else {
        commandAliases.set(key, fileName);
      }
    }
  }
}
ok("command scan complete: " + commandNames.size + " command names registered");

// 4) Dependency census: every bare require() in readable code must be
//    a Node builtin or a package listed in package.json.
const pkg = JSON.parse(
  fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
);
const declared = new Set(Object.keys(pkg.dependencies || {}));
const builtins = new Set(
  builtinModules.flatMap(function (name) {
    return [name, name.replace(/^node:/, "")];
  })
);
const usedDeps = new Set();
const requirePattern = /require\(\s*["']([^"']+)["']\s*\)/g;

for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  let match;
  while ((match = requirePattern.exec(source)) !== null) {
    const id = match[1];
    if (id.startsWith(".") || id.startsWith("/") || id.startsWith("node:")) {
      continue;
    }
    if (builtins.has(id)) continue;
    const base = id.startsWith("@")
      ? id.split("/").slice(0, 2).join("/")
      : id.split("/")[0];
    if (builtins.has(base)) continue;
    usedDeps.add(base);
    if (!declared.has(base)) {
      fail(
        'missing dependency "' +
          base +
          '" required by ' +
          path.relative(ROOT, file)
      );
    }
  }
}

// Main.js is obfuscated, so its require() calls are not literal. Its plain
// string table still names some packages; count those as used to avoid noise.
const mainPath = path.join(ROOT, "Main.js");
if (fs.existsSync(mainPath)) {
  const mainSource = fs.readFileSync(mainPath, "utf8");
  for (const dep of declared) {
    if (mainSource.includes('"' + dep + '"')) usedDeps.add(dep);
  }
}

for (const dep of declared) {
  if (!usedDeps.has(dep)) {
    warn(
      'dependency "' +
        dep +
        '" has no literal require() in readable code (may be loaded by obfuscated Main.js)'
    );
  }
}

console.log(
  "\nResult: " + failures + " failure(s), " + warnings + " warning(s)"
);
process.exit(failures > 0 ? 1 : 0);
