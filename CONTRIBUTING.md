# הנחיות תרומה

## לפני שינוי

1. פתחו issue או תיארו את הבעיה/תכונה שאתם מתכננים.
2. צרו ענף חדש מתוך `main` בשם תיאורי, למשל `feature/history-export`.
3. אל תגישו סודות, URI עם credentials, קבצי build או קבצי log.

## סביבת פיתוח

```powershell
npm install
npm --prefix frontend install
Copy-Item .env.example .env
npm run build
npm --prefix frontend run dev
```

## בדיקות לפני Pull Request

```powershell
npm run check
npm run lint
```

רישמו בנפרד את תוצאות הבדיקה והמלצות הריצה ב-PR.

## Style וקומיטים

- שמרו על strict TypeScript ואל תוסיפו שימושים מיותרים ב-`any`.
- שמרו עקביות עם המבנה הקיים של services, repositories ו-APIs.
- כתבו commit קצר ותיאורי באנגלית או בעברית.
- Pull Request צריך להסביר מה השתנה, למה וכיצד לבדוק.
