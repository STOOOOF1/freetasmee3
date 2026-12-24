# الأصول والتراخيص

- أنشئت شخصيتا المهندس وVOLT لهذا المشروع في scripts/actors.mjs، وصُدّرتا معًا إلى public/actors.glb. الحركات برمجية في src/actors.ts. تنشأ المدينة وعناصر اللوحة والخامات والمؤثرات داخل src/city.ts وsrc/parts.ts وsrc/board.ts.
- الصور الأربع art1.webp إلى art4.webp مرفقات المستخدم. تُستخدم لخلفيات القوائم وبطاقة المساعد. لا تُمنح رخصة مستقلة لهذه الصور، وعلى الناشر التأكد من حقوق تداولها.
- أصوات المختبر والمولّدات والمصنع (lab وplant وfactory) ومؤثرات الأجهزة (sfx وservo وcontact وbreaker وstartup وtrain وbuzzer) وتعليق VOLT العربي مولّدة للمشروع بواسطة Sound. قُصّت المؤثرات وضُبط مستواها ومُزجت نهايات أصوات الخلفية مع بداياتها لتتكرر بسلاسة. يشغّل Web Audio الملفات محليًا بعد إدخال المستخدم. لا يتضمن المشروع أسرارًا أو رموز وصول أو حالة توليد صوت.
- Three.js r180 — MIT، نسخة الترخيص في licenses/three.txt.
- Lucide — ISC مع إقرارات Feather في licenses/lucide.txt.
- خطا Cairo وOrbitron — SIL Open Font License 1.1 عبر Fontsource. النسختان في licenses/cairo.txt وlicenses/orbitron.txt.
- GSAP 3.13 — [رخصة GreenSock القياسية](https://gsap.com/standard-license) وإشعار الحزمة في licenses/gsap.txt.
- إصدارات أدوات التطوير مثبتة في package-lock.json. لا يتضمن الأرشيف node_modules. تُستعاد الحزم عبر npm ci.
