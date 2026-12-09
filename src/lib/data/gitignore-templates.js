// Short .gitignore templates: the files each language, tool or system leaves
// behind that almost no project wants in its history.

const lines = (text) => text.trim().split('\n')

export const GITIGNORE_TEMPLATES = [
  {
    id: 'node',
    label: 'Node.js',
    lines: lines(`
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
.npm/
.yarn/cache/
.pnp.*
dist/
build/
coverage/
.eslintcache
*.tsbuildinfo
.env
.env.*.local
.env.local
`),
  },
  {
    id: 'python',
    label: 'Python',
    lines: lines(`
__pycache__/
*.py[cod]
*.egg-info/
.eggs/
build/
dist/
.venv/
venv/
.pytest_cache/
.mypy_cache/
.ruff_cache/
.tox/
.coverage
htmlcov/
.ipynb_checkpoints/
.env
`),
  },
  {
    id: 'java',
    label: 'Java',
    lines: lines(`
*.class
*.jar
*.war
*.ear
hs_err_pid*
target/
build/
.gradle/
!gradle/wrapper/gradle-wrapper.jar
`),
  },
  {
    id: 'kotlin-android',
    label: 'Android',
    lines: lines(`
*.apk
*.aab
*.dex
.gradle/
build/
local.properties
captures/
.externalNativeBuild/
.cxx/
*.keystore
*.jks
`),
  },
  {
    id: 'go',
    label: 'Go',
    lines: lines(`
*.exe
*.exe~
*.dll
*.so
*.dylib
*.test
*.out
go.work
go.work.sum
vendor/
bin/
`),
  },
  {
    id: 'rust',
    label: 'Rust',
    lines: lines(`
target/
debug/
**/*.rs.bk
*.pdb
`),
  },
  {
    id: 'c',
    label: 'C and C++',
    lines: lines(`
*.o
*.obj
*.a
*.lib
*.so
*.dylib
*.dll
*.exe
*.out
*.gch
*.pch
build/
cmake-build-*/
CMakeCache.txt
CMakeFiles/
compile_commands.json
`),
  },
  {
    id: 'dotnet',
    label: 'C# and .NET',
    lines: lines(`
bin/
obj/
*.user
*.suo
.vs/
[Dd]ebug/
[Rr]elease/
*.nupkg
TestResults/
`),
  },
  {
    id: 'ruby',
    label: 'Ruby',
    lines: lines(`
*.gem
.bundle/
vendor/bundle/
log/
tmp/
coverage/
.byebug_history
.env
`),
  },
  {
    id: 'php',
    label: 'PHP',
    lines: lines(`
vendor/
composer.phar
.phpunit.result.cache
.php-cs-fixer.cache
.env
`),
  },
  {
    id: 'swift',
    label: 'Swift and Xcode',
    lines: lines(`
build/
DerivedData/
xcuserdata/
*.xcuserstate
*.ipa
*.dSYM
*.dSYM.zip
.build/
.swiftpm/
Pods/
`),
  },
  {
    id: 'dart',
    label: 'Dart and Flutter',
    lines: lines(`
.dart_tool/
.packages
.pub-cache/
.pub/
build/
.flutter-plugins
.flutter-plugins-dependencies
`),
  },
  {
    id: 'unity',
    label: 'Unity',
    lines: lines(`
[Ll]ibrary/
[Tt]emp/
[Oo]bj/
[Bb]uild/
[Bb]uilds/
[Ll]ogs/
[Uu]ser[Ss]ettings/
*.csproj
*.sln
*.unityproj
*.pidb
*.booproj
`),
  },
  {
    id: 'terraform',
    label: 'Terraform',
    lines: lines(`
.terraform/
*.tfstate
*.tfstate.*
crash.log
crash.*.log
*.tfvars
*.tfvars.json
override.tf
override.tf.json
*_override.tf
*_override.tf.json
.terraformrc
terraform.rc
`),
  },
  {
    id: 'macos',
    label: 'macOS',
    lines: lines(`
.DS_Store
.AppleDouble
.LSOverride
._*
.Spotlight-V100
.Trashes
`),
  },
  {
    id: 'windows',
    label: 'Windows',
    lines: lines(`
Thumbs.db
Thumbs.db:encryptable
ehthumbs.db
Desktop.ini
$RECYCLE.BIN/
*.lnk
`),
  },
  {
    id: 'linux',
    label: 'Linux',
    lines: lines(`
*~
.fuse_hidden*
.directory
.Trash-*
.nfs*
`),
  },
  {
    id: 'vscode',
    label: 'VS Code',
    lines: lines(`
.vscode/*
!.vscode/settings.json
!.vscode/tasks.json
!.vscode/launch.json
!.vscode/extensions.json
*.code-workspace
.history/
`),
  },
  {
    id: 'jetbrains',
    label: 'JetBrains IDEs',
    lines: lines(`
.idea/
*.iml
*.iws
out/
`),
  },
  {
    id: 'vim',
    label: 'Vim',
    lines: lines(`
[._]*.s[a-v][a-z]
[._]*.sw[a-p]
[._]s[a-rt-v][a-z]
[._]sw[a-p]
Session.vim
.netrwhist
*~
tags
`),
  },
]
