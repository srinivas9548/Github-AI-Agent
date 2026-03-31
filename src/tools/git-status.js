var path = require("path");
var CONFIG = require("../../config/config");
var { colors, paint, log, validateFilter } = require("../helpers");
var { branch, commits, git } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "git_status",
    description: "Show the status of matching repos including branch, modified files count, and recent commits.",
    parameters: {
      type: "object",
      properties: {
        filter: { type: "string", description: "Substring to match repo names. Empty string means all repos." },
      },
      required: [],
    },
  },
};

function execute(args) {
  var check = validateFilter(args.filter);
  if (check.error) return check.error;
  var repos = check.repos;

  var lines = [];
  for (var i = 0; i < repos.length; i++) {
    var repoName = repos[i];
    var repoPath = path.join(CONFIG.gitReposFolder, repoName);
    var currentBranch = branch(repoPath) || "-";
    var recentCommits = commits(repoPath);
    var statusOutput = git(["status", "--short"], repoPath).output;
    var modifiedCount = statusOutput ? statusOutput.split("\n").length : 0;
    var changeText = modifiedCount > 0 ? paint(modifiedCount + " modified", colors.yellow) : paint("Clean", colors.green);

    console.log();
    log(paint(repoName, colors.bold) + " | " + paint(currentBranch, colors.blue) + " | " + changeText);
    for (var j = 0; j < recentCommits.length; j++) log("  " + paint(recentCommits[j], colors.faded));

    var line = { repo: repoName, branch: currentBranch, modified: modifiedCount };
    if (recentCommits.length > 0) line.last_commit = recentCommits[0];
    lines.push(line);
  }
  console.log();
  return JSON.stringify({ count: repos.length, repos: lines });
}

module.exports = { definition: definition, execute: execute };
