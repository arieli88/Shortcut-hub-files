# הפעלה ראשונה: GitHub, Vercel והבוט

כל הסודות נכנסים רק ל-Vercel (Settings ← Environment Variables). לא לצ'אט, לא לקוד ולא ל-GitHub.
אחרי כל שינוי במשתנים: Deployments ← ⋯ ← Redeploy.

## 1. טוקן ל-GitHub (כדי שהאתר והבוט יכתבו לנתונים)
1. github.com ← התמונה למעלה ← Settings ← Developer settings ← Personal access tokens ← **Fine-grained tokens** ← Generate new token.
2. Token name: `my-hub`. Expiration: התקופה הארוכה ביותר שמוצעת. לרשום תזכורת לחדש.
3. Repository access: **Only select repositories** ← `Shortcut-hub-files`.
4. Permissions ← Repository permissions ← **Contents: Read and write**. (Metadata: Read-only נוסף לבד.)
5. Generate token. מעתיקים פעם אחת ושמים ב-Vercel בשם `GITHUB_TOKEN`.

הטוקן יכול לגעת רק ב-repo הזה. גם אם הוא דולף, שאר החשבון שלך מוגן.

## 2. ריפו אחד לכול
`Shortcut-hub-files` מחזיק הכול: קוד האתר בענף `main`, והנתונים והתמונות בענף `data`. השמירה הראשונה יוצרת את `data`.
Vercel בונה רק את `main` (ראו `vercel.json`), כך ששמירה של פריט לא מפעילה build.
מחיקה מלאה של תמונה מוחקת היסטוריה רק בענף `data`. היסטוריית הקוד נשמרת.

## 3. Vercel
1. הפרויקט מחובר ל-`Shortcut-hub-files`. כל push ל-`main` מעלה גרסה חדשה.
2. Project ← Settings ← Environment Variables. ממלאים את הערכים:

| שם | מה שמים |
|---|---|
| `ADMIN_PASSWORD` | סיסמה ארוכה (20+ תווים). שומרים אותה במנהל סיסמאות |
| `GITHUB_TOKEN` | הטוקן משלב 1 |
| `GITHUB_REPO` | `arieli88/Shortcut-hub-files` |
| `TELEGRAM_BOT_TOKEN` | מ-BotFather (שלב 4) |
| `TELEGRAM_WEBHOOK_SECRET` | מחרוזת אקראית, 16+ תווים (פקודה למטה) |
| `TELEGRAM_ALLOWED_IDS` | המנהלים: קודים מוצפנים מופרדים בפסיק (`u_…`). כל אחד אחר יכול רק לקרוא ולחפש בבוט, בלי כפתורי כתיבה |

3. אחרי שממלאים: Deployments ← ⋯ ← Redeploy.

מחרוזת אקראית ב-PowerShell (לסיסמה או ל-secret):
```powershell
$b=New-Object byte[] 24;[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b);($b|%{$_.ToString('x2')}) -join ''
```

## 4. הבוט בטלגרם
1. בטלגרם פותחים את **@BotFather** ושולחים `/newbot`.
2. שם לתצוגה, למשל `My Hub`. אחר כך שם משתמש שנגמר ב-`bot`, למשל `arieli_hub_bot`.
3. BotFather שולח token. שמים אותו ב-Vercel בשם `TELEGRAM_BOT_TOKEN`.
4. הוספת מנהל: הוא שולח לבוט `/myid` ומקבל קוד `u_…`. מוסיפים את הקוד ל-`TELEGRAM_ALLOWED_IDS` (עם פסיק) ועושים Redeploy. מי שלא ברשימה יכול רק לקרוא.
5. Redeploy ב-Vercel.

## 5. חיבור ראשון
1. נכנסים ל-`https://<הכתובת>/login` עם הסיסמה.
2. מופיע "המאגר ב-GitHub ריק" ← **העלאת נתוני ההתחלה**. נוצרים `data/*.json` ב-`Shortcut-hub-files`.
3. לשונית **בוט** ← **חיבור הבוט**. זה מחבר את טלגרם ל-`/api/bot` ושולח את תפריט ה-/.
4. בטלגרם, בצ'אט עם הבוט: `/start`. אחר כך `/links`, ואז `/add links בדיקה | זה עובד`.
5. רענון באתר: הפריט מופיע.

## מה מאבטח את האתר
- `/admin` וכל `/api/admin/*` נבדקים בשרת. בלי עוגיית כניסה חתומה מקבלים הפניה לכניסה או 401.
- העוגייה היא `HttpOnly`, `SameSite=Strict` ו-`Secure`, ותקפה 30 יום. החתימה שלה נגזרת מהסיסמה, לכן שינוי הסיסמה ב-Vercel מנתק את כל המכשירים.
- אחרי 5 ניסיונות כושלים יש חסימה ל-15 דקות, וכל ניסיון כושל מושהה.
- `/api/bot` דוחה כל קריאה בלי ה-secret של טלגרם, ועונה רק ל-ID מהרשימה.
- הנתונים עצמם ציבוריים, כי ה-repo `Shortcut-hub-files` ציבורי. הסיסמה מגינה על **שינויים**, לא על קריאה.
