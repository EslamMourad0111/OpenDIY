# إعداد Supabase لـ OpenDIY — خطوة بخطوة

الهدف: نظام حسابات مستقل لـ OpenDIY (تسجيل دخول بجوجل أو بالإيميل،
استعادة كلمة المرور، ملف شخصي، وحفظ المشاريع والمفضلة والسلة في
قاعدة بيانات) من غير أي اعتماد على ChatGPT، وشغال على GitHub Pages.

الكود جاهز في الموقع (`auth.js` + `auth.css` + `supabase-config.js`)،
وفاضل بس إعداد مشروع Supabase وربط المفاتيح. الخطوات دي مرة واحدة.

---

## 1) إنشاء مشروع Supabase

1. ادخل على <https://supabase.com> واعمل حساب / سجّل دخولك.
2. اضغط **New project**.
3. الاسم: `opendiy` — واختار Region قريبة من مصر (مثلًا Frankfurt / eu-central).
4. حط Database Password قوية واحفظها في مكان آمن (مش هنحتاجها في الكود).
5. استنى لما المشروع يجهز (دقيقة أو اتنين).

## 2) إنشاء الجداول (Schema)

1. من القائمة الشمال افتح **SQL Editor**.
2. انسخ محتوى ملف `supabase/schema.sql` اللي في الريبو كله والصقه.
3. اضغط **Run**.
4. المفروض يطلع نجاح من غير أخطاء. الملف آمن يتشغّل أكتر من مرة.

ده بيخلق جداول: `profiles` و`user_state` و`saved_projects`
و`favorites` و`cart_items`، وبيفعّل Row Level Security بحيث كل
مستخدم يشوف ويعدّل بياناته هو بس، وبيعمل Profile تلقائيًا لكل
حساب جديد.

## 3) نسخ المفاتيح العامة للموقع

1. من **Project Settings → API** انسخ:
   - **Project URL** — شكله `https://xxxxxxxxxxxx.supabase.co`
   - **anon / publishable key** — المفتاح العام.
2. افتح ملف `supabase-config.js` في الريبو وحط القيمتين:

```js
window.OPENDIY_SUPABASE = {
  url: "https://xxxxxxxxxxxx.supabase.co",
  anonKey: "المفتاح-العام-هنا"
};
```

> ⚠️ **تحذير مهم جدًا:** المفتاح اللي يتحط في الموقع هو الـ
> **anon / publishable** بس، وهو آمن يظهر في المتصفح لأن الحماية
> من RLS. **ممنوع منعًا باتًا** تحط الـ **service_role key** في أي
> ملف في الريبو أو الموقع — المفتاح ده بيتخطى كل الصلاحيات
> وتسريبه = اختراق كامل لقاعدة البيانات.

## 4) إعداد روابط الرجوع (Auth URL Configuration)

من **Authentication → URL Configuration**:

- **Site URL:** `https://opendiy.net`
- **Redirect URLs:** ضيف دول (واحد في كل سطر):
  - `https://opendiy.net/**`
  - `https://www.opendiy.net/**` (لو الدومين بـ www شغال)
  - `http://localhost:8000/**` (للتجربة المحلية — غيّر البورت حسب ما بتجرّب)
  - `http://127.0.0.1:8000/**`

من غير الخطوة دي، روابط تأكيد الإيميل واستعادة كلمة المرور
والرجوع من جوجل مش هتشتغل.

## 5) تفعيل تسجيل الدخول بجوجل (Google Provider)

### أ) إنشاء OAuth Client في Google Cloud

1. ادخل <https://console.cloud.google.com> واعمل مشروع جديد
   (أو استخدم مشروع موجود).
2. **APIs & Services → OAuth consent screen:** اختار **External**،
   وحط اسم التطبيق `OpenDIY` وإيميلك، واحفظ.
3. **APIs & Services → Credentials → Create credentials →
   OAuth client ID** واختار النوع **Web application**.
4. في **Authorized redirect URIs** ضيف رابط Supabase ده بالظبط
   (استبدل `<project-ref>` بمرجع مشروعك — الجزء اللي قبل
   `.supabase.co` في الـ Project URL):

   ```
   https://<project-ref>.supabase.co/auth/v1/callback
   ```

5. انسخ الـ **Client ID** والـ **Client Secret**.

### ب) تفعيله في Supabase

1. **Authentication → Providers → Google**.
2. فعّل الـ Provider والصق الـ Client ID والـ Client Secret.
3. احفظ.

## 6) إعدادات الإيميل

من **Authentication → Providers → Email**:

- **Enable Email provider:** مفعّل (ده الأساسي لتسجيل الإيميل وكلمة المرور).
- **Confirm email:** يُفضّل تسيبه مفعّل عشان الحسابات تتأكد بإيميل
  حقيقي. المستخدم هيجيله رابط تأكيد، والموقع بيقوله كده بعد التسجيل.
  لو عطّلته، الحساب هيتفعّل فورًا من غير تأكيد.
- اختياري لاحقًا: **Authentication → Email Templates** لتخصيص شكل
  إيميلات التأكيد واستعادة كلمة المرور باسم OpenDIY، وربط SMTP خاص
  بيك بدل إيميلات Supabase الافتراضية (ليها حدود إرسال في الخطة المجانية).

## 7) التجربة

1. ارفع التعديلات على GitHub (بعد ما تحط المفاتيح في
   `supabase-config.js`) واستنى GitHub Pages ينشر.
2. افتح `https://opendiy.net` واضغط **تسجيل الدخول**:
   - جرّب **المتابعة بحساب Google**.
   - جرّب إنشاء حساب بالإيميل، وأكّد من الإيميل، وسجّل دخولك.
   - جرّب **نسيت كلمة المرور؟** واتأكد إن الرابط بيفتح نموذج
     كلمة المرور الجديدة.
3. احفظ مشروع وضيف حاجة للسلة، وبعدين افتح الموقع من متصفح أو
   جهاز تاني وسجّل بنفس الحساب — المفروض تلاقي بياناتك موجودة.
4. للتأكد من قاعدة البيانات: **Table Editor** في Supabase، بص على
   `profiles` و`user_state` و`saved_projects` و`cart_items`.

## ملحوظات

- لو `supabase-config.js` لسه فاضي، الموقع هيعرض رسالة واضحة إن
  نظام الحسابات لسه بيتجهز، ومفيش تسجيل دخول وهمي.
- بيانات الزائر اللي مش مسجّل بتفضل محفوظة على جهازه زي ما هي،
  وأول ما يسجّل دخوله بتندمج مع بيانات حسابه من غير ما حاجة تضيع.
- زر **قائمة الانتظار** (Waitlist) مش متأثر بالتعديل ده.

