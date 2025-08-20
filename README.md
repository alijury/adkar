# تطبيق أذكار المسلم

تطبيق ويب تقدمي (PWA) للأذكار اليومية للمسلم، يتضمن أذكار الصباح والمساء والنوم والاستيقاظ وبعد الصلاة والوضوء والأذان والسفر ودخول/خروج المنزل والمسجد.

## المميزات

- ✅ يعمل بدون إنترنت (Offline)
- ✅ عدّاد للتكرار مع حفظ الحالة
- ✅ إمكانية إضافة الأذكار للمفضلة
- ✅ وضع ليلي/نهاري
- ✅ خيارات لتغيير حجم الخط
- ✅ إشعارات تذكير للأذكار
- ✅ مشاركة الأذكار
- ✅ نسخ نص الذكر

## تحويل التطبيق إلى APK

### الطريقة 1: استخدام PWA2APK (الأسهل)

1. قم بنشر التطبيق على استضافة ويب (مثل GitHub Pages أو Netlify)
2. زر موقع [PWA2APK](https://pwa2apk.com/) أو [PWA Builder](https://www.pwabuilder.com/)
3. أدخل رابط موقعك المستضاف
4. اتبع التعليمات لتوليد ملف APK
5. قم بتنزيل ملف APK الناتج

### الطريقة 2: استخدام Bubblewrap (من Google)

1. قم بتثبيت الأدوات المطلوبة:
   - Node.js
   - JDK 8
   - Android SDK
   - Gradle

2. قم بتثبيت Bubblewrap:
```bash
npm install -g @bubblewrap/cli
```

3. قم بتهيئة المشروع:
```bash
bubblewrap init --manifest=https://your-hosted-site.com/manifest.json
```

4. قم ببناء ملف APK:
```bash
bubblewrap build
```

### الطريقة 3: استخدام Capacitor

1. قم بتثبيت Node.js
2. قم بإنشاء مشروع Capacitor جديد:
```bash
npm install -g @capacitor/cli
npm init @capacitor/app
```

3. انسخ ملفات المشروع إلى مجلد `www` في المشروع الجديد
4. أضف منصة الأندرويد:
```bash
npm install @capacitor/android
npx cap add android
```

5. قم بفتح مشروع Android Studio:
```bash
npx cap open android
```

6. من Android Studio، اختر Build > Build Bundle(s) / APK(s) > Build APK(s)

## ملاحظات هامة

- تأكد من أن ملف `manifest.json` يحتوي على جميع المعلومات اللازمة
- تأكد من وجود أيقونات بأحجام مختلفة (192×192 و 512×512 على الأقل)
- تأكد من أن خدمة Service Worker تعمل بشكل صحيح
- قم باختبار التطبيق على متصفح Chrome قبل تحويله إلى APK للتأكد من أنه يعمل كـ PWA