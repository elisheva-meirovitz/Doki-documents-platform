# Doki Frontend

React ו-Vite עבור ממשק פלטפורמת המסמכים.

## הרצה

מהשורש של הפרויקט:

```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```

ה-frontend שולח בקשות `/api` ל-backend בכתובת `http://localhost:3000`.
כל בקשה כוללת את הכותרת `X-User-Id`; מזהה המשתמש הנוכחי נשמר בדפדפן.

## Build ו-Lint

```powershell
npm run build
npm run lint
```
