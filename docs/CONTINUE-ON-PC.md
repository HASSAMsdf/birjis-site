# كمّل شغل بيرجس v2 من حاسبتك (Windows PowerShell)

## مرة وحدة: نصّب البرامج
افتح PowerShell والصق هالأسطر واحد واحد:
```powershell
winget install Git.Git
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.12
```
سكّر PowerShell وافتحه من جديد، وبعدين:
```powershell
npm install -g @anthropic-ai/claude-code
```

## مرة وحدة: نزّل المشروع
```powershell
cd $HOME\Documents
git clone https://github.com/HASSAMsdf/birjis-site.git
cd birjis-site
git checkout upgrade/birjis-v2
npm ci
npx playwright install chromium
```
(إذا طلب دخول GitHub، تفتح نافذة متصفح: سجّل بحساب HASSAMsdf.)

## كل مرة تريد تكمل
```powershell
cd $HOME\Documents\birjis-site
git pull
claude
```
وأول ما يفتح، الصق هذا:

> كمّل مشروع بيرجس v2 من وين ما وقف. اقرأ أولاً docs/BRIEF.md و PLAN.md و progress.md و docs/requirements.json و CLAUDE.md و `git log --oneline -20`. اشتغل على الفرع upgrade/birjis-v2 فقط ولا تلمس main. الخطوة الجاية مكتوبة بآخر progress.md تحت «للاستئناف». لا تشغّل أكثر من 3 مساعدين بنفس الوقت. بعد كل دفعة: `npm run validate:content -- --partial` ثم commit و `git push origin upgrade/birjis-v2`. كلّمني بالعربي العراقي البسيط.

## ملاحظات
- الموقع الحقيقي (main) ما يتغيّر من هالشغل.
- بعض الاختبارات (`./check.sh`) مكتوبة لـLinux؛ على Windows استعمل `npm run validate:content -- --partial` و `npm run test:security` و `npm run build` بدلها، أو شغّلها من Git Bash.
