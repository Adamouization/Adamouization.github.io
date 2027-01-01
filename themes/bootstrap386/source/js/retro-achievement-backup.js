import {
  storageKey as arcadeRecordsKey, parseRecords, validBackupRecords, mergeRecords,
  withUnsavedRecords, backupRecords, clearUnsavedRecords
} from "./retro-arcade-records.js";

(function () {
  "use strict";

  const controls = document.getElementById("achievement-backup-controls");
  if (!controls) return;

  const format = "retro-achievement-backup";
  const version = 2;
  const maxFileSize = 64 * 1024;
  const maxPostPaths = 5;
  const maxCommandCount = 1_000_000_000;
  const otterEditionKey = "retro-otter-unlocked";
  const keys = {
    otter: "retro-otter-achievements",
    terminal: "retro-terminal-badges",
    arcade: "retro-arcade-achievements",
    arcadeII: "retro-arcade-achievements-ii"
  };

  // These are the progress IDs persisted by the trackers, not display labels.
  const otterChallenges = ["peek", "sleep", "cycle", "secret", "read", "display", "festive",
    "archive", "lost-found", "catch"];
  const terminalChallenges = ["launch", "help", "directory", "reader", "commands", "color",
    "random", "pet", "count", "format"];
  const displays = ["dos", "green", "amber", "c64", "mac", "absurd-city", "otter"];
  // Only command names count; command arguments, history and filenames do not belong in a backup.
  const commands = ["HELP", "DIR", "CD", "TREE", "TYPE", "MORE", "READ", "OPEN", "DOWNLOAD", "CLEAR",
    "CLS", "RESTART", "ECHO", "DATE", "TIME", "VER", "HISTORY", "EXIT", "ABOUT", "ARCHIVE", "CATEGORIES",
    "TAGS", "GAMES", "LATEST", "RANDOM", "SEARCH", "RECENT", "STATS", "LINKS", "RSS", "COLOR", "SETTINGS",
    "ACHIEVEMENTS", "OTTER", "SYSINFO", "FULLSCREEN", "RUN", "PET", "FORMAT", "HACK", "WIN", "COFFEE",
    "FORTUNE", "42", "SUDO", "DOOM", "SECRET", "NEOFETCH"];
  const arcadeBadges = ["visit", "first-bite", "hungry-snake", "bomb-disposal", "speed-deminer",
    "first-blood", "perfect-game", "training-wheels", "tour-de-london", "iron-otter"];
  const originalGames = ["snake", "mines", "pong", "otter"];
  const extendedGames = ["sudoku", "bricks", "blocks", "sol", "chess", "adventure", "invaders", "type",
    "2048", "memory", "fish", "bonk", "maze"];

  const ids = allowed => ({ limit: allowed.length, valid: value => allowed.includes(value) });
  const commandCount = value => Number.isSafeInteger(value) && value >= 0 && value <= maxCommandCount;
  const schema = {
    otter: { earned: ids([...otterChallenges, "legend"]), posts: { limit: maxPostPaths, valid: postPath },
      displays: ids(displays) },
    terminal: { earned: ids([...terminalChallenges, "master"]), used: ids(commands), count: commandCount },
    arcade: { earned: ids(arcadeBadges), started: ids(originalGames) },
    arcadeII: { earned: ids(extendedGames) }
  };

  function postPath(path) {
    if (typeof path !== "string" || path.length > 1024 || !/^\/[^/]/.test(path) ||
        path.endsWith("/") || path.endsWith("/index.html") || /[\\?#]/.test(path)) return false;
    try {
      // Require the canonical, origin-relative pathname saved by the Otter tracker.
      if (new URL(path, "https://backup.invalid").pathname !== path) return false;
      return path.slice(1).split("/").every(segment => {
        const decoded = decodeURIComponent(segment);
        return decoded && !/[/\\\p{Cc}]/u.test(decoded);
      });
    } catch {
      return false;
    }
  }

  function hasFields(record, fields) {
    return record !== null && typeof record === "object" && !Array.isArray(record) &&
      Object.keys(record).length === fields.length &&
      fields.every(field => Object.hasOwn(record, field));
  }

  function validProgress(progress) {
    if (!hasFields(progress, [...Object.keys(schema), "otterEdition"]) ||
        typeof progress.otterEdition !== "boolean") return false;
    return Object.entries(schema).every(([group, fields]) => {
      const record = progress[group];
      return hasFields(record, Object.keys(fields)) && Object.entries(fields).every(([field, rule]) => {
        const value = record[field];
        if (typeof rule === "function") return rule(value);
        return Array.isArray(value) && value.length <= rule.limit && value.every(rule.valid);
      });
    });
  }

  function validTimestamp(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
    const time = new Date(value);
    return Number.isFinite(time.getTime()) && time.toISOString() === value;
  }

  function readBackup(text) {
    let backup;
    try {
      backup = JSON.parse(text);
    } catch {
      throw new Error("Choose a valid achievement backup JSON file.");
    }
    if (backup?.format === format && backup.version !== 1 && backup.version !== version) {
      throw new Error("This achievement backup version is not supported.");
    }
    const fields = ["format", "version", "progress"];
    if (backup && Object.hasOwn(backup, "exportedAt")) fields.push("exportedAt");
    if (backup?.version === version) fields.push("arcadeRecords");
    if (!hasFields(backup, fields) || backup.format !== format ||
        (fields.includes("exportedAt") && !validTimestamp(backup.exportedAt)) || !validProgress(backup.progress)) {
      throw new Error("This file does not contain valid achievement progress.");
    }
    if (backup.version === version && !validBackupRecords(backup.arcadeRecords)) {
      throw new Error("This file does not contain valid Arcade records.");
    }
    return backup;
  }

  function snapshot(storage, includesRecords) {
    const storageKeys = [...Object.values(keys), otterEditionKey];
    if (includesRecords) storageKeys.push(arcadeRecordsKey);
    return new Map(storageKeys.map(key => [key, storage.getItem(key)]));
  }

  function readLocal(saved) {
    const progress = { otterEdition: saved.get(otterEditionKey) === "1" };
    for (const [group, fields] of Object.entries(schema)) {
      let record;
      try {
        record = JSON.parse(saved.get(keys[group]));
      } catch {
        // A corrupt local record does not prevent recovery from a backup.
      }
      progress[group] = {};
      for (const [field, rule] of Object.entries(fields)) {
        const value = record?.[field];
        if (typeof rule === "function") {
          progress[group][field] = rule(value) ? value : 0;
        } else {
          const values = Array.isArray(value) ? value.filter(rule.valid) : [];
          progress[group][field] = [...new Set(values)].slice(0, rule.limit);
        }
      }
    }
    return progress;
  }

  function mergeProgress(current, incoming) {
    const merged = { otterEdition: current.otterEdition || incoming.otterEdition };
    for (const [group, fields] of Object.entries(schema)) {
      merged[group] = {};
      for (const [field, rule] of Object.entries(fields)) {
        const local = current[group][field];
        const imported = incoming[group][field];
        // The tracker stores at most five qualifying post paths. Keep existing
        // ones first and add only as many new ones as count toward Bookworm.
        merged[group][field] = typeof rule === "function"
          ? Math.max(local, imported)
          : [...new Set([...local, ...imported])].slice(0, rule.limit);
      }
    }

    const { otter, terminal } = merged;
    const otterEarned = new Set(otter.earned);
    merged.otterEdition ||= otterEarned.has("secret");
    if (merged.otterEdition) otterEarned.add("secret");
    if (otter.posts.length === maxPostPaths) otterEarned.add("read");
    if (otter.displays.length === displays.length) otterEarned.add("display");
    else otterEarned.delete("display");
    if (otterChallenges.every(id => otterEarned.has(id))) otterEarned.add("legend");
    otter.earned = [...otterEarned];

    const terminalEarned = new Set(terminal.earned);
    if (terminal.used.length >= 15) terminalEarned.add("commands");
    if (terminal.count >= 100) terminalEarned.add("count");
    if (terminalChallenges.every(id => terminalEarned.has(id))) terminalEarned.add("master");
    terminal.earned = [...terminalEarned];
    // Arcade finales are never serialized; the Arcade trackers derive them
    // from their achievement and started-game sets on restore.
    return merged;
  }

  function writeProgress({ progress, arcadeRecords }) {
    let storage;
    let saved;
    try {
      storage = window.localStorage;
      saved = snapshot(storage, Boolean(arcadeRecords));
    } catch {
      throw new Error("Could not read your current progress. Check that browser storage is available.");
    }
    const current = readLocal(saved);
    const next = mergeProgress(current, progress);
    const changes = [];
    for (const [group, key] of Object.entries(keys)) {
      const value = JSON.stringify(next[group]);
      if (value !== JSON.stringify(current[group])) changes.push({ key, value });
    }
    if (next.otterEdition && !current.otterEdition) changes.push({ key: otterEditionKey, value: "1" });
    if (arcadeRecords) {
      const currentRecords = parseRecords(saved.get(arcadeRecordsKey));
      const mergedRecords = mergeRecords(withUnsavedRecords(currentRecords), arcadeRecords);
      const value = JSON.stringify(mergedRecords);
      if (value !== JSON.stringify(currentRecords)) changes.push({ key: arcadeRecordsKey, value });
    }

    const written = [];
    try {
      for (const change of changes) {
        storage.setItem(change.key, change.value);
        written.push(change);
      }
    } catch {
      let restored = true;
      for (const { key } of written.reverse()) {
        const previous = saved.get(key);
        try {
          if (previous === null) storage.removeItem(key);
          else storage.setItem(key, previous);
        } catch {
          restored = false;
        }
      }
      throw new Error(restored
        ? "Could not save the backup. Your existing progress was kept."
        : "Could not save or fully restore progress. Keep your backup and check browser storage before retrying.");
    }

    if (arcadeRecords) clearUnsavedRecords();

    // Browsers deliver real storage events only to other documents. Sync this
    // page through the same restore handlers after all writes have succeeded.
    for (const { key, value } of changes) {
      window.dispatchEvent(new StorageEvent("storage", {
        key, oldValue: saved.get(key), newValue: value, storageArea: storage, url: window.location.href
      }));
    }
    return changes.length > 0;
  }

  function button(label) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    return element;
  }

  function downloadName(date) {
    const pad = value => String(value).padStart(2, "0");
    const year = String(date.getFullYear()).padStart(4, "0");
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    return `achievements-${year}-${month}-${day}-${hours}${minutes}.json`;
  }

  const exportButton = button("Export JSON");
  const importButton = button("Import JSON");
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".json,application/json";
  fileInput.hidden = true;
  const actions = document.createElement("div");
  actions.className = "retro-achievement-backup-actions";
  actions.append(exportButton, importButton, fileInput);
  const status = document.createElement("p");
  status.className = "retro-achievement-backup-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  const description = document.createElement("p");
  description.textContent = "Back up or restore achievements and Arcade bests and wins.";
  controls.replaceChildren(description, actions, status);

  exportButton.addEventListener("click", function () {
    try {
      const saved = snapshot(window.localStorage, true);
      const progress = readLocal(saved);
      const arcadeRecords = backupRecords(withUnsavedRecords(parseRecords(saved.get(arcadeRecordsKey))));
      const now = new Date();
      const text = JSON.stringify({ format, version, exportedAt: now.toISOString(), progress, arcadeRecords }, null, 2);
      const url = URL.createObjectURL(new Blob([`${text}\n`], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = downloadName(now);
      link.hidden = true;
      controls.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      status.textContent = "Achievements and Arcade records downloaded.";
    } catch {
      status.textContent = "Could not export progress. Check that browser storage is available.";
    }
  });

  let importing = false;
  importButton.addEventListener("click", function () {
    if (!importing) fileInput.click();
  });
  fileInput.addEventListener("change", async function () {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file || importing) return;
    if (file.size > maxFileSize) {
      status.textContent = "Achievement backups must be 64 KB or smaller.";
      return;
    }

    importing = true;
    importButton.setAttribute("aria-disabled", "true");
    status.textContent = "Reading achievement backup…";
    try {
      let text;
      try {
        text = await file.text();
      } catch {
        throw new Error("Could not read the achievement backup file.");
      }
      const backup = readBackup(text);
      const changed = writeProgress(backup);
      const contents = backup.arcadeRecords ? "achievements and Arcade records" : "achievement progress";
      status.textContent = changed ? `Backup merged: ${contents}.` : `No new ${contents} to import.`;
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Could not import achievement progress.";
    } finally {
      importing = false;
      importButton.removeAttribute("aria-disabled");
    }
  });
})();
