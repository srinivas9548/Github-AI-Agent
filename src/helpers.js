// formatting

var colors = {
  green: "\x1b[92m", red: "\x1b[91m", yellow: "\x1b[93m",
  blue: "\x1b[96m", purple: "\x1b[95m",
  bold: "\x1b[1m", faded: "\x1b[2m", reset: "\x1b[0m",
};

function paint(text, color) { return color + text + colors.reset; }
function log(text) { console.log("  " + text); }

// repo validation

function validateRepo(repoName) {
  var git = require("./git");

  if (!repoName) {
    return { error: JSON.stringify({ error: "repo_name is required" }) };
  }

  var repoPath = git.getRepoPath(repoName);
  if (!repoPath) {
    return { error: JSON.stringify({ error: "repo '" + repoName + "' not found" }) };
  }

  return { repoPath: repoPath };
}

function validateFilter(filter) {
  var git = require("./git");

  var allRepos = git.allRepos();
  var matched = git.filterRepos(allRepos, filter);

  if (matched.length === 0) {
    log(paint("No matching repositories found.", colors.yellow));
    return { error: "No matching repositories found." };
  }

  return { repos: matched };
}

module.exports = {
  colors: colors,
  paint: paint,
  log: log,
  validateRepo: validateRepo,
  validateFilter: validateFilter,
};
