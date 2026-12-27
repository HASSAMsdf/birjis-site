# توسعة السيسنا 172، القائمة 3: توسعة أخيرة (مسودة Claude)

> **هذه مو ملف المالك.** ملف `C172-EXPANSION-3-MORE.md` ما وصل، والمالك أمر بالمرحلة 11 بلا سؤال (2026-12-23)، فالقائمة كتبتها أنا من فهارس كتب FAA العامة ومن دليلَي معلومات 172S، وانقارنت آلياً بكل عناوين الدروس والقطع الموجودة وبالقائمتين 1 و2.
> إذا وصل ملف المالك، يمشي هو، واللي انكتب من هنا يبقى برقمه.
> العدد حسب برومت 11: 67 درساً و230 قطعة، وبعدها المجموع 580 درساً و630 قطعة.
> الأولوية 1: الوحدات E28 وE29 وP27 وP28. الأولوية 2: E30 وE31 وP29 وP30. الأولوية 3: E32 وP31. الترتيب المكتوب هو ترتيب الشغل.

## قواعد هذا الملف

- أغلب الدروس عامة، ومثالها على السيسنا: المثال ينكتب من الدرس الموجود المذكور بعمود «مثال السيسنا»، ولا ينعاد شرحه.
- عمود المرجع تلميح: يتأكد الكاتب إن الموضوع موجود بالفصل قبل ما يستشهد بيه.
- القطع: عمود «الظهور» و«الأم» تخمين مني، ويتأكدون من المصدر قبل الرسم. القطعة اللي ما يثبت وجودها بطراز 172S حالتها `blocked`، بلا رسم وبلا بطاقة.
- الظهور: `EXT` من بره، `CABIN` من داخل المقصورة، `COWL` بفتح غطاء المحرك، `PANEL` بفتح لوحة، `TEARDOWN` بتفكيك القطعة الأم.
- القطعة الصغيرة المتكررة (برغي، برشام، سلك أمان) تنرسم بمكان واحد حقيقي معروف، وبطاقتها تكول إنها موجودة بأماكن ثانية.
- الوحدة E32 تشرح أنظمة ما موجودة بهذه الطائرة: الدرس يكول هالشي بأول سطر.
- الحالة وترتيب الدفعات: `docs/C172-EXPANSION-PROGRESS.md`. العناصر اللي دخلت الكتالوج: `content/catalog/expansion.json`.

## دروس الصيانة

<expansion_engineer_lessons>
الوحدة E28: البراغي والأنابيب والكابلات
E252 | Reading the marks on a bolt head | قراءة العلامات على رأس البرغي | GEN ch7 | مثال السيسنا: E028
E253 | Grip length and washers | طول الساق الملساء والحلقات | GEN ch7 | مثال السيسنا: E028
E254 | Self-locking nuts and where they are not used | الصواميل ذاتية القفل وأين لا تُستعمل | GEN ch7 | مثال السيسنا: E028
E255 | Quarter-turn fasteners | مثبتات ربع اللفة | GEN ch7 | مثال السيسنا: E070
E256 | Flared and flareless tube fittings | وصلات الأنابيب المفلطحة وغير المفلطحة | GEN ch9 | مثال السيسنا: E032
E257 | Installing a flexible hose without twist or chafing | تركيب خرطوم مرن بلا التواء ولا احتكاك | GEN ch9 | مثال السيسنا: E032
E258 | Colour bands on fluid lines | أشرطة الألوان على أنابيب السوائل | GEN ch9 | مثال السيسنا: E032
E259 | Control cable strands and swaged terminals | أسلاك كابل التحكم ونهاياته المكبوسة | GEN ch7 | مثال السيسنا: E052
الوحدة E29: التآكل والطلاء والمواد
E260 | Dissimilar metals: galvanic corrosion | معدنان مختلفان: التآكل الغلفاني | GEN ch8 | مثال السيسنا: E033
E261 | Filiform corrosion under the paint | التآكل الخيطي تحت الطلاء | GEN ch8 | مثال السيسنا: E033
E262 | Removing corrosion and protecting the metal again | إزالة التآكل وحماية المعدن من جديد | GEN ch8 | مثال السيسنا: E033
E263 | Primer and topcoat | طبقة الأساس وطبقة الطلاء الأخيرة | AF ch8 | مثال السيسنا: E046
E264 | Crazing, scratches and cracks in acrylic windows | التشقق الشعري والخدوش والشقوق في الشبابيك الأكريليك | AF ch4 | مثال السيسنا: E043
E265 | Composite layers and the tap test | طبقات المواد المركبة وفحص النقر | AF ch7 | مثال السيسنا: E045
الوحدة E30: الوثائق والإنسان
E266 | Service bulletin, service letter and AD: the difference | الفرق بين نشرة الخدمة ورسالة الخدمة وتوجيه الصلاحية | GEN ch2 | مثال السيسنا: E006
E267 | The special flight permit | تصريح الطيران الخاص | GEN ch2 | مثال السيسنا: E009
E268 | The check flight after maintenance | رحلة الفحص بعد الصيانة | GEN ch2 | مثال السيسنا: E005
E269 | The dirty dozen: twelve causes of maintenance errors | الدزينة القذرة: اثنا عشر سبباً لأخطاء الصيانة | GEN ch14 | مثال السيسنا: E037
E270 | The SHEL model: person, paper, tool and place | نموذج شِل: الإنسان والورق والأداة والمكان | GEN ch14 | مثال السيسنا: E037
E271 | The error chain: slices of cheese | سلسلة الأخطاء: شرائح الجبن | GEN ch14 | مثال السيسنا: E037
الوحدة E31: الكهرباء والاتصال
E272 | Kirchhoff's two laws | قانونا كيرشوف | GEN ch12 | مثال السيسنا: E131
E273 | Transistors and LEDs | الترانزستور والصمام الضوئي | GEN ch12 | مثال السيسنا: E093
E274 | Binary numbers in a digital airplane | الأعداد الثنائية في طائرة رقمية | AF ch10 | مثال السيسنا: E096
E275 | Data buses: how the boxes talk | ناقل البيانات: كيف تتكلم الوحدات | AF ch10 | مثال السيسنا: E096
E276 | Radio waves and frequency bands | موجات الراديو ونطاقات التردد | AF ch11 | مثال السيسنا: E096
E277 | Antennas: length, direction and ground plane | الهوائيات: الطول والاتجاه والسطح الأرضي | AF ch11 | مثال السيسنا: E096
E278 | The coaxial cable | الكابل المحوري | AF ch11 | مثال السيسنا: E096
E279 | How an autopilot servo moves a control | كيف تحرك مؤازرة الطيار الآلي سطح التحكم | AF ch10 | مثال السيسنا: E047
الوحدة E32: أنظمة لا توجد في سيسنا 172S
E280 | Supplemental oxygen: why this airplane has none built in | الأكسجين الإضافي: لماذا لا يوجد مدمجاً هنا | AF ch16 | مثال السيسنا: E081
E281 | Why some airplanes are pressurized | لماذا تُضغط مقصورة بعض الطائرات | AF ch16 | مثال السيسنا: E081
E282 | Retractable gear and what fixed gear saves | العجلات القابلة للطي وما توفره العجلات الثابتة | AF ch13 | مثال السيسنا: E055
E283 | Ice protection: anti-ice and deice | الحماية من الجليد: المنع والإزالة | AF ch15 | مثال السيسنا: E094
E284 | Fire and overheat detectors | كواشف الحريق والسخونة الزائدة | AF ch17 | مثال السيسنا: E099
</expansion_engineer_lessons>

## دروس الطيران

<expansion_pilot_lessons>
الوحدة P27: الأضواء والليل
P263 | PAPI and VASI colours on the glidepath | ألوان مؤشرات مسار النزول | AIM 2-1-2 | مثال السيسنا: P077
P264 | Pilot-controlled runway lights | أضواء المدرج التي يشغلها الطيار | AIM 2-1-8 | مثال السيسنا: P093
P265 | Airplane lights at night: which way is it going? | أضواء الطائرة ليلاً: إلى أين تتجه؟ | AFH ch11 | مثال السيسنا: P093
P266 | Engine failure at night | توقف المحرك ليلاً | AFH ch11 | مثال السيسنا: P095
الوحدة P28: الكلام مع المراقب
P267 | Clock positions: where is the traffic? | مواقع الساعة: أين الطائرة الأخرى؟ | AIM 4-1-15 | مثال السيسنا: P061
P268 | A clearance, and the word «unable» | التصريح، وكلمة «لا أستطيع» | AIM 4-4-1 | مثال السيسنا: P064
P269 | Line up and wait | ادخل المدرج وانتظر | AIM 5-2-5 | مثال السيسنا: P066
P270 | Land and hold short | اهبط وقف قبل التقاطع | AIM 4-3-11 | مثال السيسنا: P066
P271 | Mayday and pan-pan | نداء الاستغاثة ونداء الاستعجال | AIM 6-3-1 | مثال السيسنا: P094
P272 | Taxi instructions and progressive taxi | تعليمات الدرج والدرج خطوة بخطوة | AIM 4-3-18 | مثال السيسنا: P073
P273 | The airport entry in the Chart Supplement | صفحة المطار في ملحق الخرائط | AIM 9-1-4 | مثال السيسنا: P058
الوحدة P29: البيئة والحمل
P274 | Cold weather: preheat and starting | الجو البارد: التسخين المسبق والتشغيل | PHAK ch7 | مثال السيسنا: P072
P275 | Hot weather: the engine and the people | الجو الحار: المحرك والناس | PHAK ch17 | مثال السيسنا: P040
P276 | Leaning the mixture as altitude changes | إفقار الخليط مع تغير الارتفاع | PHAK ch7 | مثال السيسنا: P019
P277 | Mountain flying: ridges, valleys and a way out | الطيران الجبلي: القمم والوديان وطريق الخروج | AIM 7-6-7 | مثال السيسنا: P041
P278 | Flying over water: distance from shore | الطيران فوق الماء: البعد عن الشاطئ | AIM 6-3-3 | مثال السيسنا: P095
P279 | Baggage: weight, tie-down and shifting | الأمتعة: الوزن والتثبيت والانزلاق | PHAK ch10 | مثال السيسنا: P038
P280 | How fuel burn moves the center of gravity | كيف يحرك حرق الوقود مركز الثقل | PHAK ch10 | مثال السيسنا: P039
الوحدة P30: القرار والإنسان
P281 | The DECIDE model | نموذج القرار من ست خطوات | PHAK ch2 | مثال السيسنا: P099
P282 | Perceive, process, perform | أدرك، حلّل، نفّذ | RMH ch2 | مثال السيسنا: P099
P283 | The flight risk assessment form | استمارة تقييم مخاطر الرحلة | RMH ch4 | مثال السيسنا: P052
P284 | Plan continuation bias | الإصرار على الخطة | RMH ch6 | مثال السيسنا: P052
P285 | Distraction and the sterile flight deck | التشتت والقمرة الهادئة | AFH ch1 | مثال السيسنا: P071
P286 | Watching the autopilot: automation management | مراقبة الطيار الآلي: إدارة الأتمتة | PHAK ch2 | مثال السيسنا: P034
P287 | Stress and performance | الضغط النفسي والأداء | PHAK ch17 | مثال السيسنا: P100
P288 | Flying after scuba diving or giving blood | الطيران بعد الغوص أو التبرع بالدم | AIM 8-1-2 | مثال السيسنا: P100
P289 | Carbon monoxide: signs and actions | أول أكسيد الكربون: العلامات والتصرف | PHAK ch17 | مثال السيسنا: P027
الوحدة P31: الأجهزة: البداية
P290 | Cross-check: scanning the instruments | المسح المتقاطع للأجهزة | IFH ch6 | مثال السيسنا: P092
P291 | Scan errors: fixation, omission and emphasis | أخطاء المسح: التثبيت والإهمال والتركيز الزائد | IFH ch6 | مثال السيسنا: P092
P292 | Control and performance: set, check, adjust | التحكم والأداء: اضبط، تأكد، عدّل | IFH ch6 | مثال السيسنا: P092
P293 | The standard-rate turn | الدوران بالمعدل القياسي | IFH ch7 | مثال السيسنا: P109
P294 | Flying on the standby instruments | الطيران على الأجهزة الاحتياطية | IFH ch7 | مثال السيسنا: P029
P295 | The ILS: localizer and glide slope | نظام الهبوط بالأجهزة: محدد المدرج ومنحدر النزول | IFH ch9 | مثال السيسنا: P056
P296 | The holding pattern: its shape | نمط الانتظار: شكله | IFH ch10 | مثال السيسنا: P063
</expansion_pilot_lessons>

## القطع

الأعمدة: الرقم | المعرّف | الإنجليزي | العربي | ATA | الظهور | القطعة الأم

<expansion_parts>
EE. الجناح: الصفائح والأضلاع والمسامير
401 | wing_leading_edge_skin | Wing leading edge skin | صفيحة الحافة الأمامية للجناح | 57 | EXT | wing_skin
402 | wing_nose_rib | Wing nose rib | ضلع مقدمة الجناح | 57 | TEARDOWN | wing_rib
403 | wing_trailing_rib | Wing trailing edge rib | ضلع مؤخرة الجناح | 57 | TEARDOWN | wing_rib
404 | wing_root_rib | Wing root rib | ضلع جذر الجناح | 57 | TEARDOWN | wing_rib
405 | spar_web | Spar web | جذع العارضة | 57 | TEARDOWN | front_spar
406 | spar_cap | Spar cap | شفة العارضة | 57 | TEARDOWN | front_spar
407 | wing_attach_bolt | Wing attach bolt | برغي ربط الجناح | 57 | PANEL | front_spar
408 | strut_tube | Wing strut tube | أنبوب دعامة الجناح | 57 | EXT | wing_strut
409 | strut_end_fitting | Wing strut end fitting | وصلة طرف دعامة الجناح | 57 | PANEL | wing_strut
410 | strut_upper_bolt | Wing strut upper bolt | البرغي العلوي لدعامة الجناح | 57 | PANEL | wing_strut
411 | strut_lower_bolt | Wing strut lower bolt | البرغي السفلي لدعامة الجناح | 57 | PANEL | wing_strut
412 | aileron_skin | Aileron skin | صفيحة الجنيح | 57 | EXT | aileron
413 | aileron_spar | Aileron spar | عارضة الجنيح | 57 | TEARDOWN | aileron
414 | aileron_rib | Aileron rib | ضلع الجنيح | 57 | TEARDOWN | aileron
415 | aileron_hinge_pin | Aileron hinge pin | مسمار مفصل الجنيح | 27 | TEARDOWN | aileron_hinge
416 | flap_skin | Flap skin | صفيحة القلاب | 57 | EXT | wing_flaps
417 | flap_spar | Flap spar | عارضة القلاب | 57 | TEARDOWN | wing_flaps
418 | flap_rib | Flap rib | ضلع القلاب | 57 | TEARDOWN | wing_flaps
419 | wingtip_screw | Wingtip screw | لولب طرف الجناح | 57 | EXT | wingtip
420 | tank_access_cover | Fuel tank access cover | غطاء فتحة تفتيش خزان الوقود | 28 | EXT | fuel_tank
421 | tank_filler_neck | Fuel tank filler neck | عنق تعبئة الوقود | 28 | EXT | fuel_tank
422 | tank_sealant_bead | Fuel tank sealant bead | خط مادة إحكام خزان الوقود | 28 | TEARDOWN | fuel_tank
423 | fuel_cap_gasket | Fuel cap gasket | حلقة إحكام غطاء الوقود | 28 | EXT | fuel_filler_cap
424 | fuel_cap_vent_valve | Fuel cap vent valve | صمام تهوية غطاء الوقود | 28 | TEARDOWN | fuel_filler_cap
425 | sampler_poppet | Fuel sampler drain poppet | قلب صمام أخذ عينة الوقود | 28 | TEARDOWN | fuel_sampler_drain
FF. الجناح: الأضواء والمجسات
426 | nav_light_lens | Navigation light lens | عدسة ضوء الملاحة | 33 | EXT | navigation_lights
427 | nav_light_lamp | Navigation light lamp | مصباح ضوء الملاحة | 33 | TEARDOWN | navigation_lights
428 | strobe_flash_tube | Strobe flash tube | أنبوب الضوء الوامض | 33 | TEARDOWN | strobe_lights
429 | strobe_power_supply | Strobe power supply | وحدة تغذية الضوء الوامض | 33 | PANEL | strobe_lights
430 | landing_light_lamp | Landing light lamp | مصباح الهبوط | 33 | TEARDOWN | landing_taxi_lights
431 | taxi_light_lamp | Taxi light lamp | مصباح الدرج | 33 | TEARDOWN | landing_taxi_lights
432 | courtesy_light_lamp | Courtesy light lamp | مصباح ضوء الصعود | 33 | TEARDOWN | courtesy_light
433 | stall_warning_tube | Stall warning air tube | أنبوب هواء إنذار الانهيار | 27 | PANEL | stall_warning_inlet
434 | pitot_heater_element | Pitot heater element | عنصر تسخين أنبوب بيتو | 30 | TEARDOWN | pitot_static
435 | pitot_drain_hole | Pitot tube drain hole | فتحة تصريف أنبوب بيتو | 34 | EXT | pitot_static
436 | pitot_line | Pitot pressure line | خط ضغط بيتو | 34 | PANEL | pitot_static
437 | static_line | Static pressure line | خط الضغط الساكن | 34 | PANEL | static_port
438 | alternate_static_valve | Alternate static source valve | صمام المصدر الساكن البديل | 34 | PANEL | alternate_static_knob
439 | static_wick_base | Static wick base | قاعدة مفرّغ الشحنات | 23 | EXT | wing_static_wicks
440 | bonding_jumper | Bonding jumper | وصلة الربط الكهربائي | 20 | PANEL | aileron
GG. البدن والأبواب
441 | fuselage_frame | Fuselage frame | إطار البدن | 53 | TEARDOWN | fuselage
442 | fuselage_skin | Fuselage skin panel | صفيحة جلد البدن | 53 | EXT | fuselage
443 | tailcone_skin | Tailcone skin | صفيحة مخروط الذيل | 53 | EXT | fuselage
444 | gear_bulkhead | Main gear bulkhead | حاجز العجلات الرئيسية | 53 | PANEL | fuselage
445 | door_sill | Door sill | عتبة الباب | 53 | CABIN | fuselage
446 | baggage_floor | Baggage floor | أرضية الأمتعة | 53 | CABIN | baggage_compartment
447 | baggage_aft_wall | Baggage compartment aft wall | الجدار الخلفي لحجرة الأمتعة | 25 | CABIN | baggage_compartment
448 | firewall_stiffener | Firewall stiffener | مقوّي الحاجز الناري | 53 | COWL | firewall
449 | firewall_seal | Firewall pass-through seal | مانع تسرب فتحة الحاجز الناري | 53 | COWL | firewall
450 | windshield_seal | Windshield seal | مانع تسرب الزجاج الأمامي | 56 | EXT | windshield
451 | door_skin | Cabin door outer skin | الصفيحة الخارجية للباب | 52 | EXT | cabin_door
452 | door_inner_pan | Cabin door inner pan | الهيكل الداخلي للباب | 52 | TEARDOWN | cabin_door
453 | door_latch_bolt | Door latch bolt | لسان قفل الباب | 52 | TEARDOWN | cabin_door
454 | door_striker_plate | Door striker plate | صفيحة استقبال لسان الباب | 52 | CABIN | cabin_door
455 | door_lock_cylinder | Door lock cylinder | أسطوانة مفتاح الباب | 52 | EXT | cabin_door
456 | door_hinge_pin | Door hinge pin | مسمار مفصلة الباب | 52 | EXT | door_hinge
457 | window_hinge | Openable window hinge | مفصلة الشباك المفتوح | 56 | EXT | door_window
458 | baggage_door_hinge | Baggage door hinge | مفصلة باب الأمتعة | 52 | EXT | baggage_door
459 | baggage_door_seal | Baggage door seal | مانع تسرب باب الأمتعة | 52 | EXT | baggage_door
460 | antenna_gasket | Antenna base gasket | حشية قاعدة الهوائي | 23 | TEARDOWN | com_antenna
461 | coax_cable | Antenna coaxial cable | الكابل المحوري للهوائي | 23 | PANEL | com_antenna
462 | coax_connector | Coaxial connector | وصلة الكابل المحوري | 23 | PANEL | com_antenna
HH. الذيل
463 | stabilizer_skin | Horizontal stabilizer skin | صفيحة المثبت الأفقي | 55 | EXT | horizontal_stabilizer
464 | stabilizer_attach_bolt | Stabilizer attach bolt | برغي ربط المثبت الأفقي | 55 | TEARDOWN | horizontal_stabilizer
465 | elevator_skin | Elevator skin | صفيحة الرافع | 55 | EXT | elevator
466 | elevator_spar | Elevator spar | عارضة الرافع | 55 | TEARDOWN | elevator
467 | elevator_rib | Elevator rib | ضلع الرافع | 55 | TEARDOWN | elevator
468 | elevator_hinge_bolt | Elevator hinge bolt | برغي مفصل الرافع | 27 | TEARDOWN | elevator_hinge
469 | elevator_stop_bolt | Elevator stop bolt | برغي حد حركة الرافع | 27 | PANEL | elevator
470 | elevator_cable | Elevator cable | كابل الرافع | 27 | PANEL | elevator
471 | trim_cable | Elevator trim cable | كابل موازنة الرافع | 27 | PANEL | elevator_trim_tab
472 | fin_skin | Vertical fin skin | صفيحة المثبت الرأسي | 55 | EXT | vertical_stabilizer
473 | fin_attach_bolt | Vertical fin attach bolt | برغي ربط المثبت الرأسي | 55 | TEARDOWN | vertical_stabilizer
474 | rudder_skin | Rudder skin | صفيحة دفة الاتجاه | 55 | EXT | rudder
475 | rudder_spar | Rudder spar | عارضة دفة الاتجاه | 55 | TEARDOWN | rudder
476 | rudder_rib | Rudder rib | ضلع دفة الاتجاه | 55 | TEARDOWN | rudder
477 | rudder_hinge_bolt | Rudder hinge bolt | برغي مفصل دفة الاتجاه | 27 | TEARDOWN | rudder_hinge
478 | rudder_stop_bolt | Rudder stop bolt | برغي حد حركة دفة الاتجاه | 27 | EXT | rudder
479 | rudder_cable | Rudder cable | كابل دفة الاتجاه | 27 | PANEL | rudder
480 | beacon_lens | Beacon lens | عدسة ضوء التنبيه الأحمر | 33 | EXT | beacon_light
481 | beacon_lamp | Beacon lamp | مصباح ضوء التنبيه الأحمر | 33 | TEARDOWN | beacon_light
482 | tail_light_lens | Tail light lens | عدسة ضوء الذيل | 33 | EXT | tail_light
II. نقل الحركة إلى الأسطح
483 | control_wheel_hub | Control wheel hub | محور مقود التحكم | 27 | CABIN | control_wheel
484 | control_wheel_grip | Control wheel grip | مقبض مقود التحكم | 27 | CABIN | control_wheel
485 | column_universal_joint | Control column universal joint | الوصلة المفصلية لعمود التحكم | 27 | PANEL | control_column
486 | column_sprocket | Control column sprocket | الترس المسنن لعمود التحكم | 27 | PANEL | control_column
487 | aileron_cable | Aileron cable | كابل الجنيح | 27 | PANEL | aileron
488 | aileron_balance_cable | Aileron balance cable | كابل الربط بين الجنيحين | 27 | PANEL | aileron
489 | rudder_bar | Rudder bar | قضيب الدواسات | 27 | CABIN | rudder_pedals
490 | pedal_pad | Rudder pedal pad | وجه دواسة الدفة | 27 | CABIN | rudder_pedals
491 | pedal_return_spring | Rudder pedal return spring | نابض رجوع الدواسة | 27 | CABIN | rudder_pedals
492 | trim_wheel_sprocket | Trim wheel sprocket | الترس المسنن لعجلة الموازنة | 27 | PANEL | trim_wheel_indicator
493 | trim_pointer | Trim position pointer | مؤشر وضع الموازنة | 27 | CABIN | trim_wheel_indicator
494 | flap_follow_up_cable | Flap follow-up cable | كابل متابعة وضع القلابات | 27 | PANEL | flap_switch_indicator
495 | flap_limit_switch | Flap limit switch | مفتاح حد حركة القلابات | 27 | PANEL | wing_flaps
496 | cable_terminal | Swaged cable terminal | نهاية الكابل المكبوسة | 27 | PANEL | control_cable
497 | cable_fairlead | Cable fairlead | دليل مرور الكابل | 27 | PANEL | control_cable
498 | turnbuckle_barrel | Turnbuckle barrel | جسم مشد الكابل | 27 | PANEL | turnbuckle
499 | turnbuckle_clip | Turnbuckle locking clip | مشبك قفل مشد الكابل | 27 | PANEL | turnbuckle
500 | pulley_bearing | Pulley bearing | محمل البكرة | 27 | TEARDOWN | pulley
501 | pulley_bracket | Pulley bracket | حامل البكرة | 27 | PANEL | pulley
502 | cable_guard_pin | Cable guard pin | مسمار حماية الكابل | 27 | PANEL | pulley
503 | rod_end_bearing | Rod end bearing | محمل طرف الذراع | 27 | PANEL | aileron_pushrod
504 | rod_end_jam_nut | Rod end jam nut | صامولة قفل طرف الذراع | 27 | PANEL | aileron_pushrod
505 | clevis_pin | Clevis pin | مسمار الشوكة | 20 | PANEL | control_cable
506 | cotter_pin | Cotter pin | دبوس الأمان | 20 | PANEL | control_cable
507 | castle_nut | Castellated nut | الصامولة التاجية | 20 | PANEL | control_cable
JJ. العجلات والمكابح: التفاصيل
508 | gear_leg_bolt | Main gear leg attach bolt | برغي ربط ساق العجلة الرئيسية | 32 | PANEL | main_gear_strut
509 | axle_attach_bolt | Main axle attach bolt | برغي ربط المحور الرئيسي | 32 | EXT | main_axle
510 | axle_nut | Axle nut | صامولة المحور | 32 | EXT | main_axle
511 | hub_cap | Wheel hub cap | غطاء محور العجلة | 32 | EXT | main_axle
512 | tire_tread | Tire tread | مداس الإطار | 32 | EXT | main_wheel_tire
513 | tire_sidewall | Tire sidewall | جدار الإطار | 32 | EXT | main_wheel_tire
514 | tire_bead | Tire bead | حافة تثبيت الإطار | 32 | TEARDOWN | main_wheel_tire
515 | tire_cord_plies | Tire cord plies | طبقات نسيج الإطار | 32 | TEARDOWN | main_wheel_tire
516 | valve_core | Tire valve core | قلب صمام الإطار | 32 | TEARDOWN | tire_valve
517 | valve_cap | Tire valve cap | غطاء صمام الإطار | 32 | EXT | tire_valve
518 | brake_hose | Flexible brake hose | خرطوم المكبح المرن | 32 | CABIN | brake_line
519 | brake_back_plate | Brake back plate | الصفيحة الخلفية للمكبح | 32 | EXT | brake_caliper
520 | caliper_anchor_bolt | Caliper anchor bolt | مسمار انزلاق ماسك المكبح | 32 | EXT | brake_caliper
521 | lining_rivet | Brake lining rivet | برشام بطانة المكبح | 32 | TEARDOWN | brake_lining
522 | master_cylinder_spring | Master cylinder return spring | نابض رجوع الأسطوانة الرئيسية | 32 | TEARDOWN | brake_master_cylinder
523 | brake_fluid_filler | Brake fluid filler plug | سدادة تعبئة سائل المكابح | 32 | CABIN | brake_master_cylinder
524 | fairing_bracket | Wheel fairing bracket | حامل الغطاء الانسيابي للعجلة | 32 | EXT | wheel_fairing
525 | nose_strut_cylinder | Nose strut outer cylinder | الأسطوانة الخارجية لساق العجلة الأمامية | 32 | EXT | nose_gear_strut
526 | nose_strut_upper_mount | Nose strut upper mount | المربط العلوي لساق العجلة الأمامية | 32 | COWL | nose_gear_strut
527 | nose_strut_lower_mount | Nose strut lower mount | المربط السفلي لساق العجلة الأمامية | 32 | COWL | nose_gear_strut
528 | steering_collar | Nose steering collar | طوق توجيه العجلة الأمامية | 32 | EXT | nose_gear_strut
529 | steering_rod | Nosewheel steering rod | ذراع توجيه العجلة الأمامية | 32 | COWL | steering_bungee
530 | torque_link_bolt | Torque link bolt | برغي ذراعي منع الدوران | 32 | EXT | torque_links
531 | torque_link_bushing | Torque link bushing | جلبة ذراعي منع الدوران | 32 | TEARDOWN | torque_links
532 | shimmy_damper_rod | Shimmy damper rod | ذراع مخمد الارتجاج | 32 | EXT | shimmy_damper
KK. المروحة وخارج المحرك
533 | propeller_blade | Propeller blade | ريشة المروحة | 61 | EXT | propeller
534 | propeller_hub | Propeller hub | محور المروحة | 61 | TEARDOWN | propeller
535 | propeller_bolt | Propeller attach bolt | برغي ربط المروحة | 61 | TEARDOWN | propeller
536 | propeller_spacer | Propeller spacer | قطعة مباعدة المروحة | 61 | TEARDOWN | propeller
537 | spinner_screw | Spinner screw | لولب مخروط المروحة | 61 | EXT | spinner
538 | crankshaft_flange | Crankshaft propeller flange | شفة عمود المرفق للمروحة | 72 | COWL | crankshaft
539 | crankcase_half | Crankcase half | نصف علبة المرفق | 72 | TEARDOWN | crankcase
540 | engine_lifting_eye | Engine lifting eye | حلقة رفع المحرك | 72 | COWL | crankcase
541 | engine_data_plate | Engine data plate | لوحة بيانات المحرك | 72 | COWL | crankcase
542 | engine_mount_bolt | Engine mount bolt | برغي حامل المحرك | 71 | COWL | engine_mount
543 | cylinder_fins | Cylinder cooling fins | زعانف تبريد الأسطوانة | 72 | COWL | cylinder_assembly
544 | intake_port | Cylinder intake port | منفذ سحب الأسطوانة | 72 | TEARDOWN | cylinder_assembly
545 | exhaust_port | Cylinder exhaust port | منفذ عادم الأسطوانة | 72 | TEARDOWN | cylinder_assembly
546 | piston_head | Piston head | رأس المكبس | 72 | TEARDOWN | piston_rings
547 | piston_skirt | Piston skirt | تنورة المكبس | 72 | TEARDOWN | piston_rings
548 | piston_ring_groove | Piston ring groove | أخدود حلقة المكبس | 72 | TEARDOWN | piston_rings
549 | rocker_cover_screw | Rocker cover screw | لولب غطاء الروافع | 72 | COWL | rocker_box_cover
550 | oil_return_tube | Cylinder oil return tube | أنبوب رجوع الزيت من الأسطوانة | 72 | COWL | cylinder_assembly
551 | oil_return_hose | Oil return tube hose and clamps | خرطوم أنبوب رجوع الزيت ومشابكه | 72 | COWL | cylinder_assembly
552 | oil_sump | Oil sump | حوض الزيت | 79 | COWL | crankcase
553 | oil_sump_gasket | Oil sump gasket | حشية حوض الزيت | 79 | TEARDOWN | crankcase
554 | dipstick_blade | Oil dipstick blade | مسطرة قياس الزيت | 79 | COWL | oil_filler_dipstick
555 | oil_filter_adapter | Oil filter adapter | قاعدة تركيب مرشح الزيت | 79 | COWL | oil_filter
556 | oil_filter_gasket | Oil filter gasket | حشية مرشح الزيت | 79 | TEARDOWN | oil_filter
557 | safety_wire | Safety wire | سلك الأمان | 20 | COWL | oil_filter
558 | oil_cooler_core | Oil cooler core | قلب مبرد الزيت | 79 | COWL | oil_cooler
559 | breather_hose | Crankcase breather hose | خرطوم تنفيس علبة المرفق | 79 | COWL | breather_tube
LL. حول المحرك: الهواء والوقود والعادم
560 | air_filter_element | Air filter element | عنصر مرشح الهواء | 71 | TEARDOWN | induction_air_filter
561 | air_filter_frame | Air filter frame | إطار مرشح الهواء | 71 | COWL | induction_air_filter
562 | alternate_air_spring | Alternate air door spring | نابض باب الهواء البديل | 71 | TEARDOWN | alternate_air_door
563 | throttle_arm | Throttle lever arm | ذراع الخانق على وحدة الوقود | 76 | COWL | fuel_air_control_unit
564 | throttle_cable | Throttle control cable | كابل التحكم بالخانق | 76 | COWL | throttle_control
565 | mixture_arm | Mixture lever arm | ذراع الخليط على وحدة الوقود | 76 | COWL | fuel_air_control_unit
566 | mixture_cable | Mixture control cable | كابل التحكم بالخليط | 76 | COWL | mixture_control
567 | exhaust_flange | Exhaust riser flange | شفة أنبوب العادم | 78 | COWL | exhaust_riser
568 | exhaust_clamp | Exhaust clamp | مشبك العادم | 78 | COWL | exhaust_riser
569 | muffler_shell | Muffler shell | غلاف كاتم الصوت | 78 | TEARDOWN | muffler_heat_shroud
570 | heat_shroud_inlet | Heat shroud air inlet | مدخل هواء غلاف التدفئة | 21 | COWL | muffler_heat_shroud
571 | cabin_heat_cable | Cabin heat control cable | كابل التحكم بالتدفئة | 21 | COWL | cabin_heat_air_controls
572 | firewall_fuel_hose | Firewall to engine fuel hose | خرطوم الوقود من الحاجز الناري إلى المحرك | 28 | COWL | fuel_strainer
573 | servo_fuel_hose | Fuel hose to the control unit | خرطوم الوقود إلى وحدة التحكم | 73 | COWL | engine_fuel_pump
574 | divider_fuel_hose | Fuel hose to the flow divider | خرطوم الوقود إلى موزع الوقود | 73 | COWL | fuel_distribution_valve
575 | hose_fire_sleeve | Hose fire sleeve | غلاف الخرطوم المقاوم للنار | 73 | COWL | engine_fuel_pump
576 | engine_pump_drain_line | Fuel pump drain line | خط تصريف مضخة الوقود | 73 | COWL | engine_fuel_pump
577 | strainer_gasket | Fuel strainer gasket | حشية مصفاة الوقود | 28 | TEARDOWN | fuel_strainer
578 | rear_baffle | Rear engine baffle | الحاجز الخلفي لهواء التبريد | 71 | COWL | cowling_baffling
579 | side_baffle | Side engine baffle | الحاجز الجانبي لهواء التبريد | 71 | COWL | cowling_baffling
580 | cowl_screw | Cowling screw | لولب غطاء المحرك | 71 | EXT | cowl_upper
MM. الإشعال والتشغيل والتوليد: التفاصيل
581 | magneto_flange_clamp | Magneto flange clamp | ماسك شفة المغنيطو | 74 | COWL | magnetos
582 | magneto_cap | Magneto distributor cap | غطاء موزع المغنيطو | 74 | TEARDOWN | magnetos
583 | p_lead | Magneto P-lead | سلك تأريض المغنيطو | 74 | COWL | magnetos
584 | ignition_lead_nut | Ignition lead coupling nut | صامولة سلك الإشعال على الشمعة | 74 | COWL | ignition_harness
585 | ignition_lead_clamp | Ignition lead clamp | مشبك أسلاك الإشعال | 74 | COWL | ignition_harness
586 | plug_ground_electrode | Spark plug ground electrode | القطب الأرضي لشمعة الإشعال | 74 | TEARDOWN | spark_plug
587 | plug_terminal | Spark plug terminal barrel | طرف توصيل شمعة الإشعال | 74 | TEARDOWN | spark_plug
588 | starter_housing | Starter housing | جسم بادئ التشغيل | 80 | COWL | starter_motor
589 | starter_field_magnets | Starter field magnets | مغانط بادئ التشغيل | 80 | TEARDOWN | starter_motor
590 | starter_brushes | Starter brushes | فرش بادئ التشغيل | 80 | TEARDOWN | starter_motor
591 | starter_mount_bolt | Starter mounting bolt | برغي تثبيت بادئ التشغيل | 80 | COWL | starter_motor
592 | alternator_housing | Alternator housing | جسم المولد | 24 | COWL | alternator_belt
593 | alternator_fan | Alternator cooling fan | مروحة تبريد المولد | 24 | COWL | alternator_belt
594 | alternator_bracket | Alternator bracket | حامل المولد | 24 | COWL | alternator_belt
595 | alternator_tension_arm | Alternator belt tension arm | ذراع شد سير المولد | 24 | COWL | alternator_belt
596 | alternator_bearing | Alternator bearing | محمل المولد | 24 | TEARDOWN | alternator_belt
NN. الكهرباء: الأسلاك والوصلات
597 | battery_cell | Battery cell | خلية البطارية | 24 | TEARDOWN | battery
598 | battery_terminal | Battery terminal | قطب البطارية | 24 | COWL | battery
599 | battery_cable | Battery cable | كابل البطارية | 24 | COWL | battery
600 | battery_vent_tube | Battery vent tube | أنبوب تهوية البطارية | 24 | COWL | battery
601 | terminal_lug | Crimped terminal lug | طرف السلك المكبوس | 24 | PANEL | power_distribution_jbox
602 | terminal_block | Terminal block | لوح أطراف التوصيل | 24 | PANEL | power_distribution_jbox
603 | ground_stud | Ground stud | مسمار التأريض | 24 | COWL | firewall
604 | main_fuse | Junction box fuse | فاصمة صندوق التوزيع | 24 | COWL | power_distribution_jbox
605 | wire_splice | Wire splice | وصلة سلك | 24 | PANEL | power_distribution_jbox
606 | connector_plug | Multi-pin connector plug | قابس متعدد الأسنان | 24 | PANEL | g1000_displays_gi275
607 | connector_pin | Connector contact pin | سن التوصيل | 24 | TEARDOWN | g1000_displays_gi275
608 | cushion_clamp | Cushion clamp | مشبك مبطن للأسلاك | 24 | PANEL | power_distribution_jbox
609 | wire_grommet | Wire grommet | حلقة حماية الأسلاك | 24 | PANEL | firewall
610 | breaker_bimetal | Circuit breaker bimetal strip | الشريط ثنائي المعدن في القاطع | 24 | TEARDOWN | circuit_breaker
611 | switch_contacts | Switch contacts | تلامسات المفتاح | 24 | TEARDOWN | light_switches
612 | ignition_key | Ignition key | مفتاح التشغيل | 80 | CABIN | ignition_switch
613 | display_backlight | Display backlight | الإضاءة الخلفية للشاشة | 31 | TEARDOWN | pfd_screen
614 | display_softkey | Display softkey | زر أسفل الشاشة | 31 | CABIN | pfd_screen
615 | display_card_slot | Display memory card slot | فتحة بطاقة الذاكرة في الشاشة | 31 | CABIN | mfd_screen
616 | elt_battery | ELT battery pack | بطارية جهاز تحديد الطوارئ | 25 | TEARDOWN | elt
617 | elt_g_switch | ELT impact switch | مفتاح الصدمة في جهاز الطوارئ | 25 | TEARDOWN | elt
618 | elt_tray | ELT mounting tray | حامل جهاز تحديد الطوارئ | 25 | PANEL | elt
OO. المقصورة: التفاصيل
619 | seat_frame | Seat frame | هيكل المقعد | 25 | TEARDOWN | pilot_seat
620 | seat_cushion | Seat cushion | وسادة المقعد | 25 | CABIN | pilot_seat
621 | seat_roller | Seat roller | بكرة المقعد | 25 | CABIN | pilot_seat
622 | seat_lock_pin | Seat rail lock pin | مسمار قفل المقعد على السكة | 25 | CABIN | pilot_seat
623 | shoulder_harness | Shoulder harness strap | حزام الكتف | 25 | CABIN | safety_belts
624 | belt_anchor | Belt anchor fitting | نقطة تثبيت الحزام | 25 | CABIN | safety_belts
625 | vent_hose | Overhead vent hose | خرطوم فتحة التهوية العلوية | 21 | PANEL | overhead_vent
626 | compass_card | Compass card | قرص البوصلة المدرج | 34 | TEARDOWN | magnetic_compass
627 | compass_lamp | Compass lamp | مصباح البوصلة | 33 | CABIN | magnetic_compass
628 | compass_compensator | Compass compensator screws | لوالب تصحيح البوصلة | 34 | CABIN | magnetic_compass
629 | extinguisher_gauge | Extinguisher pressure gauge | عداد ضغط المطفأة | 26 | CABIN | fire_extinguisher
630 | extinguisher_bracket | Extinguisher bracket | حامل المطفأة | 26 | CABIN | fire_extinguisher
</expansion_parts>
