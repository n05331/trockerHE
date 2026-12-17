<div dir="rtl">

# טקסטים לדף החנות

העתק כל קטע לשדה המתאים בלוח הבקרה למפתחים.

## תיאור (Description)

חוסם מעקב מיילים מונע מתמונות מעקב בג'ימייל לדווח לשולח שפתחת את המייל.

- חוסם עוקבים מוכרים, וגם תמונות זעירות או נסתרות של עוקבים לא מוכרים
- מסמן ליד שם השולח מיילים שנמצא בהם מעקב
- מסמן קישורי מעקב
- פועל בג'ימייל בלבד, בלי הרשאה לאתרים אחרים
- אינו אוסף מידע ואינו שולח אותו
- ממשק מלא בעברית

התוסף אינו מזהה כל שיטת מעקב. תמונת מעקב בגודל רגיל עלולה להיטען.

מבוסס על הפרויקט Trocker 3.5.1 בקוד פתוח (Apache 2.0). זו גרסה עצמאית, שאינה קשורה למפתחי Trocker או ל-Google ואינה מאושרת על ידם. השינויים: ממשק בעברית, פעולה בג'ימייל בלבד, פחות הרשאות וסמלים חדשים.
קוד המקור: https://github.com/n05331/trockerHE

## כתובת מדיניות הפרטיות (Privacy policy URL)

</div>

```
https://github.com/n05331/trockerHE/blob/master/PRIVACY.md
```

<div dir="rtl">

## מטרה יחידה (Single purpose)

</div>

```
Blocks tracking images in Gmail that report to the sender when a message is opened, and marks messages and links that contain tracking.
```

<div dir="rtl">

## הצדקת ההרשאות (Permission justification)

</div>

```
declarativeNetRequest: Blocks requests for tracking images in Gmail messages.
storage: Saves the user's settings, counters and optional local log on the device.
Host access to mail.google.com: Finds tracking images and links in open messages. The extension works only in Gmail.
Remote code: No, I am not using remote code.
```
