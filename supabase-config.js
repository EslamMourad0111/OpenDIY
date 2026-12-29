// OpenDIY — Supabase public configuration
// ============================================================
// املأ القيمتين دول من لوحة Supabase:
//   Project Settings → API → Project URL
//   Project Settings → API → anon / publishable key
//
// ⚠️ المفتاح اللي يتحط هنا هو الـ anon (publishable) key بس،
//    وهو مفتاح عام آمن إنه يظهر في المتصفح لأن حماية البيانات
//    جاية من Row Level Security (RLS) في قاعدة البيانات.
//
// ⛔ ممنوع منعًا باتًا تحط الـ service_role key هنا أو في أي
//    ملف على GitHub — المفتاح ده بيتخطى كل صلاحيات RLS
//    وتسريبه معناه اختراق كامل لقاعدة البيانات.
// ============================================================
window.OPENDIY_SUPABASE = {
  url: "https://myooxiidrplcwucbotjw.supabase.co",
  anonKey: "sb_publishable_q8146XEm02ngCwqP29xeyw_mO9z0xjz"
};
