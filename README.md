# Doki Documents Platform

פלטפורמת מסמכים מלאה המבוססת על Node.js, TypeScript, Express, MongoDB ו-React.
המערכת מאפשרת ליצור מסמכים, לעדכן ולמחוק אותם, לצפות בהיסטוריית פעולות ולהוריד מסמכים כקובצי PDF.

## תכונות

- CRUD מלא למסמכים
- סינון ומיון מסמכים
- ייצוא מסמך לקובץ PDF
- רישום היסטוריית פעולות לפי משתמש
- אימות פעולות באמצעות כותרת `X-User-Id`
- ממשק React עם Vite
- API ידוע ומתועד באמצעות Postman Collection

## טכנולוגיות

### Backend

- Node.js ו-TypeScript
- Express
- MongoDB
- PDFKit
- Winston
- node-config ו-dotenv

### Frontend

- React
- TypeScript
- Vite
- Lucide React
- Oxlint

## דרישות מערכת

- Node.js 22 ומעלה
- npm
- MongoDB מקומי או MongoDB Atlas

דרישות מפורטות זמינות בקובץ [REQUIREMENTS.md](REQUIREMENTS.md).

## התקנה והרצה מקומית

1. התקינו את התלויות בשני המודולים:

```powershell
npm install
npm --prefix frontend install
```

2. צרו קובץ `.env` מהדוגמה:

```powershell
Copy-Item .env.example .env
```

3. הגדירו ב-`.env` את כתובת MongoDB:

```dotenv
DB_URL=mongodb://127.0.0.1:27017
```

4. בנו והפעילו את השרת:

```powershell
npm run build
npm start
```

ה-API זמין בכתובת `http://localhost:3000/api`. לפתיחת ממשק האתר בדפדפן, השתמשו בכתובת של Vite, בדרך כלל `http://localhost:5173`. ה-backend אינו מציג ממשק בכתובת השורש (`http://localhost:3000`).

5. במושב טורמינל נפרד, הריצו את ממשק האתר:

```powershell
npm --prefix frontend run dev
```

ממשק הפיתוח זמין בכתובת שמוצגת על ידי Vite, בדרך כלל `http://localhost:5173`.

## פקודות שימושיות

```powershell
npm run build          # Build של ה-backend
npm run build:frontend # Build של ה-frontend
npm run check          # בדיקה מלאה של שני המודולים
npm run lint           # בדיקת lint ל-frontend
npm start              # הרצת ה-backend שנבנה
npm run dev            # Build והרצה של ה-backend
```

## משתני סביבה

| משתנה | תיאור | חובה |
|---|---|---|
| `DB_URL` | URI לחיבור ל-MongoDB | כן |

הגדרות שרת, בסיס נתונים, pagination ו-PDF נמצאות בתיקיית `config/`.

## אימות API

כל בקשה למערכת מחייבת את הכותרת:

```text
X-User-Id: example-user
```

בקשה לדוגמה:

```powershell
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3000/api/documents" `
  -Headers @{ "X-User-Id" = "example-user" } `
  -ContentType "application/json" `
  -Body '{"path":"folder/document.txt","title":"Example","content":"Hello"}'
```

## נקודות קצה עיקריות

| Method | Endpoint | תיאור |
|---|---|---|
| `POST` | `/api/documents` | יצירת מסמך |
| `GET` | `/api/documents` | רשימת מסמכים |
| `GET` | `/api/documents/:id` | קבלת מסמך |
| `PUT` | `/api/documents/:id` | עדכון מסמך |
| `DELETE` | `/api/documents/:id` | מחיקת מסמך |
| `GET` | `/api/documents/:id/pdf` | הורדת PDF |
| `GET` | `/api/history` | קבלת היסטוריה |
| `DELETE` | `/api/history` | ניקוי היסטוריה |

קובץ [documents-platform.postman_collection.json](documents-platform.postman_collection.json) מכיל Collection לשימוש ב-Postman.

## מבנה הפרויקט

```text
src/
  api/             Route handlers
  middlewares/     Authentication, validation and history
  repository/      גישה ל-MongoDB
  services/        לוגיקה עסקית
  types/           TypeScript interfaces
  utils/           Database ו-logger
frontend/
  src/             React application
config/            הגדרות ברירת מחדל וסביבה
```

## אבטחה

- אל תגדירו סיסמאות או URI אמיתי בקוד המקור.
- שמרו את קובץ `.env` מחוץ ל-Git.
- השתמשו במסד נתונים נפרד לפיתוח ובדיקות.
- הסירו מפתחות שנחשפו והחליפו אותם במספרי סיסמה/הרשאות חדשים.

## תרומה

הוראות עבודה זמינות בקובץ [CONTRIBUTING.md](CONTRIBUTING.md).

## רישיון

פרויקט זה מופץ תחת רישיון MIT; ראה [LICENSE](LICENSE).
