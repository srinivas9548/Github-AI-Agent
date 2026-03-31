var path = require("path");
var CONFIG = require("../../config/config");
var { colors, paint, log, validateFilter } = require("../helpers");
var { branch } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "list_repos",
    description: "List all git repositories with their current branch names. Use filter to show only matching repos.",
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
  console.log();
  log(paint("Repositories (" + repos.length + "):", colors.bold));
  for (var i = 0; i < repos.length; i++) {
    var repoName = repos[i];
    var currentBranch = branch(path.join(CONFIG.gitReposFolder, repoName)) || "unknown";
    log("  " + paint(repoName, colors.blue) + " " + paint("(" + currentBranch + ")", colors.faded));
    lines.push(repoName + " (" + currentBranch + ")");
  }
  console.log();
  return JSON.stringify({ count: repos.length, repos: lines });
}

module.exports = { definition: definition, execute: execute };
