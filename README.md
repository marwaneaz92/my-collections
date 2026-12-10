# نهارنا (Nharna)
## رفع المشروع إلى GitHub
1. افتح github.com > New repository > الاسم `nharna` > Create.
2. اضغط "uploading an existing file" واسحب **محتويات** المجلد (index.html وبقية الملفات والمجلدات، بما فيها .github) ثم Commit changes.
3. Settings > Pages > Source: Deploy from a branch > Branch: main / (root) > Save.
4. بعد دقيقة يظهر الرابط: https://USERNAME.github.io/nharna/
## بناء APK
Actions > Build Android APK > Run workflow > بعد النجاح نزّل `nharna-apk` من Artifacts (ملف debug غير موقّع، يحتاج السماح بالتثبيت من مصدر غير معروف).
## ملاحظات
- البيانات في localStorage بالمفتاح `nharna_v1` ولا تُمسح عند التحديث. الإعدادات الجديدة تأخذ قيمًا افتراضية.
- إذا غيّرتَ ملفات الكاش في sw.js فغيّر رقم `V` ليتحدّث التطبيق.
- تذكيرات الويب تعمل بثبات والتطبيق مفتوح فقط؛ للأندرويد استخدم APK.
