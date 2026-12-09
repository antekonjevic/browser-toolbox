// Git commands by task. Words in capitals stand for a name of your own.

export const noun = 'commands'
export const filterHint = 'What you want to do, or part of a command: undo, branch, stash, rebase'

export const columns = [
  { id: 'task', label: 'To do this' },
  { id: 'command', label: 'Run', mono: true },
]

// [group, [[task, command, extra words to find it by]]]
const GROUPS = [
  [
    'Set up',
    [
      ['Set your name for commits', 'git config --global user.name "NAME"', 'author identity'],
      ['Set your email for commits', 'git config --global user.email "EMAIL"', 'author identity'],
      [
        'Name new repositories\' first branch "main"',
        'git config --global init.defaultBranch main',
        'master',
      ],
      ['See every setting and where it comes from', 'git config --list --show-origin'],
      ['Make a short name for a command', 'git config --global alias.st status', 'shortcut'],
    ],
  ],
  [
    'Start',
    [
      ['Start a repository in this folder', 'git init', 'new create'],
      ['Copy a repository from a server', 'git clone URL', 'download'],
      ['Copy only the latest state, without history', 'git clone --depth 1 URL', 'shallow fast'],
      ['Copy one branch only', 'git clone --branch BRANCH --single-branch URL'],
    ],
  ],
  [
    'See what changed',
    [
      ['See which files changed', 'git status', 'modified untracked'],
      ['See changes that are not staged yet', 'git diff'],
      ['See changes that are staged', 'git diff --staged', 'cached index'],
      ['Compare two branches', 'git diff BRANCH1..BRANCH2'],
      ['List the files that differ between two branches', 'git diff --name-only BRANCH1..BRANCH2'],
      ['See what a commit changed', 'git show COMMIT'],
    ],
  ],
  [
    'Stage and commit',
    [
      ['Stage a file', 'git add FILE', 'index'],
      ['Stage everything', 'git add -A', 'all'],
      ['Stage parts of a file, one piece at a time', 'git add -p', 'patch hunk interactive'],
      ['Commit what is staged', 'git commit -m "MESSAGE"', 'save'],
      ['Stage changed files and commit in one step', 'git commit -am "MESSAGE"'],
      [
        'Change the message of the last commit',
        'git commit --amend -m "MESSAGE"',
        'fix edit reword',
      ],
      ['Add staged changes to the last commit', 'git commit --amend --no-edit', 'forgot fix'],
      ['Stop tracking a file but keep it on disk', 'git rm --cached FILE', 'untrack gitignore'],
      ['Rename or move a file', 'git mv OLD NEW'],
    ],
  ],
  [
    'Branches',
    [
      ['List local branches', 'git branch'],
      ['List all branches, with the remote ones', 'git branch -a'],
      ['Make a branch and switch to it', 'git switch -c BRANCH', 'checkout -b create new'],
      ['Switch to a branch', 'git switch BRANCH', 'checkout change'],
      ['Switch back to the branch you were on before', 'git switch -', 'previous'],
      ['Rename the current branch', 'git branch -m NEW-NAME'],
      ['Delete a branch that is merged', 'git branch -d BRANCH', 'remove'],
      ['Delete a branch even if it is not merged', 'git branch -D BRANCH', 'force remove'],
      ['Delete a branch on the server', 'git push origin --delete BRANCH', 'remote remove'],
      ['List branches already merged into this one', 'git branch --merged', 'clean up'],
    ],
  ],
  [
    'Merge and rebase',
    [
      ['Merge a branch into the current one', 'git merge BRANCH', 'combine'],
      ['Merge and always make a merge commit', 'git merge --no-ff BRANCH'],
      ['Stop a merge that has conflicts', 'git merge --abort', 'cancel conflict'],
      ['Replay your commits on top of another branch', 'git rebase BRANCH', 'update linear'],
      [
        'Edit, squash or reorder the last 3 commits',
        'git rebase -i HEAD~3',
        'interactive squash fixup',
      ],
      ['Go on after fixing a conflict in a rebase', 'git rebase --continue'],
      ['Stop a rebase and go back to where you were', 'git rebase --abort', 'cancel'],
      ['Copy one commit onto the current branch', 'git cherry-pick COMMIT'],
      ['Merge a branch as a single new commit', 'git merge --squash BRANCH'],
    ],
  ],
  [
    'Work with a server',
    [
      ['List the servers this repository knows', 'git remote -v', 'origin'],
      ['Add a server', 'git remote add origin URL'],
      ['Change the address of a server', 'git remote set-url origin URL'],
      ['Download new commits without changing your files', 'git fetch', 'update'],
      ['Download new commits and forget deleted branches', 'git fetch --prune'],
      ['Download new commits and merge them', 'git pull', 'update'],
      ['Download new commits and rebase yours on top', 'git pull --rebase'],
      ['Upload your commits', 'git push'],
      [
        'Upload a new branch and remember where it goes',
        'git push -u origin BRANCH',
        'upstream set-upstream',
      ],
      ['Overwrite the server, unless someone else pushed', 'git push --force-with-lease', 'force'],
      ['Upload all tags', 'git push --tags'],
    ],
  ],
  [
    'Look at history',
    [
      ['See the history, one line per commit', 'git log --oneline'],
      ['See the history as a graph of all branches', 'git log --oneline --graph --all', 'tree'],
      ['See the history of one file, with its changes', 'git log -p FILE'],
      ['Follow a file through renames', 'git log --follow FILE'],
      ['Find commits whose message has a word', 'git log --grep="WORD"', 'search'],
      ['Find commits that added or removed a piece of text', 'git log -S "TEXT"', 'search pickaxe'],
      ['See commits by one person', 'git log --author="NAME"'],
      ['See who last changed each line of a file', 'git blame FILE', 'annotate'],
      ['Count commits per person', 'git shortlog -sn', 'statistics'],
      ['Search the files for a piece of text', 'git grep "TEXT"', 'find'],
    ],
  ],
  [
    'Undo',
    [
      ['Throw away changes in a file', 'git restore FILE', 'discard checkout revert'],
      ['Unstage a file but keep its changes', 'git restore --staged FILE', 'reset'],
      ['Get a file back as it was in another commit', 'git restore --source COMMIT FILE'],
      ['Undo the last commit but keep its changes', 'git reset --soft HEAD~1', 'uncommit'],
      ['Undo the last commit and throw its changes away', 'git reset --hard HEAD~1', 'delete'],
      ['Make everything match the server again', 'git reset --hard origin/BRANCH', 'discard'],
      ['Undo a commit with a new commit', 'git revert COMMIT', 'public shared'],
      ['Delete files that Git does not track', 'git clean -fd', 'untracked remove'],
      ['See what "git clean" would delete, without deleting', 'git clean -nd', 'dry run'],
      ['See where HEAD has been, to find lost commits', 'git reflog', 'recover lost'],
      ['Get back a commit found in the reflog', 'git switch -c BRANCH COMMIT', 'recover'],
    ],
  ],
  [
    'Stash',
    [
      ['Put changes aside for later', 'git stash', 'save shelve'],
      ['Put changes aside, new files too', 'git stash -u', 'untracked'],
      ['Put changes aside with a note', 'git stash push -m "NOTE"'],
      ['List what is put aside', 'git stash list'],
      ['Bring the last stash back and drop it', 'git stash pop', 'apply restore'],
      ['Bring the last stash back and keep it', 'git stash apply'],
      ['See what a stash holds', 'git stash show -p'],
      ['Throw the last stash away', 'git stash drop', 'delete'],
    ],
  ],
  [
    'Tags',
    [
      ['List tags', 'git tag'],
      ['Tag the current commit', 'git tag -a v1.0.0 -m "MESSAGE"', 'release version'],
      ['Upload one tag', 'git push origin v1.0.0'],
      ['Delete a tag here', 'git tag -d v1.0.0', 'remove'],
      ['Delete a tag on the server', 'git push origin --delete v1.0.0', 'remove'],
      ['Name the current commit by the nearest tag', 'git describe --tags', 'version'],
    ],
  ],
  [
    'Find a bug',
    [
      ['Start a search for the commit that broke something', 'git bisect start', 'binary search'],
      ['Mark the current commit as broken', 'git bisect bad'],
      ['Mark a commit as working', 'git bisect good COMMIT'],
      ['End the search and go back', 'git bisect reset'],
    ],
  ],
  [
    'More',
    [
      [
        'Work on a second branch in another folder',
        'git worktree add ../FOLDER BRANCH',
        'parallel checkout',
      ],
      ['Add another repository as a folder', 'git submodule add URL FOLDER'],
      ['Fetch the submodules after cloning', 'git submodule update --init --recursive'],
      ['Save a commit range as patch files', 'git format-patch BRANCH', 'email'],
      ['Apply patch files as commits', 'git am FILE.patch'],
      ['Pack a branch into a zip file', 'git archive --format=zip -o FILE.zip BRANCH', 'export'],
      ['Tidy the repository and free disk space', 'git gc', 'garbage collect clean'],
      ['Check why a file is ignored', 'git check-ignore -v FILE', 'gitignore'],
    ],
  ],
]

export const entries = GROUPS.flatMap(([group, commands]) =>
  commands.map(([task, command, keywords]) => ({ task, command, keywords, group })),
)

export const examples = [
  { query: 'undo last commit', count: 2, first: 'Undo the last commit but keep its changes' },
  { query: 'stash', count: 8, first: 'Put changes aside for later' },
  { query: 'squash', count: 2, first: 'Edit, squash or reorder the last 3 commits' },
  { query: 'bisect', count: 4, first: 'Start a search for the commit that broke something' },
]
