# 🌧️ خريطة اتفاق المطر — Oman Rain Agreement Map

خريطة تقارن توقعات المطر لأقرب **3 أيام** من **8 نماذج طقس عالمية مجانية**، وتُظهر أين **تتفق** النماذج على المطر في عُمان — لا مجرد أين يتوقع نموذج واحد المطر.

A map that compares 3-day rain forecasts from **8 free global weather models** and shows where the models **agree** on rain in Oman — not just where a single model sees rain.

## الفكرة / The idea

- شبكة من ~185 نقطة موزعة على عُمان.
- لكل نقطة نجمع مجموع المطر لأقرب 3 أيام من: ECMWF (الأوروبي)، ICON (الألماني)، GFS (الأمريكي)، ARPEGE (الفرنسي)، UKMO (البريطاني)، JMA (الياباني)، GEM (الكندي)، CMA (الصيني).
- **الاتفاق** = كم نموذجًا يتوقع 1 مم أو أكثر خلال الفترة.
- عرضان بمفتاح تبديل:
  - **سحب**: طبقة ناعمة متصلة بأسلوب الرادار (أزرق ← أخضر ← أصفر ← برتقالي ← أحمر داكن)، قيمتها = وسيط الكمية × (الاتفاق ÷ 8)، فلا يظهر الأحمر القوي إلا إذا اجتمعت الكمية والاتفاق.
  - **النقاط**: لون النقطة لعدد النماذج المتفقة وحجمها لوسيط الكمية.
- الضغط على أي مكان يعرض توقع كل نموذج لوحده بالمليمتر مع تفصيل الأيام، وقائمة جانبية ترتّب أكثر الأماكن اتفاقًا.

## التشغيل محليًا / Run locally

لا حاجة لأي بناء أو مفاتيح. افتح `index.html` مباشرة، أو شغّل خادمًا بسيطًا:

```bash
python3 -m http.server 8000
# ثم افتح http://localhost:8000
```

No build step and no API keys. Open `index.html` directly, or serve the folder with any static server.

## المصادر / Data sources

- بيانات الطقس: [Open-Meteo](https://open-meteo.com/) — مجانية للاستخدام غير التجاري وبدون مفتاح، مع ذكر المصدر. النماذج: `ecmwf_ifs025`، `icon_seamless`، `gfs_seamless`، `meteofrance_seamless`، `ukmo_seamless`، `jma_seamless`، `gem_seamless`، `cma_grapes_global`.
- الخريطة الأساسية: Esri Dark Gray Canvas — Tiles © Esri, HERE, Garmin, © OpenStreetMap contributors.
- مكتبة الخريطة: [Leaflet](https://leafletjs.com/).

## حدود الدقة / Limitations

- طبقة «سحب» **مستوفاة حسابيًا** بين نقاط الشبكة لتوضيح التوزيع، وليست صورة رادار لحظية ولا تعني دقة على مستوى الحي أو الوادي.
- النماذج العالمية دقتها عشرات الكيلومترات؛ أمطار الصيف الحرارية المحلية في عُمان قد تظهر أو تختفي بين تحديث وآخر.
- الاتفاق بين النماذج يرفع الثقة ولا يضمن المطر. التنبيهات الرسمية من الأرصاد العُمانية هي المرجع عند الحالات الجوية.

## الترخيص / License

MIT — انظر [LICENSE](LICENSE).
