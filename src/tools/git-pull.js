var path = require("path");
var CONFIG = require("../../config/config");
var { colors, paint, log, validateFilter } = require("../helpers");
var { branch, commits, git } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "git_pull",
    description: "Fetch and pull latest code from remote for matching repos.",
    parameters: {
      type: "object",
      properties: {
        filter: { type: "string", description: "Substring to match repo names. Empty string means all repos." },
        dry_run: { type: "boolean", description: "If true, only preview without pulling." },
      },
      required: [],
    },
  },
};

function execute(args) {
  // safety: require a filter unless "all" is explicitly passed
  if (!args.filter) {
    log(paint("git_pull requires a repo name. Pass filter \"all\" to pull every repo.", colors.yellow));
    return JSON.stringify({ error: "filter is required — pass a repo name, or \"all\" to pull every repo" });
  }

  var check = validateFilter(args.filter === "all" ? "" : args.filter);
  if (check.error) return check.error;
  var repos = check.repos;
  var dryRun = args.dry_run || false;

  console.log();
  var mode = dryRun ? " (DRY RUN)" : "";
  log(paint("========================================", colors.bold + colors.purple));
  log(paint("  Pulling Repos" + mode, colors.bold + colors.purple));
  log(paint("  Filter: " + (args.filter || "all"), colors.bold + colors.purple));
  log(paint("  Repos: " + repos.length, colors.bold + colors.purple));
  log(paint("========================================", colors.bold + colors.purple));
  console.log();

  var updatedCount = 0, upToDateCount = 0, errorCount = 0;
  var total = repos.length;
  var lines = [];

  for (var i = 0; i < repos.length; i++) {
    var repoName = repos[i];
    var repoPath = path.join(CONFIG.gitReposFolder, repoName);
    log(paint("[" + (i + 1) + "/" + total + "] " + repoName, colors.bold));

    var currentBranch = branch(repoPath);
    if (!currentBranch) {
      log("  " + paint("ERROR: Could not detect branch", colors.red));
      lines.push(repoName + ": ERROR - no branch");
      errorCount++;
      continue;
    }

    if (dryRun) {
      var recentCommits = commits(repoPath);
      log("  Branch: " + currentBranch + " | " + paint("DRY RUN", colors.yellow));
      if (recentCommits.length > 0) log("  Commits: " + recentCommits.join(", "));
      log("  " + paint("----------------------------------------", colors.faded));
      lines.push(repoName + " (" + currentBranch + "): would pull");
      continue;
    }

    var fetchResult = git(["fetch", "origin"], repoPath);
    if (!fetchResult.ok) {
      log("  " + paint("ERROR: Fetch failed", colors.red));
      lines.push(repoName + ": ERROR - fetch failed");
      errorCount++;
      continue;
    }

    var pullResult = git(["pull", "origin", currentBranch], repoPath);
    if (!pullResult.ok) {
      log("  " + paint("ERROR: Pull failed", colors.red));
      lines.push(repoName + ": ERROR - pull failed");
      errorCount++;
      continue;
    }

    var noChanges = pullResult.output.indexOf("Already up to date") !== -1;
    var recentCommits = commits(repoPath);
    var commitInfo = recentCommits.length > 0 ? " | Commits: " + recentCommits.join(", ") : "";

    if (noChanges) {
      log("  Branch: " + currentBranch + " | " + paint("Already up to date", colors.blue) + commitInfo);
      lines.push(repoName + " (" + currentBranch + "): already up to date");
      upToDateCount++;
    } else {
      log("  Branch: " + currentBranch + " | " + paint("Updated", colors.green) + commitInfo);
      lines.push(repoName + " (" + currentBranch + "): UPDATED");
      updatedCount++;
    }
    log("  " + paint("----------------------------------------", colors.faded));
  }

  console.log();
  log(paint("Summary: " + total + " total, " + updatedCount + " updated, " + upToDateCount + " up to date, " + errorCount + " errors", colors.bold));
  console.log();
  return JSON.stringify({ total: total, updated: updatedCount, up_to_date: upToDateCount, errors: errorCount, details: lines });
}

module.exports = { definition: definition, execute: execute };
