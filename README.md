# CoopConnect

منصة لإدارة التدريب التعاوني: الطالب يلقى جهة تدريب ويقدّم عليها، يبني خطة تدريبه أسبوع بأسبوع، ويرفع تقاريره. والجهة تنشر فرصها وتختار متدربيها، والمسؤول يتابع كل شيء من لوحة وحدة.

التدريب التعاوني غالباً يمشي بالإيميلات وملفات الإكسل والواتساب، والطالب ما يدري وش المطلوب منه كل أسبوع. الهدف إن الرحلة كلها تكون في مكان واحد.

> المشروع شغّال لكنه لسا تحت التطوير. فيه أشياء ناقصة ذكرتها تحت بصراحة.

## وش يسوي فعلياً

**الطالب**
- يتصفح دليل جهات التدريب (جهات حقيقية عندها برامج تعاوني معلنة) ويبحث بالاسم أو المدينة أو التخصص.
- يقدّم على الفرص المنشورة، أو إذا انقبل من الجهة مباشرة برّا المنصة يسجّل قبوله بنفسه ويرفع خطاب القبول، والمسؤول يتحقق منه.
- يبني خطة تدريب: يكتب تخصصه والمجال اللي بيتدرب فيه بكلماته، ويطلع له مسودة جاهزة يعدّل عليها، أو يبدأ من صفر. الخطة تنكتب بالعربي أو الإنجليزي.
- يرفع تقارير أسبوعية ونهائية، ويكتب وش استفاد بعد كل أسبوع.

**جهة التدريب**
- تسجّل بستة حقول بس، وتنتظر اعتماد المسؤول.
- بعد الاعتماد تنشر فرص، تشوف المتقدمين، تقبل أو ترفض، وتتابع متدربيها.

**المسؤول**
- يراجع طلبات تسجيل الجهات ويعتمدها، ويدير المستخدمين والفرص وحالات التدريب.
- يراجع التقارير (اعتماد أو إعادة بملاحظات).
- يرد على تذاكر الدعم الفني.
- يضيف موظفين بصلاحيات محددة (مسؤول نظام، دعم فني، قبول الجهات)، وكل العمليات الحساسة تنحفظ في سجل

## التقنيات

- **الواجهة:** Next.js 16 (App Router)، React 19، Tailwind CSS 4. الواجهة عربية RTL مع وضع ليلي.
- **الخادم:** Node.js 22، Express 5، Prisma، والتحقق من المدخلات بـ zod.
- **قاعدة البيانات:** PostgreSQL 16.
- **التشغيل:** Docker و docker-compose.

الجلسة محفوظة في كوكي `httpOnly`، وكلمات المرور bcrypt، والطلبات اللي تعدّل بيانات لازم تجي من أصل الواجهة (`CORS_ORIGIN`).

## التشغيل

### بـ Docker (الأسهل)

```bash
docker compose up --build
docker compose exec api npm run db:seed   # بيانات تجريبية، اختياري
```

الواجهة على http://localhost:3000 والـ API على http://localhost:4000/api

### محلياً للتطوير

تحتاج Node.js 22 أو أحدث و PostgreSQL 16 أو أحدث.

```bash
# قاعدة البيانات
createdb coopconnect

# الخادم
cd backend
cp .env.example .env      # عدّل DATABASE_URL إذا لزم
npm install               # يولّد Prisma Client تلقائياً
npx prisma migrate dev
npm run db:seed
npm run dev               # http://localhost:4000

# الواجهة (في terminal ثاني)
cd frontend
cp .env.example .env.local
npm install
npm run dev               # http://localhost:3000
```

إذا كنت على npm 11 ممكن يطلع لك تحذير عن `allowScripts`. عادي، تجاهله، ولا تشغّل `npm install-scripts approve --all`.

### بعد كل `git pull`

ملفات `.env` وقاعدة البيانات ما تنتقل مع Git، فلا تنسى:

```bash
cd backend && npm install && npx prisma migrate dev && npm run db:seed
cd ../frontend && npm install
```

الـ seed ما يكرر البيانات الموجودة، يضيف الجديد بس. وقارن ملفات `.env` عندك بـ `.env.example` لو انضاف متغير جديد.

### حسابات للتجربة

كلمة المرور لكلها: `Password123`

| الدور | البريد |
| --- | --- |
| مسؤول النظام | admin@coopconnect.sa |
| طالب | student@coopconnect.sa |
| جهة تدريب | company@coopconnect.sa |

هذي للتطوير بس، لا تستخدمها في الإنتاج.

## الاختبارات

اختبارات تكامل للـ API بـ Jest و Supertest. **شغّلها على قاعدة بيانات منفصلة** لأنها تمسح الجداول:

```bash
cd backend
createdb coopconnect_test
export DATABASE_URL=postgresql://coop:coop@localhost:5432/coopconnect_test
npx prisma migrate deploy
JWT_SECRET=test NODE_ENV=test npm test
```

وللواجهة:

```bash
cd frontend
npm run typecheck
npm run lint
```

## هيكل المشروع

```
backend/
  prisma/        السكيما، الـ migrations، والبيانات الأولية (الجهات وشعاراتها)
  src/routes/    مسارات الـ API (auth, plans, opportunities, placements, tickets, admin...)
  src/lib/plans/ محرك خطة التدريب وربطه مع Claude
  tests/
frontend/
  src/app/        الصفحات
  src/components/ مقسمة حسب الدور: student, company, admin
  src/lib/        عميل الـ API والمصادقة
```

كل مسارات الـ API تحت `/api`، وتلقاها في `backend/src/routes/`.

## ملاحظات

- **دور المشرف الأكاديمي موقّف مؤقتاً.** المسؤول يراجع التقارير بداله. ترجّعه بـ `SUPERVISOR_ROLE_ENABLED=true` في الخادم و `NEXT_PUBLIC_SUPERVISOR_ROLE_ENABLED=true` في الواجهة.
- بيانات الجهات الأولية في `backend/prisma/companies.js` تم التحقق منها في أكتوبر ونوفمبر 2026، لكن شروط القبول ومواعيده تتغير كل دورة، فالأفضل تتحدث من لوحة المسؤول. مصادر الشعارات في `backend/prisma/logos/SOURCES.md`.
