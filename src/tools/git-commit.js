var { colors, paint, log, validateRepo } = require("../helpers");
var { git } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "git_commit",
    description: "Stage all changes and commit them in a specific repository. Does NOT push to remote. "
      + "If no message is provided, returns the diff summary so you can generate a relevant commit message and call this tool again with it.",
    parameters: {
      type: "object",
      properties: {
        repo_name: { type: "string", description: "Exact name of the repository." },
        message: { type: "string", description: "Commit message. Leave empty to get diff summary first, then call again with a proper message." },
      },
      required: ["repo_name"],
    },
  },
};

function execute(args) {
  var check = validateRepo(args.repo_name);
  if (check.error) return check.error;
  var repoPath = check.repoPath;

  // check if there are any changes to commit
  var statusResult = git(["status", "--short"], repoPath);
  if (!statusResult.output) {
    log(paint("No changes to commit in " + args.repo_name, colors.yellow));
    return JSON.stringify({ repo: args.repo_name, committed: false, reason: "no changes" });
  }

  var changedFiles = statusResult.output.split("\n");

  // no message provided — return diff summary so AI can generate one
  if (!args.message) {
    var diffResult = git(["diff", "--stat"], repoPath);
    var untrackedResult = git(["ls-files", "--others", "--exclude-standard"], repoPath);

    log(paint("Changes found (" + changedFiles.length + " files) — waiting for commit message:", colors.bold));
    for (var i = 0; i < changedFiles.length; i++) {
      log("  " + changedFiles[i]);
    }

    return JSON.stringify({
      repo: args.repo_name,
      committed: false,
      reason: "no message provided — generate a relevant commit message based on the changes below and call git_commit again with it",
      changed_files: changedFiles,
      diff_summary: diffResult.ok ? diffResult.output : null,
      untracked_files: untrackedResult.ok && untrackedResult.output ? untrackedResult.output.split("\n") : [],
    });
  }

  // show what will be committed
  log(paint("Changes to commit (" + changedFiles.length + " files):", colors.bold));
  for (var i = 0; i < changedFiles.length; i++) {
    log("  " + changedFiles[i]);
  }

  // stage all changes
  var addResult = git(["add", "-A"], repoPath);
  if (!addResult.ok) {
    log(paint("Failed to stage changes: " + addResult.output, colors.red));
    return JSON.stringify({ error: "staging failed", details: addResult.output });
  }

  // commit with message
  var commitResult = git(["commit", "-m", args.message], repoPath);
  if (!commitResult.ok) {
    log(paint("Commit failed: " + commitResult.output, colors.red));
    return JSON.stringify({ error: "commit failed", details: commitResult.output });
  }

  log(paint("Committed in " + args.repo_name + ": " + args.message, colors.green));
  return JSON.stringify({
    repo: args.repo_name,
    committed: true,
    message: args.message,
    files: changedFiles.length,
    output: commitResult.output,
  });
}

module.exports = { definition: definition, execute: execute };
