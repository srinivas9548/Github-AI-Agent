var { colors, paint, log, validateRepo } = require("../helpers");
var { git } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "git_diff",
    description: "Show uncommitted changes (staged, unstaged, untracked files) in a specific repository.",
    parameters: {
      type: "object",
      properties: {
        repo_name: { type: "string", description: "Exact name of the repository." },
      },
      required: ["repo_name"],
    },
  },
};

function execute(args) {
  var check = validateRepo(args.repo_name);
  if (check.error) return check.error;
  var repoPath = check.repoPath;

  var staged = git(["diff", "--cached", "--stat"], repoPath);
  var unstaged = git(["diff", "--stat"], repoPath);
  var untracked = git(["ls-files", "--others", "--exclude-standard"], repoPath);
  var result = { repo: args.repo_name, staged: null, unstaged: null, untracked: null, clean: false };

  if (staged.ok && staged.output) {
    log(paint("Staged changes:", colors.bold + colors.green));
    log("  " + staged.output.split("\n").join("\n  "));
    result.staged = staged.output;
  }
  if (unstaged.ok && unstaged.output) {
    log(paint("Unstaged changes:", colors.bold + colors.yellow));
    log("  " + unstaged.output.split("\n").join("\n  "));
    result.unstaged = unstaged.output;
  }
  if (untracked.ok && untracked.output) {
    var files = untracked.output.split("\n");
    log(paint("Untracked files (" + files.length + "):", colors.bold + colors.red));
    for (var i = 0; i < files.length; i++) log("  " + files[i]);
    result.untracked = files;
  }
  if (!result.staged && !result.unstaged && !result.untracked) {
    log(paint("No changes in " + args.repo_name, colors.green));
    result.clean = true;
  }
  return JSON.stringify(result);
}

module.exports = { definition: definition, execute: execute };
