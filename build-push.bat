@echo off
set DOCKER_CONTENT_TRUST=0
set REGISTRY=docker.happyelements.com/tiny/easypin
set TAG=latest

echo [1/6] Building backend...
docker build -t easypin-backend:%TAG% ./backend
if %errorlevel% neq 0 exit /b %errorlevel%

echo [2/6] Building nginx (web-b + web-p)...
docker build -t easypin-nginx:%TAG% -f nginx/Dockerfile .
if %errorlevel% neq 0 exit /b %errorlevel%

echo [3/6] Tagging backend...
docker tag easypin-backend:%TAG% %REGISTRY%/backend:%TAG%

echo [4/6] Tagging nginx...
docker tag easypin-nginx:%TAG% %REGISTRY%/nginx:%TAG%

echo [5/6] Pushing backend...
docker push %REGISTRY%/backend:%TAG%
if %errorlevel% neq 0 exit /b %errorlevel%

echo [6/6] Pushing nginx...
docker push %REGISTRY%/nginx:%TAG%
if %errorlevel% neq 0 exit /b %errorlevel%

echo Done!
