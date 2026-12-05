# 知界 · AI Works 项目广场一键源码打包脚本
# 排除 node_modules / .next / .git 与临时文件，附带只读容器预置模板库 prisma/template.db，直接生成可上传 AI Works 的 ZIP 源码包！

$ErrorActionPreference = "Stop"
$AppDir = "D:\Zhihu_HackathonS3_ZhiJie\app"
$StageDir = "D:\Zhihu_HackathonS3_ZhiJie\_aiworks_stage"
$OutZip = "D:\Zhihu_HackathonS3_ZhiJie\ZhiJie_AIWorks_Deploy.zip"

Set-Location $AppDir

# 1. 生成干净的模板 SQLite 库（让 AI Works 只读容器启动时自动复制到 /tmp 可写运行）
if (Test-Path "prisma\dev.db") {
  Copy-Item -Force "prisma\dev.db" "prisma\template.db"
}

if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
if (Test-Path $OutZip) { Remove-Item -Force $OutZip }
New-Item -ItemType Directory -Path $StageDir | Out-Null

# 2. 复制项目核心文件（排除大体积构建与依赖目录）
$exclude = @("node_modules", ".next", ".git", "tsconfig.tsbuildinfo")
Get-ChildItem -Force $AppDir | Where-Object { $exclude -notcontains $_.Name } | ForEach-Object {
  Copy-Item -Recurse -Force $_.FullName -Destination (Join-Path $StageDir $_.Name)
}

# 移除 prisma 下本地 dev.db-journal 等临时锁文件
Get-ChildItem -Path (Join-Path $StageDir "prisma") -Filter "*-journal" -ErrorAction SilentlyContinue | Remove-Item -Force

# 3. 打包成标准 ZIP（可直接上传至 https://www.zhihu.com/project-square）
Compress-Archive -Path (Join-Path $StageDir "*") -DestinationPath $OutZip -CompressionLevel Optimal
Remove-Item -Recurse -Force $StageDir

$sizeMB = [math]::Round((Get-Item $OutZip).Length / 1MB, 2)
Write-Host "✅ 已生成 AI Works 源码发布包: $OutZip ($sizeMB MB)"
