export const DEFAULT_SCHEDULE_LOCATION = {
  country: 'مصر',
  city: 'القاهرة',
  timezone: 'Africa/Cairo',
};

export const COUNTRY_TIMEZONES = [
  {
    country: 'مصر',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'القاهرة', timezone: 'Africa/Cairo' },
      { name: 'الجيزة', timezone: 'Africa/Cairo' },
      { name: 'الإسكندرية', timezone: 'Africa/Cairo' },
      { name: 'القليوبية', timezone: 'Africa/Cairo' },
      { name: 'الدقهلية', timezone: 'Africa/Cairo' },
      { name: 'الشرقية', timezone: 'Africa/Cairo' },
      { name: 'الغربية', timezone: 'Africa/Cairo' },
      { name: 'المنوفية', timezone: 'Africa/Cairo' },
      { name: 'البحيرة', timezone: 'Africa/Cairo' },
      { name: 'كفر الشيخ', timezone: 'Africa/Cairo' },
      { name: 'دمياط', timezone: 'Africa/Cairo' },
      { name: 'بورسعيد', timezone: 'Africa/Cairo' },
      { name: 'الإسماعيلية', timezone: 'Africa/Cairo' },
      { name: 'السويس', timezone: 'Africa/Cairo' },
      { name: 'الفيوم', timezone: 'Africa/Cairo' },
      { name: 'بني سويف', timezone: 'Africa/Cairo' },
      { name: 'المنيا', timezone: 'Africa/Cairo' },
      { name: 'أسيوط', timezone: 'Africa/Cairo' },
      { name: 'سوهاج', timezone: 'Africa/Cairo' },
      { name: 'قنا', timezone: 'Africa/Cairo' },
      { name: 'الأقصر', timezone: 'Africa/Cairo' },
      { name: 'أسوان', timezone: 'Africa/Cairo' },
      { name: 'البحر الأحمر', timezone: 'Africa/Cairo' },
      { name: 'مطروح', timezone: 'Africa/Cairo' },
      { name: 'شمال سيناء', timezone: 'Africa/Cairo' },
      { name: 'جنوب سيناء', timezone: 'Africa/Cairo' },
      { name: 'الوادي الجديد', timezone: 'Africa/Cairo' },
    ],
  },
  {
    country: 'السعودية',
    subdivisionLabel: 'المنطقة / المدينة',
    regions: [
      { name: 'الرياض', timezone: 'Asia/Riyadh' },
      { name: 'جدة', timezone: 'Asia/Riyadh' },
      { name: 'مكة المكرمة', timezone: 'Asia/Riyadh' },
      { name: 'المدينة المنورة', timezone: 'Asia/Riyadh' },
      { name: 'الدمام / الشرقية', timezone: 'Asia/Riyadh' },
      { name: 'الخبر', timezone: 'Asia/Riyadh' },
      { name: 'الطائف', timezone: 'Asia/Riyadh' },
      { name: 'أبها / عسير', timezone: 'Asia/Riyadh' },
      { name: 'القصيم', timezone: 'Asia/Riyadh' },
      { name: 'تبوك', timezone: 'Asia/Riyadh' },
    ],
  },
  {
    country: 'الإمارات',
    subdivisionLabel: 'الإمارة / المدينة',
    regions: [
      { name: 'دبي', timezone: 'Asia/Dubai' },
      { name: 'أبوظبي', timezone: 'Asia/Dubai' },
      { name: 'الشارقة', timezone: 'Asia/Dubai' },
      { name: 'عجمان', timezone: 'Asia/Dubai' },
      { name: 'رأس الخيمة', timezone: 'Asia/Dubai' },
      { name: 'الفجيرة', timezone: 'Asia/Dubai' },
      { name: 'أم القيوين', timezone: 'Asia/Dubai' },
      { name: 'العين', timezone: 'Asia/Dubai' },
    ],
  },
  {
    country: 'الكويت',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'مدينة الكويت', timezone: 'Asia/Kuwait' },
      { name: 'حولي', timezone: 'Asia/Kuwait' },
      { name: 'الفروانية', timezone: 'Asia/Kuwait' },
      { name: 'الأحمدي', timezone: 'Asia/Kuwait' },
      { name: 'الجهراء', timezone: 'Asia/Kuwait' },
      { name: 'مبارك الكبير', timezone: 'Asia/Kuwait' },
    ],
  },
  {
    country: 'قطر',
    subdivisionLabel: 'البلدية / المدينة',
    regions: [
      { name: 'الدوحة', timezone: 'Asia/Qatar' },
      { name: 'الريان', timezone: 'Asia/Qatar' },
      { name: 'الوكرة', timezone: 'Asia/Qatar' },
      { name: 'الخور', timezone: 'Asia/Qatar' },
    ],
  },
  {
    country: 'البحرين',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'المنامة / العاصمة', timezone: 'Asia/Bahrain' },
      { name: 'المحرق', timezone: 'Asia/Bahrain' },
      { name: 'الشمالية', timezone: 'Asia/Bahrain' },
      { name: 'الجنوبية', timezone: 'Asia/Bahrain' },
    ],
  },
  {
    country: 'عُمان',
    subdivisionLabel: 'المحافظة / الولاية',
    regions: [
      { name: 'مسقط', timezone: 'Asia/Muscat' },
      { name: 'صلالة / ظفار', timezone: 'Asia/Muscat' },
      { name: 'صحار', timezone: 'Asia/Muscat' },
      { name: 'نزوى', timezone: 'Asia/Muscat' },
    ],
  },
  {
    country: 'الأردن',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'عمّان', timezone: 'Asia/Amman' },
      { name: 'إربد', timezone: 'Asia/Amman' },
      { name: 'الزرقاء', timezone: 'Asia/Amman' },
      { name: 'العقبة', timezone: 'Asia/Amman' },
      { name: 'مادبا', timezone: 'Asia/Amman' },
    ],
  },
  {
    country: 'فلسطين',
    subdivisionLabel: 'المحافظة / المدينة',
    regions: [
      { name: 'القدس', timezone: 'Asia/Hebron' },
      { name: 'رام الله', timezone: 'Asia/Hebron' },
      { name: 'نابلس', timezone: 'Asia/Hebron' },
      { name: 'الخليل', timezone: 'Asia/Hebron' },
      { name: 'غزة', timezone: 'Asia/Gaza' },
    ],
  },
  {
    country: 'لبنان',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'بيروت', timezone: 'Asia/Beirut' },
      { name: 'جبل لبنان', timezone: 'Asia/Beirut' },
      { name: 'طرابلس / الشمال', timezone: 'Asia/Beirut' },
      { name: 'صيدا / الجنوب', timezone: 'Asia/Beirut' },
      { name: 'زحلة / البقاع', timezone: 'Asia/Beirut' },
    ],
  },
  {
    country: 'سوريا',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'دمشق', timezone: 'Asia/Damascus' },
      { name: 'حلب', timezone: 'Asia/Damascus' },
      { name: 'حمص', timezone: 'Asia/Damascus' },
      { name: 'اللاذقية', timezone: 'Asia/Damascus' },
      { name: 'حماة', timezone: 'Asia/Damascus' },
    ],
  },
  {
    country: 'العراق',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'بغداد', timezone: 'Asia/Baghdad' },
      { name: 'البصرة', timezone: 'Asia/Baghdad' },
      { name: 'أربيل', timezone: 'Asia/Baghdad' },
      { name: 'الموصل / نينوى', timezone: 'Asia/Baghdad' },
      { name: 'النجف', timezone: 'Asia/Baghdad' },
      { name: 'كربلاء', timezone: 'Asia/Baghdad' },
    ],
  },
  {
    country: 'اليمن',
    subdivisionLabel: 'المحافظة',
    regions: [
      { name: 'صنعاء', timezone: 'Asia/Aden' },
      { name: 'عدن', timezone: 'Asia/Aden' },
      { name: 'تعز', timezone: 'Asia/Aden' },
      { name: 'الحديدة', timezone: 'Asia/Aden' },
      { name: 'حضرموت', timezone: 'Asia/Aden' },
    ],
  },
  {
    country: 'السودان',
    subdivisionLabel: 'الولاية',
    regions: [
      { name: 'الخرطوم', timezone: 'Africa/Khartoum' },
      { name: 'بورتسودان / البحر الأحمر', timezone: 'Africa/Khartoum' },
      { name: 'ود مدني / الجزيرة', timezone: 'Africa/Khartoum' },
    ],
  },
  {
    country: 'ليبيا',
    subdivisionLabel: 'المدينة / المقاطعة',
    regions: [
      { name: 'طرابلس', timezone: 'Africa/Tripoli' },
      { name: 'بنغازي', timezone: 'Africa/Tripoli' },
      { name: 'مصراتة', timezone: 'Africa/Tripoli' },
      { name: 'سبها', timezone: 'Africa/Tripoli' },
    ],
  },
  {
    country: 'تونس',
    subdivisionLabel: 'الولاية',
    regions: [
      { name: 'تونس', timezone: 'Africa/Tunis' },
      { name: 'صفاقس', timezone: 'Africa/Tunis' },
      { name: 'سوسة', timezone: 'Africa/Tunis' },
      { name: 'قابس', timezone: 'Africa/Tunis' },
    ],
  },
  {
    country: 'الجزائر',
    subdivisionLabel: 'الولاية',
    regions: [
      { name: 'الجزائر', timezone: 'Africa/Algiers' },
      { name: 'وهران', timezone: 'Africa/Algiers' },
      { name: 'قسنطينة', timezone: 'Africa/Algiers' },
      { name: 'عنابة', timezone: 'Africa/Algiers' },
    ],
  },
  {
    country: 'المغرب',
    subdivisionLabel: 'الجهة / المدينة',
    regions: [
      { name: 'الدار البيضاء', timezone: 'Africa/Casablanca' },
      { name: 'الرباط', timezone: 'Africa/Casablanca' },
      { name: 'مراكش', timezone: 'Africa/Casablanca' },
      { name: 'فاس', timezone: 'Africa/Casablanca' },
      { name: 'طنجة', timezone: 'Africa/Casablanca' },
      { name: 'أكادير', timezone: 'Africa/Casablanca' },
    ],
  },
  {
    country: 'تركيا',
    subdivisionLabel: 'الولاية / المدينة',
    regions: [
      { name: 'إسطنبول', timezone: 'Europe/Istanbul' },
      { name: 'أنقرة', timezone: 'Europe/Istanbul' },
      { name: 'إزمير', timezone: 'Europe/Istanbul' },
      { name: 'أنطاليا', timezone: 'Europe/Istanbul' },
      { name: 'غازي عنتاب', timezone: 'Europe/Istanbul' },
    ],
  },
  {
    country: 'المملكة المتحدة',
    subdivisionLabel: 'المقاطعة / المدينة',
    regions: [
      { name: 'لندن', timezone: 'Europe/London' },
      { name: 'مانشستر', timezone: 'Europe/London' },
      { name: 'برمنغهام', timezone: 'Europe/London' },
      { name: 'إدنبرة', timezone: 'Europe/London' },
    ],
  },
  {
    country: 'ألمانيا',
    subdivisionLabel: 'الولاية / المدينة',
    regions: [
      { name: 'برلين', timezone: 'Europe/Berlin' },
      { name: 'ميونخ / بافاريا', timezone: 'Europe/Berlin' },
      { name: 'فرانكفورت', timezone: 'Europe/Berlin' },
      { name: 'هامبورغ', timezone: 'Europe/Berlin' },
    ],
  },
  {
    country: 'فرنسا',
    subdivisionLabel: 'المقاطعة / المدينة',
    regions: [
      { name: 'باريس', timezone: 'Europe/Paris' },
      { name: 'ليون', timezone: 'Europe/Paris' },
      { name: 'مرسيليا', timezone: 'Europe/Paris' },
      { name: 'نيس', timezone: 'Europe/Paris' },
    ],
  },
  {
    country: 'إيطاليا',
    subdivisionLabel: 'المقاطعة / المدينة',
    regions: [
      { name: 'روما', timezone: 'Europe/Rome' },
      { name: 'ميلانو', timezone: 'Europe/Rome' },
      { name: 'نابولي', timezone: 'Europe/Rome' },
    ],
  },
  {
    country: 'إسبانيا',
    subdivisionLabel: 'المقاطعة / المدينة',
    regions: [
      { name: 'مدريد', timezone: 'Europe/Madrid' },
      { name: 'برشلونة / كتالونيا', timezone: 'Europe/Madrid' },
      { name: 'إشبيلية / الأندلس', timezone: 'Europe/Madrid' },
      { name: 'جزر الكناري', timezone: 'Atlantic/Canary' },
    ],
  },
  {
    country: 'الولايات المتحدة',
    subdivisionLabel: 'الولاية / المقاطعة',
    regions: [
      { name: 'نيويورك / واشنطن (الشرقي)', timezone: 'America/New_York' },
      { name: 'فلوريدا - ميامي (الشرقي)', timezone: 'America/New_York' },
      { name: 'تكساس - هيوستن / شيكاغو (الأوسط)', timezone: 'America/Chicago' },
      { name: 'كولورادو - دنفر (الجبلي)', timezone: 'America/Denver' },
      { name: 'كاليفورنيا - لوس أنجلوس (الهادئ)', timezone: 'America/Los_Angeles' },
      { name: 'ألاسكا - أنكوراج', timezone: 'America/Anchorage' },
      { name: 'هاواي - هونولولو', timezone: 'Pacific/Honolulu' },
    ],
  },
  {
    country: 'كندا',
    subdivisionLabel: 'المقاطعة / المدينة',
    regions: [
      { name: 'أونتاريو - تورونتو / أوتاوا', timezone: 'America/Toronto' },
      { name: 'كيبيك - مونتريال', timezone: 'America/Toronto' },
      { name: 'ألبرتا - كالجاري', timezone: 'America/Edmonton' },
      { name: 'كولومبيا البريطانية - فانكوفر', timezone: 'America/Vancouver' },
    ],
  },
  {
    country: 'أستراليا',
    subdivisionLabel: 'الولاية / المدينة',
    regions: [
      { name: 'نيو ساوث ويلز - سيدني', timezone: 'Australia/Sydney' },
      { name: 'فيكتوريا - ملبورن', timezone: 'Australia/Melbourne' },
      { name: 'كوينزلاند - بريزبان', timezone: 'Australia/Brisbane' },
      { name: 'أستراليا الغربية - بيرث', timezone: 'Australia/Perth' },
    ],
  },
  {
    country: 'ماليزيا',
    subdivisionLabel: 'الولاية / المدينة',
    regions: [
      { name: 'كوالالمبور', timezone: 'Asia/Kuala_Lumpur' },
      { name: 'بينانغ', timezone: 'Asia/Kuala_Lumpur' },
      { name: 'جوهور بهرو', timezone: 'Asia/Kuala_Lumpur' },
    ],
  },
  {
    country: 'إندونيسيا',
    subdivisionLabel: 'المقاطعة / المدينة',
    regions: [
      { name: 'جاكرتا / باندونغ (غرب إندونيسيا)', timezone: 'Asia/Jakarta' },
      { name: 'بالي / ماكاسار (وسط إندونيسيا)', timezone: 'Asia/Makassar' },
    ],
  },
  {
    country: 'البرازيل',
    subdivisionLabel: 'الولاية / المدينة',
    regions: [
      { name: 'ساو باولو / ريو دي جانيرو', timezone: 'America/Sao_Paulo' },
      { name: 'أمازوناس - ماناوس', timezone: 'America/Manaus' },
    ],
  },
  {
    country: 'روسيا',
    subdivisionLabel: 'المقاطعة / المدينة',
    regions: [
      { name: 'موسكو / سانت بطرسبرغ', timezone: 'Europe/Moscow' },
      { name: 'يكاترينبورغ', timezone: 'Asia/Yekaterinburg' },
      { name: 'نوفوسيبيرسك', timezone: 'Asia/Novosibirsk' },
    ],
  },
];

export function isValidIanaTimezone(tz) {
  if (typeof tz !== 'string' || !tz.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz.trim() }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getCountryEntry(countryName) {
  const clean = String(countryName || '').trim();
  const found = COUNTRY_TIMEZONES.find((c) => c.country === clean);
  return found || COUNTRY_TIMEZONES[0];
}

export function findRegion(countryName, cityName) {
  const entry = getCountryEntry(countryName);
  const cleanCity = String(cityName || '').trim();
  const region =
    entry.regions.find((r) => r.name === cleanCity) || entry.regions[0];
  return {
    country: entry.country,
    subdivisionLabel: entry.subdivisionLabel || 'المحافظة / المدينة',
    city: region.name,
    timezone: region.timezone,
  };
}

export function formatNowInTimezone(timezone, date = new Date()) {
  const tz = isValidIanaTimezone(timezone)
    ? timezone.trim()
    : DEFAULT_SCHEDULE_LOCATION.timezone;
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return '';
  }
}
