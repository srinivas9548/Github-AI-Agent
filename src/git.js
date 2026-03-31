var childProcess = require("child_process");
var path = require("path");
var fs = require("fs");
var CONFIG = require("../config/config");

// runs a git command in the given folder and returns { ok, output }
function git(args, repoPath) {
  try {
    var output = childProcess.execFileSync("git", args, {
      cwd: repoPath, encoding: "utf-8",
      timeout: CONFIG.timeout, stdio: ["pipe", "pipe", "pipe"],
    });
    return { ok: true, output: output.trim() };
  } catch (err) {
    var errorText = (err.stdout || "") + (err.stderr || "");
    return { ok: false, output: errorText.trim() };
  }
}

// checks if a folder is a git repo (used internally by allRepos)
function isRepo(folderPath) {
  return fs.existsSync(path.join(folderPath, ".git"));
}

// returns the current branch name or null
function branch(repoPath) {
  var result = git(["rev-parse", "--abbrev-ref", "HEAD"], repoPath);
  return result.ok ? result.output : null;
}

// returns the last N commit messages as an array
function commits(repoPath, count) {
  count = count || 2;
  var result = git(["log", "--oneline", "-" + count], repoPath);
  if (result.ok && result.output) return result.output.split("\n");
  return [];
}

// returns a sorted list of all repo folder names
function allRepos() {
  if (!fs.existsSync(CONFIG.gitReposFolder)) return [];
  var folders = fs.readdirSync(CONFIG.gitReposFolder);
  var repos = [];
  for (var i = 0; i < folders.length; i++) {
    var fullPath = path.join(CONFIG.gitReposFolder, folders[i]);
    if (fs.statSync(fullPath).isDirectory() && isRepo(fullPath)) {
      repos.push(folders[i]);
    }
  }
  repos.sort();
  return repos;
}

// filters repos by keyword substring match
function filterRepos(repos, keyword) {
  if (!keyword) return repos;
  var keywordLower = keyword.toLowerCase();
  return repos.filter(function (repo) { return repo.toLowerCase().indexOf(keywordLower) !== -1; });
}

// resolves full path for a repo name, or null if not found
function getRepoPath(repoName) {
  var repoPath = path.join(CONFIG.gitReposFolder, repoName);
  return fs.existsSync(repoPath) ? repoPath : null;
}

module.exports = {
  git: git,
  branch: branch,
  commits: commits,
  allRepos: allRepos,
  filterRepos: filterRepos,
  getRepoPath: getRepoPath,
};
