# 知界 · AI Works 项目广场一键源码打包脚本
#
# 产出可直接上传知乎 AI Works / 项目广场的 ZIP 源码包。
#
# 安全约定（务必保持）：
#   1. 绝不打包 .env —— 内含真实 ZHIHU_API_TOKEN / BOCHA_API_KEY，泄露即凭据外流。
#      评委与使用者改用随包的 .env.example 自行填写。
#   2. 绝不打包 prisma/dev.db —— 内含本机真实用户行（User 表存有 aiApiKey /
#      zhihuApiToken 明文字段）。
#   3. 只随包一个「零用户数据」的 prisma/template.db，供 AI Works 只读容器
#      启动时复制到 os.tmpdir() 可写运行（见 src/lib/db.ts）。

$ErrorActionPreference = "Stop"

# 统一控制台编码，避免中文日志乱码
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
$OutputEncoding = [System.Text.Encoding]::UTF8

# ---- 脚本相对定位（不再硬编码盘符，换机器/换目录都能跑）----
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppDir    = Split-Path -Parent $ScriptDir
$RootDir   = Split-Path -Parent $AppDir
$StageDir  = Join-Path $RootDir "_aiworks_stage"
$OutZip    = Join-Path $RootDir "ZhiJie_AIWorks_Deploy.zip"

Set-Location $AppDir
Write-Host "[1/5] 工程目录: $AppDir"

# ---- 1. 生成零用户数据的干净模板库 ----
# 用项目自带的 Prisma 按 schema 新建空库，不从 dev.db 复制，确保不带任何真实用户行。
$TemplateDb = Join-Path $AppDir "prisma\template.db"
if (Test-Path $TemplateDb) { Remove-Item -Force $TemplateDb }

Write-Host "[2/5] 按 schema 生成空 template.db ..."
$env:DATABASE_URL = "file:./template.db"
# Prisma 会把进度信息写入 stderr；在 ErrorActionPreference=Stop 下会被误判为致命错误，
# 因此此处临时放行，改用退出码与产物存在性判断成败。
$prevEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
$pushLog = & npx prisma db push --skip-generate --accept-data-loss 2>&1 | Out-String
$pushExit = $LASTEXITCODE
$ErrorActionPreference = $prevEap
Remove-Item Env:\DATABASE_URL -ErrorAction SilentlyContinue

if ($pushExit -ne 0 -or -not (Test-Path $TemplateDb)) {
  Write-Host $pushLog
  throw "template.db 生成失败，请先执行 npm install 或检查 prisma/schema.prisma"
}
Write-Host "      template.db 就绪 ($([math]::Round((Get-Item $TemplateDb).Length / 1KB, 1)) KB, 零用户数据)"

# ---- 2. 清理旧产物 ----
if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
if (Test-Path $OutZip)   { Remove-Item -Force $OutZip }
New-Item -ItemType Directory -Path $StageDir | Out-Null

# ---- 3. 复制源码（排除依赖、构建产物与敏感文件）----
# .env        : 真实凭据，禁止外发
# prisma/dev.db: 真实用户数据，禁止外发
$exclude = @(
  "node_modules",
  ".next",
  ".git",
  "tsconfig.tsbuildinfo",
  ".env"
)

Write-Host "[3/5] 复制源码（排除: $($exclude -join ', ')）..."
Get-ChildItem -Force $AppDir |
  Where-Object { $exclude -notcontains $_.Name } |
  ForEach-Object {
    Copy-Item -Recurse -Force $_.FullName -Destination (Join-Path $StageDir $_.Name)
  }

# 移除 staging 内的本机数据库与锁文件（dev.db 绝不外发，只留 template.db）
$stagePrisma = Join-Path $StageDir "prisma"
foreach ($drop in @("dev.db", "dev.db-journal", "dev.db-wal", "dev.db-shm")) {
  $p = Join-Path $stagePrisma $drop
  if (Test-Path $p) { Remove-Item -Force $p; Write-Host "      已剔除 prisma\$drop" }
}
Get-ChildItem -Path $stagePrisma -Filter "*-journal" -ErrorAction SilentlyContinue |
  Remove-Item -Force

# ---- 4. 打包 ----
Write-Host "[4/5] 压缩为 ZIP ..."
Compress-Archive -Path (Join-Path $StageDir "*") -DestinationPath $OutZip -CompressionLevel Optimal
Remove-Item -Recurse -Force $StageDir

# ---- 5. 出包自检：确认敏感文件确实不在包内 ----
Write-Host "[5/5] 出包安全自检 ..."
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($OutZip)
try {
  $names = $zip.Entries | ForEach-Object { $_.FullName }
} finally {
  $zip.Dispose()
}

$leaks = @()
foreach ($n in $names) {
  $norm = $n.Replace("\", "/")
  if ($norm -eq ".env" -or $norm -like "*/.env")        { $leaks += $n }
  if ($norm -like "*prisma/dev.db*")                    { $leaks += $n }
}

if ($leaks.Count -gt 0) {
  Remove-Item -Force $OutZip
  throw "安全自检失败，发现敏感文件并已删除产出包: $($leaks -join ', ')"
}

$hasTemplate = $names | Where-Object { $_.Replace("\", "/") -like "*prisma/template.db" }
if (-not $hasTemplate) {
  throw "安全自检失败：缺少 prisma/template.db，AI Works 只读容器将无法启动"
}

$sizeMB = [math]::Round((Get-Item $OutZip).Length / 1MB, 2)
Write-Host ""
Write-Host "已生成 AI Works 源码发布包: $OutZip ($sizeMB MB, $($names.Count) 项)"
Write-Host "安全自检通过：未包含 .env，未包含 prisma/dev.db，已随包零数据 template.db"
Write-Host "提示：评委/使用者需参照 .env.example 自行配置 ZHIHU_API_TOKEN 后启动"
