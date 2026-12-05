/* إعداد الاتصال بـ Supabase — المفتاح العام (anon) آمن للنشر؛ الحماية في الخادم عبر RLS والدوال */
window.NW_SB={
  url:"",      // مثال: https://xxxx.supabase.co
  anon:""      // Project Settings › API › anon public
};
window.nwSupabase=function(){
  if(!NW_SB.url||!NW_SB.anon||!window.supabase)return null;
  return window._nwsb||(window._nwsb=supabase.createClient(NW_SB.url,NW_SB.anon));
};
