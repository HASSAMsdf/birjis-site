// Guided tours (BRIEF: workstream_wow). Each step: parts to highlight, a mode, and a short Arabic text in our own words.
// Numbers are never written here (they live in lessons as {{fact:}}); each tour links to its lesson.
export const TOURS = [
  { id: "walkaround", lesson: "P069", title: "الفحص الخارجي قبل الطيران", steps: [
    { parts: ["cabin_door"], mode: "normal", text: "ابدأ من باب الطيار: تأكد من الوثائق والمفاتيح، ومن أن المفتاح الرئيسي مطفأ قبل أن تدور حول الطائرة." },
    { parts: ["wing_flaps", "aileron"], mode: "normal", text: "الجناح الأيسر من الخلف: افحص القلّابات والجُنيح ومفاصلهما، وحرّك الجُنيح لترى حركته حرّة." },
    { parts: ["fuel_filler_cap", "fuel_sampler_drain"], mode: "normal", text: "تحقق بعينك من كمية الوقود وأغلق الغطاء جيداً، ثم خذ عينة من كل نقطة تصريف وافحص اللون والماء والشوائب." },
    { parts: ["pitot_static", "wingtip"], mode: "normal", text: "أنبوب بيتو تحت الجناح الأيسر يجب أن يكون نظيفاً بلا غطاء، ومدخل منبه الانهيار على الحافة الأمامية سليماً." },
    { parts: ["horizontal_stabilizer", "elevator", "rudder", "elevator_trim_tab"], mode: "normal", text: "الذيل: افحص المثبتين ودفتي الارتفاع والاتجاه ولسان الموازنة، وابحث عن تشققات أو مسامير مفقودة." },
    { parts: ["propeller", "spinner", "cowling_baffling"], mode: "normal", text: "المقدمة: المروحة بلا خدوش أو تشققات، والمخروط ثابت، ومداخل الهواء نظيفة، ثم افحص الزيت بالمقياس." },
    { parts: ["nose_gear_strut", "nose_wheel_tire", "main_wheel_tire", "main_gear_strut"], mode: "normal", text: "العجلات: ضغط الإطارات وحالتها، وتمدد دعامة العجلة الأمامية، وعدم وجود تسرب من المكابح." },
  ] },
  { id: "fuel", lesson: "E074", title: "رحلة الوقود من الخزان إلى الفوهة", flow: true, steps: [
    { parts: ["fuel_tank", "fuel_filler_cap", "fuel_vent_line"], mode: "system:fuel", text: "الوقود محفوظ في خزانين داخل الجناحين، وخط التهوية يسمح للهواء بالدخول مكان الوقود المستهلك." },
    { parts: ["fuel_selector_valve", "fuel_reservoir_tank"], mode: "system:fuel", text: "ينزل الوقود بالجاذبية إلى منتقي الخزان (يساراً، يميناً، أو كلاهما)، ثم إلى خزان احتياطي صغير تحت الأرضية." },
    { parts: ["aux_fuel_pump", "fuel_shutoff_valve", "fuel_strainer"], mode: "system:fuel", text: "المضخة الكهربائية الإضافية تساعد عند التشغيل، ثم صمام القطع يفتح ويغلق التدفق كله، ثم المصفاة عند الجدار الناري تحجز الماء والشوائب." },
    { parts: ["engine_fuel_pump"], mode: "system:fuel", text: "بعد المصفاة تأتي المضخة الميكانيكية التي يديرها المحرك، وهي التي تغذّيه أثناء العمل." },
    { parts: ["fuel_air_control_unit", "fuel_distribution_valve", "fuel_injection_nozzle"], mode: "system:fuel", text: "وحدة التحكم تقيس الوقود حسب الهواء والخانق والخليط، والمشعب يوزّعه بالتساوي على فوهة لكل أسطوانة." },
  ] },
  { id: "cables", lesson: "E047", title: "من المقود إلى السطح: كابلات التحكم", steps: [
    { parts: ["control_wheel", "rudder_pedals"], mode: "system:controls", text: "يبدأ كل شيء من يدَي الطيار وقدميه: المقود للجُنيحات ودفة الارتفاع، والدواسات لدفة الاتجاه." },
    { parts: ["control_cable", "pulley", "turnbuckle"], mode: "system:controls", text: "تنقل كابلات فولاذية الحركة عبر بكرات تغيّر اتجاهها، ووصلات شد تضبط توترها." },
    { parts: ["bellcrank", "aileron"], mode: "system:controls", text: "في الجناح يحوّل الذراع الزاوي سحب الكابل إلى حركة الجُنيح: أحدهما يصعد والآخر ينزل." },
    { parts: ["elevator", "rudder", "elevator_trim_tab"], mode: "system:controls", text: "في الذيل تحرّك الكابلات دفتي الارتفاع والاتجاه، ولسان الموازنة يخفف الضغط عن يد الطيار." },
  ] },
  { id: "electrical", lesson: "E091", title: "النظام الكهربائي", steps: [
    { parts: ["battery", "master_avionics_switches"], mode: "system:electrical", text: "البطارية مصدر الكهرباء قبل التشغيل، والمفتاح الرئيسي يوصلها بالنظام، ومفتاح الإلكترونيات يحمي الأجهزة الحساسة." },
    { parts: ["alternator_belt", "alternator_control_unit"], mode: "system:electrical", text: "بعد التشغيل يولّد المولد المتناوب الكهرباء ويشحن البطارية، ووحدة التحكم تنظّم جهده." },
    { parts: ["power_distribution_jbox", "external_power_receptacle"], mode: "system:electrical", text: "وحدة التوزيع تربط المصادر بالنواقل والقواطع، ومقبس الطاقة الخارجية يسمح بتشغيل الأنظمة على الأرض." },
    { parts: ["g1000_displays_gi275", "pitot_static"], mode: "system:instruments", text: "النواقل تغذّي الشاشات والراديو والأضواء وتسخين أنبوب بيتو، وكل حمل محمي بقاطع دائرة." },
  ] },
  { id: "engine", lesson: "E063", title: "داخل محرك IO-360", lab: true, steps: [
    { parts: ["crankcase", "cylinder_assembly"], mode: "lab", text: "أربع أسطوانات متقابلة أفقياً حول علبة المرفق: كل اثنتين متقابلتين تتوازنان." },
    { parts: ["crankshaft", "connecting_rod", "piston_rings"], mode: "lab", text: "المكبس ينزلق في الأسطوانة، وذراع التوصيل يحوّل حركته المستقيمة إلى دوران عمود المرفق الذي يدير المروحة." },
    { parts: ["camshaft", "valves", "rocker_box_cover"], mode: "lab", text: "عمود الكامات يدور بنصف سرعة عمود المرفق ويفتح صمامات السحب والعادم في توقيتها." },
    { parts: ["magnetos", "spark_plug", "ignition_harness"], mode: "lab", text: "مغناطيسان مستقلان يرسلان الشرارة عبر حزمة الأسلاك إلى شمعتين في كل أسطوانة: ازدواج للأمان." },
    { parts: ["oil_sump_screen", "oil_pump", "oil_filter"], mode: "lab", text: "الزيت في الحوض تسحبه المضخة عبر المصفاة، ويمر بالمرشح ليصل إلى المحامل والجدران ثم يعود." },
  ] },
];
