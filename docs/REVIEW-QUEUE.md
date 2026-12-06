# REVIEW-QUEUE — ما يحتاج مراجعة بشرية

مولَّد بـ`npm run review:queue`. كل بند هنا ادعاء أو رقم لم يُتحقق منه بمصدر منشور. المراجع (مهندس صيانة أو طيار مؤهل) يصحح الملف ويغيّر `status` إلى `reviewed` ويكتب اسمه في `reviewed_by`.
**المجموع: 1696 بنداً.**


## دروس المهندس

### E001 — شهادة النوع 3A12 وتسلسل طرازات 172 (draft)
- [ ] رقم صحيفة بيانات شهادة النوع لعائلة الطائرة هو 3A12 وتشمل طرازات 172 حتى 172S. — *Fact airframe.tcds is prior_research (from NZ TAR); confirm on FAA DRS and record the current revision number and date.*
- [ ] صحيفة شهادة نوع المحرك IO-360-L2A هي 1E10. — *Fact engine.tcds is prior_research (from NZ TAR); confirm on FAA DRS.*
- [ ] قائمة محتويات الصحيفة (حقول قسم الطراز والقسم المشترك) كما وردت في الدرس. — *Written from the general FAA TCDS layout described in GEN Chapter 2; check against the current revision of TCDS 3A12. No TCDS values (surface travel, CG range, datum, leveling means) are given in the lesson.*
- [ ] الطراز 172R يستعمل طراز المحرك نفسه لكن بحدود قدرة أدنى من 172S. — *Prior research / memory, not in content/facts; verify in the 172R section of TCDS 3A12.*
- [ ] تسلسل الطرازات: 172N و172P بمحرك O-320 بكاربوريتر، ثم توقف الإنتاج سنوات والعودة بالطراز 172R ثم 172S بمحرك حقن. — *Lineage not in content/facts; all 172N/P data is needs_review per the brief. Verify model list, engines and order in TCDS 3A12 and the NZ TAR.*
- [ ] نظام إشعال إلكتروني مزدوج قياسي بدل المغناطيس في طائرات Skyhawk الجديدة منذ 2025، وفي بقية الطائرات المكبسية الجديدة منذ 2026. — *اقترح تقرير التدقيق parts-05 (بالبحث) أن إعلان الصانع TXTEIS في 2025 جعل الإشعال الإلكتروني المزدوج قياسياً في Skyhawk، وأن خبر AVWEB-EIS في 2026 وسّعه لبقية الطائرات المكبسية؛ الحقيقتان needs_review/prior_research حتى يُفتح الإعلانان وPOH طائرة مسلَّمة.*
- [ ] تصميم النوع (14 CFR 21.31) يضم الرسومات والمواصفات التي تحدد هيئة الطراز، ومعلومات الأبعاد والمواد وطرق التصنيع التي تحدد متانة الهيكل، وقسم حدود الصلاحية من تعليمات استمرار الصلاحية. — *تحقق في eCFR: نص 14 CFR 21.31 كُتب من الذاكرة ومن ملاحظة تدقيق الدفعة التجريبية، ولم يُقارَن بالنص الحالي.*
- [ ] حدود التشغيل جزء من شهادة النوع لا من تصميم النوع، والشهادة تضم أيضاً تصميم النوع وصحيفة البيانات (14 CFR 21.41)، وكل ذلك تنظمه لوائح Part 21. — *تحقق في eCFR: نص 14 CFR 21.41 كُتب من الذاكرة.*
- [ ] شهادة صلاحية الطيران العادية تبقى سارية ما دامت الصيانة والتعديلات تُجرى وفق Part 43 وPart 91 والطائرة مسجلة (14 CFR 21.181)، وهذا مفهوم منفصل عن كون الطائرة صالحة للطيران. — *تحقق في eCFR: 14 CFR 21.181 كُتب من الذاكرة. وسريان الشهادة لطائرة مسجلة في العراق تحكمه أنظمة السلطة المحلية.*
- [ ] مراجعات صحيفة بيانات شهادة النوع تصدرها FAA بطلب من حامل الشهادة، ولا يعدّلها المهندس أو المالك. — *من ملاحظة تدقيق الدفعة التجريبية؛ تحقق من إجراء FAA لإصدار مراجعات TCDS قبل النشر.*
- [ ] الدول الأخرى تقبل شهادة نوع دولة التصميم أو تصادق عليها، وإجراءات سلطة الطيران المدني العراقية قد تختلف. — *General statement; the Iraqi CAA acceptance process for a foreign type certificate is not in the project sources. Check ICAA regulations.*
### E002 — تسلسل وثائق الصيانة (draft)
- [ ] يستعمل من يصون الطائرة طرق المصنّع وتقنياته وممارساته الواردة في دليل الصيانة الحالي أو تعليمات استمرار الصلاحية، أو طرقاً أخرى مقبولة، مع الأدوات الموصى بها أو ما يعادلها. — *تحقق في eCFR: نص 14 CFR 43.13(a) كُتب من الذاكرة.*
- [ ] قسم حدود صلاحية الطيران هو الجزء الإلزامي من تعليمات استمرار الصلاحية، ولا يجوز التشغيل دون الامتثال لأعماره وفتراته. — *تحقق في eCFR: 14 CFR 91.403(c) من الذاكرة. ولم يُتحقق هل يحدد دليل صيانة 172S حدوداً فعلية في هذا القسم.*
- [ ] نشرة الخدمة لا تُلزم مشغّل Part 91 إلا إذا تبنّاها توجيه صلاحية أو دخلت في حدود صلاحية الطيران أو برنامج فحص ملزم. — *General FAA guidance (GEN Chapter 2); verify wording. Operators under Part 135 or under local (Iraqi CAA) rules may be bound differently.*
- [ ] شروط استعمال AC 43.13-1B أساساً لإصلاح كبير: مناسبة للمنتج، ومنطبقة مباشرة، وغير مخالفة لبيانات المصنّع. — *Written from memory of the AC 43.13-1B preface; compare with the current text (Chg 1).*
- [ ] أمثلة البيانات المعتمدة: صحيفة البيانات، وشهادة النوع الإضافية، وتوجيهات الصلاحية، وبيانات مهندس أو مكتب تخوّله السلطة. — *General list from GEN Chapter 2 and FAA policy; verify against the current FAA definitions (Order 8900.1) before publishing.*
- [ ] رسالة الخدمة SL114 تجمع قائمة منشورات صيانة لايكومنغ. — *Source SL114 is prior_research (link not re-checked); verify the current revision and its scope.*
- [ ] لإلكترونيات G1000 NXi-style دليل صيانة من مصنّعها يتناول التركيب واستمرار صلاحيته. — *From the GMM source title only; verify which document holds the ICA for the 172S installation (aircraft MM or the avionics manufacturer's manual).*
- [ ] سلطة الطيران المدني العراقية قد تعتمد ترتيباً مختلفاً للوثائق وقد تتبنى توجيهات دولة التصميم بطريقتها. — *General statement; ICAA rules are not in the project sources. Check ICAA regulations.*
### E003 — الجزء 43: من يصون ومن يعيد الطائرة للخدمة (draft)
- [ ] تعريف الصيانة (الفحص والعَمرة والإصلاح والحفظ واستبدال القطع، دون الصيانة الوقائية)، وتعريف الصيانة الوقائية (حفظ بسيط واستبدال قطع قياسية صغيرة دون تجميع معقد)، وتعريفا الإصلاح الكبير والتعديل الكبير بمعياريهما (الأثر الملموس في صفات الصلاحية، أو عدم الإنجاز بممارسات مقبولة وعمليات بسيطة)، وقيد «لو نُفّذ خطأً» في تعريف الإصلاح وحده. — *تحقق في eCFR: تعريفات 14 CFR 1.1 كُتبت من الذاكرة.*
- [ ] قائمة المخوّلين بأداء العمل في 43.3، وشروط العمل تحت الإشراف (مراقبة المشرف بنفسه وحضوره للاستشارة، واستثناء فحوص Part 91 والفحص بعد العمل الكبير). — *تحقق في eCFR: نص 14 CFR 43.3 وترتيب فقراته كُتب من الذاكرة.*
- [ ] إذن الطيار بالصيانة الوقائية لا يشمل الطيار الرياضي ولا الطائرات المستعملة تحت Part 121 أو Part 135. — *تحقق في eCFR: 14 CFR 43.3(g) من الذاكرة؛ النص يذكر أيضاً Part 129 وفيه استثناءات محدودة لبعض مشغّلي Part 135.*
- [ ] من يوقّع الإعادة إلى الخدمة في 43.7: فني الصيانة للعمل البسيط ضمن تأهيله، وحامل تفويض الفحص للعمل الكبير، ومحطة الإصلاح، والطيار الخاص بعد صيانته الوقائية. — *تحقق في eCFR: 14 CFR 43.7 من الذاكرة.*
- [ ] شروط الإعادة إلى الخدمة الثلاثة في 43.5: القيد، ونموذج 337 للعمل الكبير، وتعديل دليل الطيران عند تغيّر الحدود. — *تحقق في eCFR: 14 CFR 43.5 من الذاكرة.*
- [ ] لا تشغيل بعد الصيانة قبل الموافقة على الإعادة إلى الخدمة والقيد، ورحلة الاختبار قبل حمل الركاب إن تغيّرت خصائص الطيران، والمالك مسؤول أول عن الصلاحية. — *تحقق في eCFR: 14 CFR 91.407 و91.403 من الذاكرة.*
- [ ] أنظمة سلطة الطيران المدني العراقية قد تحدد فئات الرخص ومن يوقّع الإعادة إلى الخدمة بطريقة مختلفة. — *General statement; ICAA licensing and certification rules are not in the project sources.*
### E004 — الصيانة الوقائية التي يجريها المالك الطيار (draft)
- [ ] تعريف الصيانة الوقائية، وأن قائمتها محددة في الفقرة (c) من Appendix A في Part 43، وأن العمل يخرج منها إن احتاج تجميعاً معقداً. — *تحقق في eCFR: 14 CFR 1.1 وPart 43 Appendix A(c) من الذاكرة.*
- [ ] يجوز لحامل شهادة طيار عدا الطيار الرياضي إجراء الصيانة الوقائية على طائرة يملكها أو يشغّلها ما لم تُستعمل تحت Part 121 أو Part 129 أو Part 135 (فالطائرة المؤجرة لمدرسة تحت Part 91 لا تُستثنى)، ويوقّع الإعادة إلى الخدمة إن حمل شهادة طيار خاص على الأقل. — *تحقق في eCFR: 14 CFR 43.3(g) و43.7(f) من الذاكرة، وراجع استثناءات 43.3(h) لبعض مشغّلي Part 135.*
- [ ] بنود القائمة المذكورة في الدرس (الإطارات والمحامل، ودعامة الأنف، وسلك الأمان، وشمعات الإشعال، والمصافي والمرشحات، والبطارية، والمصابيح، والأحزمة، والأغطية، وقواعد بيانات الملاحة). — *تحقق في eCFR: صياغة بنود Part 43 Appendix A(c) أُعيدت من الذاكرة.*
- [ ] الأعمال المذكورة خارج القائمة: توقيت المغناطيس، وكابلات التحكم، ووصلات الخراطيم الهيدروليكية، والعجلات التي تتطلب حساب وزن واتزان، وفك المروحة أو فصل أدوات التحكم. — *تحقق في eCFR مقابل نص Part 43 Appendix A(c) الحالي.*
- [ ] تطبيق بند تحديث قواعد بيانات الملاحة على شاشات G1000 NXi-style في 172S. — *تحقق في eCFR (البند في Appendix A(c) وأي فقرة أحدث في 43.3 عن تحديث قواعد البيانات) ومن تعليمات مصنّع الإلكترونيات.*
- [ ] تنصح AC 43-12A الطيار بألا يبدأ عملاً لا يملك له التدريب والبيانات والأدوات. — *Paraphrase from memory; source AC43-12A is prior_research (link not re-checked). Verify the AC text.*
- [ ] ضغوط الإطارات ودعامة الأنف ونوع السائل من دليل المعلومات 2004. — *Facts are verified against IM 2004 Section 8; confirm in the current maintenance manual for the aircraft's serial number before use.*
- [ ] سلطة الطيران المدني العراقية قد لا تجيز للطيار هذه الأعمال أو تجيزها بقائمة مختلفة. — *General statement; ICAA rules are not in the project sources.*
### E005 — قيود سجلات الصيانة (draft)
- [ ] عناصر قيد الصيانة: وصف العمل أو إحالة لبيانات مقبولة، والتاريخ، واسم من أداه إن كان غير الموقّع، وتوقيع الموافق ورقم شهادته ونوعها. — *تحقق في eCFR: 14 CFR 43.9(a) من الذاكرة.*
- [ ] عناصر قيد الفحص وعبارتا الصلاحية وعدم الصلاحية مع تسليم قائمة العيوب للمالك. — *تحقق في eCFR: 14 CFR 43.11 من الذاكرة، ولا سيما الصياغة الدقيقة لعبارة الشهادة.*
- [ ] نوعا السجلات في 91.417: القيود المؤقتة وشرط حفظها، والسجلات الدائمة التي تنتقل مع الطائرة بعناصرها المذكورة. — *تحقق في eCFR: 14 CFR 91.417 من الذاكرة؛ مدة الحفظ لم تُذكر رقماً عمداً.*
- [ ] تعريف وقت الخدمة لأغراض سجلات الصيانة، واعتماد المشغّلين على عداد في الطائرة لمتابعته بشرط ثبات المصدر. — *تحقق في eCFR: تعريف 14 CFR 1.1 من الذاكرة. ممارسة استعمال العدادات عامة، فتحقق من توصية AC 43-9D ومن سياسة المشغّل.*
- [ ] طريقة تصحيح الخطأ في القيد بشطب مقروء وتصحيح موقّع، دون مزيل حبر أو نزع صفحات. — *Common practice written from memory; source AC43-9D is prior_research (link not re-checked). Verify the AC text.*
- [ ] حفظ السجلات ونقلها مع الطائرة، والسجلات الإلكترونية، وإعادة بناء السجلات المفقودة أو التالفة من وثائق موثقة لا من الذاكرة. لم يُنسب شيء من ذلك في المتن إلى AC 43-9D، لأن نطاقها المؤكد كتابة القيود، وقد تكون هذه المسائل في النشرة المصاحبة AC 91-417. — *تحقق: AC 91-417 / AC 43-9D*
- [ ] تمنع اللوائح القيد المزوّر أو الكاذب عمداً وتعاقب عليه. — *تحقق في eCFR: 14 CFR 43.12 من الذاكرة.*
- [ ] سلطة الطيران المدني العراقية قد تطلب صيغة سجلات ومدد حفظ مختلفة. — *General statement; ICAA rules are not in the project sources.*
### E006 — توجيهات صلاحية الطيران: البحث والامتثال (draft)
- [ ] التوجيه قاعدة بموجب Part 39 تصدر حين توجد حالة غير آمنة في منتج ويُرجَّح وجودها في منتجات أخرى من تصميم النوع نفسه. — *تحقق في eCFR: 14 CFR 39.3 و39.5 من الذاكرة.*
- [ ] أنواع إصدار التوجيه (إشعار مقترح ثم قاعدة نهائية، أو نافذ فوراً مع تعليقات لاحقة، أو توجيه طارئ يسري عند التسلم) وصيغة الرقم (السنة، فترة الأسبوعين من السنة، التسلسل). — *From GEN Chapter 2 / AC 39-7D from memory; source AC39-7D is prior_research. Verify both.*
- [ ] التوجيه يبقى منطبقاً بعد تعديل المنتج، وطريقة الامتثال البديلة يوافق عليها مكتب FAA المذكور، والعمل بالتوجيه عند تعارضه مع النشرة، وإمكان تصريح الطيران الخاص ما لم يمنعه التوجيه. — *تحقق في eCFR: 14 CFR 39.15 و39.17 و39.19 و39.23 و39.27 من الذاكرة.*
- [ ] تنشر FAA التوجيهات في نظام DRS ويُبحث فيه بالمصنّع والطراز. — *Search tool named from general knowledge; verify the current FAA AD search portal and its search fields.*
- [ ] عناصر سجل حالة التوجيهات: الرقم وتاريخ المراجعة وطريقة الامتثال وموعد الإجراء التالي للمتكرر. — *تحقق في eCFR: 14 CFR 91.417(a)(2)(v) من الذاكرة.*
- [ ] معيار اختبار الطيار الخاص يسأل الطيار عن توجيهات الصلاحية في Area I, Task B. — *Task location from memory of FAA-S-ACS-6C; verify the exact knowledge element.*
- [ ] يطلب الملحق 8 لاتفاقية شيكاغو من دولة التسجيل أخذ معلومات استمرار الصلاحية الإلزامية لدولة التصميم في الحسبان، وقد تتبنى سلطة الطيران المدني العراقية توجيهات FAA أو تصدر توجيهاتها. — *ICAO Annex 8 and ICAA practice are not in the project sources; verify both.*
### E007 — الإصلاحات والتعديلات الكبرى ونموذج 337 (draft)
- [ ] تعريفا الإصلاح الكبير والتعديل الكبير (الأثر الملموس في الوزن والاتزان والمتانة والأداء وعمل المحرك وخصائص الطيران، أو عدم الإنجاز بعمليات بسيطة وممارسات مقبولة، والتعديل غير المذكور في المواصفات). — *تحقق في eCFR: تعريفات 14 CFR 1.1 كُتبت من الذاكرة.*
- [ ] أمثلة Appendix A: تقوية العوارض ودعامات الجناح أو وصلها أو تصنيع بديل لها إصلاح كبير، وتحويل المحرك من طراز معتمد إلى آخر تعديل كبير إذا شمل تغيير نسبة الانضغاط أو تروس تخفيض المروحة أو تروس الضاغط، أو استبدال قطع رئيسية يحتاج إعادة عمل واختباراً واسعين (Appendix A(a)(2)(i)). — *تحقق في eCFR: Part 43 Appendix A(a) و(b) من الذاكرة.*
- [ ] خانات نموذج 337 ومن يوقّع كلاً منها (بيان المطابقة من المنفّذ، والإعادة إلى الخدمة من حامل تفويض الفحص أو محطة الإصلاح). — *From memory of AC 43.9-1G; source is prior_research (link not re-checked). Verify block numbers and wording against the current form and AC.*
- [ ] يُسلَّم أصل النموذج للمالك وتُرسل نسخة إلى قسم تسجيل الطائرات في FAA (Aircraft Registration Branch، أوكلاهوما سيتي) خلال مهلة قصيرة بعد الإعادة إلى الخدمة، لا إلى مكتب FAA المحلي (منذ تعديل Appendix B في 2006). — *تحقق في eCFR: Part 43 Appendix B من الذاكرة، وقارن بـAC 43.9-1G؛ المهلة لم تُذكر رقماً عمداً.*
- [ ] استعمال شهادة النوع الإضافية يحتاج إذن حاملها، وحاملها يقدّم تعليمات استمرار الصلاحية وقد يضيف ملحق دليل الطيران. — *تحقق في eCFR: 14 CFR 21.120 و21.50 من الذاكرة.*
- [ ] الموافقة الميدانية تُطلب من مفتش السلطة على البيانات قبل بدء العمل الكبير. — *General FAA field-approval process from memory; verify against the current FAA order on field approvals.*
- [ ] فئات القطع المؤهلة في AC 20-62E (PMA وTSO وشهادة الإنتاج والقطع القياسية)، ومسؤولية المركِّب، والتعامل مع القطعة المشتبه بعدم اعتمادها. — *Summary from memory; source AC20-62E is prior_research (link not re-checked). Verify the AC text.*
- [ ] رحلة الاختبار قبل حمل الركاب إن كان العمل قد يغيّر خصائص الطيران تغييراً ملموساً. — *تحقق في eCFR: 14 CFR 91.407(b) من الذاكرة.*
- [ ] سلطة الطيران المدني العراقية قد تستعمل نموذجاً وإجراءً مختلفين للعمل الكبير وقد تطلب موافقة مسبقة. — *General statement; ICAA rules are not in the project sources.*
### E008 — صلاحيات وحدود فني الصيانة (draft)
- [ ] شروط الحصول على شهادة فني الصيانة (حد أدنى للعمر، والإنجليزية، والخبرة أو مدرسة Part 147، والاختبارات الثلاثة)، وأن الشهادة لا تنتهي بمرور الزمن، وأن الفني يحتفظ بها في مكان عمله. — *تحقق في eCFR: 14 CFR 65.71 و65.15 و65.89 من الذاكرة؛ لم تُذكر الأرقام عمداً.*
- [ ] صلاحيات الفقرة 65.81 واستثناءاتها (الإصلاح والتعديل الكبير للمروحة، وأي إصلاح أو تعديل للعدادات وأجهزة القياس، أي instruments لا appliances)، وشرطا الخبرة السابقة وفهم تعليمات المصنّع. — *تحقق في eCFR: 14 CFR 65.81 من الذاكرة.*
- [ ] شرط الخبرة الحديثة: عمل بالشهادة مدة دنيا خلال فترة سابقة، أو إشراف فني، أو قرار من السلطة. — *تحقق في eCFR: 14 CFR 65.83 من الذاكرة؛ المدد لم تُذكر عمداً.*
- [ ] تأهيل الهيكل وتأهيل المحرك يجيزان الإعادة إلى الخدمة بعد العمل البسيط ضمن نطاقهما، وفحص 100 ساعة لطائرة كاملة يجريه فني بالتأهيلين. — *تحقق في eCFR: 14 CFR 65.85 و65.87 من الذاكرة.*
- [ ] شروط تفويض الفحص وصلاحياته (الفحص السنوي، والإعادة إلى الخدمة بعد العمل الكبير، والفحص التدريجي) وتجديده الدوري. — *تحقق في eCFR: 14 CFR 65.91 إلى 65.95 من الذاكرة.*
- [ ] تقويم شفرة مروحة معدنية من الإصلاحات الكبيرة للمروحة. — *تحقق في eCFR: Part 43 Appendix A(b) (propeller major repairs) من الذاكرة.*
- [ ] تبديل عداد أو جهاز قياس كامل بآخر مطابق صيانةٌ يجوز للفني، وفتحه وإصلاحه من الداخل مستثنى. — *Common FAA interpretation written from memory; verify with GEN Chapter 13 and current FAA guidance.*
- [ ] دول كثيرة تتبع نظام رخص مستمداً من الملحق 1 لاتفاقية شيكاغو، وأنظمة سلطة الطيران المدني العراقية هي المرجع. — *ICAO Annex 1 and ICAA licensing rules are not in the project sources; verify.*
### E009 — الفحص السنوي مقابل فحص 100 ساعة (draft)
- [ ] من يجري الفحصين: الفحص السنوي لحامل تفويض الفحص أو محطة إصلاح مخوّلة أو المصنّع، وفحص 100 ساعة لفني بالتأهيلين أو محطة إصلاح. — *تحقق في eCFR: 14 CFR 43.7 و65.85 و65.87 و65.95 من الذاكرة.*
- [ ] أمثلة الاستثناء من الفحص السنوي (تصريح الطيران الخاص، والبرنامج التدريجي أو برنامج معتمد آخر). — *From memory of 14 CFR 91.409(c); verify the full exception list in eCFR.*
- [ ] العد بالشهر التقويمي ينتهي بآخر يوم من الشهر، والفحص المبكر يبدأ الفترة التالية من وقت إجرائه. — *Standard FAA interpretation written from memory (GEN Chapter 10); verify.*
- [ ] قائمة فحص تغطي نطاق Appendix D على الأقل، وتشغيل المحرك قبل الإعادة إلى الخدمة لفحص القدرة والمغناطيسين والضغوط والحرارة. — *تحقق في eCFR: 14 CFR 43.15(c) من الذاكرة.*
- [ ] دورات الثبات بكامل الخانق من دليل المعلومات 2004. — *Fact engine.static_rpm is from IM 2004; confirm against the POH and maintenance manual of current NXi aircraft.*
- [ ] بعد فحص سنوي غير ناجح يجوز لفني مؤهل إصلاح العيوب والإعادة إلى الخدمة دون إعادة الفحص السنوي كله. — *Common FAA practice written from memory; verify against GEN Chapter 10 and current FAA guidance.*
- [ ] فحوص دورية منفصلة عن الفحص السنوي: جهاز المرسل المجيب، وجهاز إرسال الطوارئ، ومقياس الارتفاع ونظام الضغط الساكن للطيران الآلي. — *تحقق في eCFR: 14 CFR 91.207 و91.411 و91.413 من الذاكرة؛ لم تُذكر المدد عمداً.*
- [ ] سلطة الطيران المدني العراقية قد تفرض برنامج صيانة معتمداً أو مدداً وصلاحيات مختلفة. — *General statement; ICAA rules are not in the project sources.*
### E010 — برامج الفحص التدريجي وبرنامج المصنّع (draft)
- [ ] بنية 91.409: (c) تستثني الطائرات وفق (d) أو (e) من (a) و(b)، و(e) تخص الطائرات الكبيرة والتوربينية متعددة المحركات والمروحيات التوربينية، و(f) تعدد أربعة خيارات للبرنامج. — *Source 91.409 is verified, but this summary was written from memory; compare with the current eCFR text.*
- [ ] شروط الفحص التدريجي في 91.409(d): الطلب الكتابي، والمشرف، ومحتوى الدليل والجدول ومهلة التجاوز في الطريق، والمكان والمعدات، والدورة الكاملة، وبقاء الطائرة مطابقة. — *Written from memory of 14 CFR 91.409(d); verify in eCFR. The en-route allowance was not stated as a number on purpose.*
- [ ] قواعد الخروج من البرنامج: الإبلاغ الكتابي، واستحقاق الفحصين من آخر فحص كامل، وتعريف الفحص الكامل. — *Written from memory of 14 CFR 91.409(d); verify in eCFR.*
- [ ] تعريفا الفحص الروتيني والتفصيلي، والفحص الكامل الأولي، وعَمرة المكوّن فحص تفصيلي، والفحص بعيداً عن القاعدة. — *تحقق في eCFR: 14 CFR 43.15(d) من الذاكرة.*
- [ ] دليل صيانة المصنّع لطائرات 172 يتضمن برنامجاً تدريجياً بعمليات متكررة، ويُستعمل لطائرة Part 91 من خلال 91.409(d). — *Manufacturer program structure and its regulatory route not in project sources; verify in the current Cessna 172 maintenance manual (inspection chapter) and with FAA guidance. No intervals are given in the lesson.*
- [ ] سلطة الطيران المدني العراقية قد تطلب برنامج صيانة تعتمده هي لكل طائرة أو مشغّل. — *General statement; ICAA rules are not in the project sources.*
### E011 — التحضير للفحص ومجموعة جسم الطائرة (draft)
- [ ] صياغة الفقرتين (a) و(b) من Appendix D (الفتح والتنظيف، وبنود مجموعة جسم الطائرة الثلاثة). — *Source P43D is verified, but the paraphrase was written from memory; compare with the current eCFR text.*
- [ ] من يجري الفحص يستعمل قائمة فحص تغطي نطاق Appendix D على الأقل. — *تحقق في eCFR: 14 CFR 43.15(c)(1) من الذاكرة.*
- [ ] الأثر الداكن كالمسحوق حول رأس البرشامة علامة على برشامة متحركة. — *General inspection knowledge written from memory; verify in GEN Chapter 10 or AC 43.13-1B Chapter 4.*
- [ ] مناطق العيوب المرجّحة في 172S: قرب تثبيت جهاز الهبوط والأجنحة، والبطن، وفتحات التصريف، والجدار الناري، ومخروط الذيل. — *General structural guidance, not taken from the Cessna maintenance manual; verify against its inspection chapter and any SID or authority alerts for the serial number.*
- [ ] النظر وتصوير آثار التسرب قبل الغسيل، وتغطية فتحات الضغط الساكن وبيتو ومدخل الهواء، وتجنب الماء على الملحقات الكهربائية، واستعمال منظفات يقبلها الدليل. — *Good shop practice written from memory; verify the cleaning procedure in the current Cessna maintenance manual.*
- [ ] برنامج الصيانة الذي تعتمده سلطة الطيران المدني العراقية قد يضيف بنوداً أو يرتبها بطريقة أخرى. — *General statement; ICAA rules are not in the project sources.*
### E012 — مجموعة المقصورة وحجرة القيادة (draft)
- [ ] بنود الفقرة (c) من الملحق D كما وردت بصياغة مكيّفة: النظافة والأغراض السائبة، والمقاعد والأحزمة، والنوافذ والزجاج، والأجهزة، وأدوات التحكم بالطيران والمحرك، والبطاريات، وكل الأنظمة. — *تحقق في eCFR: نص 14 CFR Part 43 Appendix D (c) كُتب من الذاكرة ولم يُقارَن بالنص الحالي.*
- [ ] البطارية الرئيسية في 172S مركّبة أمام الجدار الناري لا داخل المقصورة. — *Battery location written from memory; not in content/facts. Verify in IM Section 7 or the maintenance manual for the serial number.*
- [ ] سلطة أستراليا نشرت تذكيراً بفحص قفل سكك مقاعد سيسنا. — *Source CASA-SEAT is prior_research (link not verified); confirm the bulletin content and applicability to the 172S.*
- [ ] حزام الكتف ونقاط تثبيت الأحزمة كما وُصفت، ووجود مسمار قفل يدخل في ثقوب السكة في مقاعد 172S. — *General description of Cessna seat and belt design from memory; check IM Section 7 for the exact seat and harness arrangement of the serial number.*
### E013 — مجموعة المحرك والكنّة (draft)
- [ ] بنود الفقرة (d) من الملحق D كما وردت بصياغة مكيّفة (أحد عشر بنداً من قسم المحرك إلى غطاء المحرك). — *تحقق في eCFR: نص 14 CFR Part 43 Appendix D (d) كُتب من الذاكرة ولم يُقارَن بالنص الحالي.*
- [ ] قبل إعادة طائرة بمحرك مكبسي للخدمة بعد الفحص السنوي أو فحص 100 ساعة يُشغَّل المحرك لفحص القدرة (دورات التشغيل الثابت والخمول) والمغناطيسات وضغط الوقود والزيت وحرارة الأسطوانات والزيت. — *تحقق في eCFR: هذا المتطلب في 14 CFR 43.15 (c) حسب الذاكرة، ورقم الفقرة الفرعية لم يُتحقق منه.*
- [ ] صار الإشعال الإلكتروني المزدوج قياسياً في طائرات Skyhawk الجديدة منذ 2025. — *اقترح تقرير التدقيق parts-05 (بالبحث) أن إعلان الصانع TXTEIS في 2025 جعل الإشعال الإلكتروني المزدوج قياسياً في Skyhawk، وأن خبر AVWEB-EIS في 2026 وسّعه لبقية الطائرات المكبسية؛ الحقيقتان needs_review/prior_research حتى يُفتح الإعلانان وPOH طائرة مسلَّمة.*
- [ ] قاعدة محرك 172S هيكل أنابيب فولاذية ملحومة، والمحرك مركّب عليها بوسائد مطاطية ممتصة للاهتزاز. — *General description from memory; not in content/facts. Verify in the maintenance manual and the Lycoming installation data for the 172S.*
### E014 — مجموعة جهاز الهبوط (draft)
- [ ] بنود الفقرة (e) من الملحق D كما وردت بصياغة مكيّفة (عشرة بنود من كل الوحدات إلى العوامات والزلاجات). — *تحقق في eCFR: نص 14 CFR Part 43 Appendix D (e) كُتب من الذاكرة ولم يُقارَن بالنص الحالي.*
- [ ] سلطة أستراليا نشرت نشرات عن تآكل وتشقق مجموعات جهاز الهبوط الرئيسي في طائرات سيسنا وعن شوكات العجلة الأمامية. — *Sources CASA-51 and CASA-NLG are prior_research (links not verified); confirm content and applicability to the 172S.*
- [ ] العجلة الأمامية في 172S مزودة بمخمد اهتزاز. — *Part shimmy_damper is marked verify in appendix C; confirm in IM Section 7 or the maintenance manual.*
- [ ] المكابح القرصية تعمل بأسطوانات رئيسية يضغطها الطيار بأعلى الدواسات، والدعامتان الرئيسيتان من فولاذ نابضي تمتصان الصدمة بالانثناء. — *General description from memory and the parts catalog names; confirm in IM Section 7.*
### E015 — الجناح والقسم الأوسط والذيل (draft)
- [ ] نص الفقرتين (f) و(g) من الملحق D كما ورد بصياغة مكيّفة، وأن (g) تضيف التركيب غير الصحيح والعمل غير الصحيح. — *تحقق في eCFR: نص 14 CFR Part 43 Appendix D (f)(g) كُتب من الذاكرة ولم يُقارَن بالنص الحالي.*
- [ ] القسم الأوسط في 172 يقع في سقف المقصورة حيث تربط العارضة العابرة الجناحين بالجسم، وسلطة أستراليا نشرت نشرة عن تآكل هذه العارضة. — *Structural description from memory; source CASA-57 is prior_research (link not verified). Confirm in AF Chapter 1, the maintenance manual and the CASA bulletin.*
- [ ] سلطة أستراليا نشرت نشرة عن تآكل دفة الارتفاع في 172. — *Source CASA-53 is prior_research (link not verified); confirm content and applicability to the 172S.*
- [ ] جناح 172 فيه عارضتان أمامية وخلفية، وخزان وقود مدمج في كل جناح. — *Based on the parts catalog names (front_spar, rear_spar, fuel_tank) and memory; confirm the wing structure in AF Chapter 1 and the maintenance manual.*
### E016 — مجموعات المروحة والراديو والمتفرقات (draft)
- [ ] بنود الفقرات (h) و(i) و(j) من الملحق D كما وردت بصياغة مكيّفة. — *تحقق في eCFR: نص 14 CFR Part 43 Appendix D (h)-(j) كُتب من الذاكرة ولم يُقارَن بالنص الحالي.*
- [ ] لائحة خاصة بجهاز ELT تطلب فحصاً دورياً لتركيبه وبطاريته وأداة تشغيله ومستشعر الاصطدام وكفاية إشارته، وتاريخ استبدال البطارية التالي يُكتب بوضوح على الجهاز من الخارج ويُدخَل في سجل الصيانة. — *تحقق في eCFR: 14 CFR 91.207 (فحص ELT ومتطلبات البطارية) و91.207(c) (كتابة تاريخ استبدال البطارية أو إعادة شحنها على الجهاز من الخارج وإدخاله في سجل الصيانة) كُتبا من الذاكرة، ولم تُذكر مدة الفحص في الدرس.*
- [ ] كثير من طائرات 172S الأحدث تحمل جهاز ELT يعمل على التردد الأحدث (المفتاح elt.freq_406) بدل ترددات دليل المعلومات 2004. — *Fact elt.freq_406 is needs_review: the ELT type in current 172S aircraft is not confirmed.*
- [ ] قواعد اختبار إرسال ELT موجودة في AIM الفصل 6. — *AIM paragraph and the test-timing rules not checked; confirm the current AIM section before publishing.*
- [ ] مخروط المروحة مثبت على صفيحة خلفية بالبراغي، وتُفحص الشقوق حول البراغي. — *Part spinner is marked verify in appendix C; confirm the 172S spinner installation in the maintenance manual.*
### E017 — العمر بين العَمرات والقطع محددة العمر (draft)
- [ ] المدة بين العَمرات للمحرك IO-360-L2A الجديد أو المعاد بناؤه في المصنع حسب نشرة لايكومنغ SI 1009 هي القيمة المذكورة في المفتاح engine.tbo، بشرط قطع الصانع الأصلية والصيانة المعتمدة، والمحرك المُعمَر خارج المصنع مدته أدنى. — *Fact engine.tbo stays needs_review. July 2026 news on SI 1009BF reports this value for new or factory-rebuilt engines (genuine Lycoming parts, approved maintenance); a field-overhauled engine gets a lower figure. Verify both, and the conditions, in the text of SI 1009BF before publishing.*
- [ ] نشرة SI 1009 تذكر حداً بالسنوات يسري على كل محرك مع حد الساعات، أيهما أسبق، فيبلغه أولاً المحرك قليل الاستعمال. — *From memory and the batch-02 fact-check; the calendar limit and its value are not in content/facts, so the lesson gives no number. Confirm in the current SI 1009.*
- [ ] في التشغيل الخاص وفق Part 91 المدة بين العَمرات توصية وليست إلزامية ما لم تفرضها حدود الصلاحية أو توجيه صلاحية أو برنامج صيانة معتمد لمشغّل تجاري. — *تحقق في eCFR: المبدأ مكتوب من الذاكرة (Part 91 وPart 135 وبرامج الصيانة المعتمدة). وأنظمة سلطة الطيران المدني العراقية قد تختلف.*
- [ ] سجلات الطائرة يجب أن تبيّن الوقت الكلي في الخدمة وحالة القطع محددة العمر والوقت منذ آخر عَمرة وحالة الفحص الحالية وحالة توجيهات الصلاحية. — *تحقق في eCFR: 14 CFR 91.417 (a)(2) كُتب من الذاكرة.*
- [ ] الوقت في الخدمة للصيانة يُحسب من إقلاع الطائرة إلى هبوطها. — *تحقق في eCFR: تعريف time in service في 14 CFR 1.1 كُتب من الذاكرة.*
- [ ] إعادة البناء يجريها الصانع أو من يعتمده بحدود القطع الجديدة، ولها أثر خاص على سجلات المحرك. — *تحقق في eCFR: 14 CFR 43.2 و91.421 كُتبا من الذاكرة.*
- [ ] صانعو المغناطيس يحددون فحصاً داخلياً دورياً، وصانع المروحة يحدد متى تعود إلى الورشة. — *General statement from memory; intervals are in the component manufacturers' documents and are not given in the lesson. Confirm for the installed units.*
- [ ] حدود الصلاحية الإلزامية في فصل ATA 04 والحدود الزمنية وفحوص الصيانة في فصل ATA 05 من دليل الصيانة. — *ATA chapter assignment from memory and the ATA source (Wikipedia); confirm the arrangement in the Cessna 172 maintenance manual.*
### E018 — برامج الفحص الإضافي SID ومنع التآكل CPCP (draft)
- [ ] سيسنا أدمجت بنود وثيقة الفحص الإضافي وبرنامج منع التآكل في فصل الفحوص من دليل صيانة الطراز، والمواعيد تُقاس بالساعات أو بالعمر التقويمي أيهما أولاً، مع مواعيد أقصر للاستعمال الشديد. — *From memory; the Cessna 172 SID and CPCP are in the paid maintenance manual and were not checked. Confirm structure, thresholds and usage definitions in the current manual revision.*
- [ ] في نموذج FAA لا يلزم نص وثيقة الفحص الإضافي مالكاً يشغّل وفق Part 91 بفحص سنوي ما لم يفرضها توجيه صلاحية أو برنامج صيانة معتمد. — *تحقق في eCFR: المبدأ مكتوب من الذاكرة (91.409 وأي توجيه صلاحية ينطبق). موقف سلطة الطيران المدني العراقية غير معروف.*
- [ ] سلطة أستراليا نشرت نشرة صلاحية عن الالتزام بوثائق SID من سيسنا، ونشرات عن تآكل العارضة العابرة ودفة الارتفاع في 172. — *Sources CASA-SID, CASA-57 and CASA-53 are prior_research (links not verified); confirm their content and CASA's position before publishing.*
- [ ] برنامج منع التآكل يقسّم الطائرة إلى مناطق بفحص دوري لكل منطقة، ويطلب تقصير الفترة أو تحسين الحماية عند تكرار التآكل. — *General CPCP logic from memory and GEN Chapter 8; check the Cessna CPCP wording, its corrosion levels and reporting requirements.*
- [ ] بعض بنود الوثيقة تطلب إبلاغ جهة محددة بالنتائج. — *Reporting requirement from memory; confirm in the Cessna SID.*
### E019 — نظام فصول ATA iSpec 2200 (draft)
- [ ] بدأ النظام مواصفةً باسم ATA Spec 100 ثم دُمج لاحقاً في مواصفة iSpec 2200. — *History from memory and the ATA source (Wikipedia); confirm with the A4A iSpec 2200 description.*
- [ ] حدود المجموعات الكبرى للفصول وأسماء الفصول المذكورة لأنظمة 172S. — *Chapter ranges and titles from memory and the ATA source (Wikipedia); confirm against iSpec 2200 and the table of contents of the Cessna 172 maintenance manual.*
- [ ] أدلة الطائرات الخفيفة قد تضع المحرك المكبسي في فصل غير ATA 72 الذي يستعمله كتالوج هذا الموقع. — *From memory: some general-aviation manuals reportedly place the reciprocating engine in a separate chapter (possibly 85). Confirm in the Cessna 172 maintenance manual before publishing.*
- [ ] كتالوج قطع المحرك من لايكومنغ يُرتب بالأشكال والمجموعات لا بأرقام ATA. — *From memory; check the arrangement of the IPC source (Lycoming PC-IO-360-L2A).*
- [ ] تقسيم صفحات الموضوع إلى كتل (الوصف والتشغيل، وعزل الأعطال، وممارسات الصيانة، والخدمة، والفك والتركيب، والضبط والاختبار، والفحص) في أدلة طائرات النقل. — *Page-block arrangement written from memory; confirm in iSpec 2200 or GEN Chapter 2.*
- [ ] كتاب المهندس العام من FAA يشرح ترقيم ATA ضمن حديثه عن وثائق الصيانة. — *Chapter location (GEN Chapter 2) taken from the catalog sources_hint; confirm the section in FAA-H-8083-30B.*
- [ ] قسم ATA للمولد المتناوب (القطعة alternator_belt): كتالوج قطع هذا الموقع يضعه في 24-20، وفي ATA 100/iSpec 2200 القسم 24-20 لتوليد التيار المتناوب و24-30 لتوليد التيار المستمر، ومولد 172S يغذي نظام تيار مستمر. لذلك حُذف مثال المولد من الدرس. — *Batch-02 fact-check: the alternator likely belongs in 24-30 (DC generation). content/catalog/parts.json is a fixed contract, so correcting alternator_belt needs the owner's approval; add the item to TODO-VERIFY.md and confirm in iSpec 2200 and the Cessna 172 maintenance manual.*
### E020 — الأبعاد والمحطات ونقطة الإسناد (draft)
- [ ] باع جناح 172 نحو القيمة المذكورة في المفتاح dim.c172_span. — *Fact dim.c172_span is needs_review (approximate, from Wikipedia); confirm the exact span in IM Section 1 for the 172S.*
- [ ] نقطة الإسناد في عائلة 172 تقع عند الوجه الأمامي للجدار الناري. — *TCDS 3A12 datum is a needs_review seed; written from memory. Confirm in the current TCDS 3A12 and IM Section 6.*
- [ ] القسم 1 من دليل المعلومات يعرض رسماً بثلاثة مناظر مع الأبعاد الرئيسية، والارتفاع يتغير مع ضغط الدعامة الأمامية والإطارات والحمل. — *Content of IM Section 1 written from memory; check the figure and its notes.*
- [ ] تعريفات الخط الجانبي وخط المنسوب ومحطات الجناح المقيسة من خط المنتصف، وتقسيم طائرات النقل إلى مناطق مرقمة ضمن ATA 06. — *General conventions from memory; confirm in AF Chapter 1 (Location Numbering Systems) and iSpec 2200 chapter 06. Cessna 172 manuals may use different station conventions.*
- [ ] القسم 6 من دليل المعلومات يعطي لكل منطقة أمتعة ذراعاً واحدة تُستعمل في حساب الوزن والاتزان، ولا تساوي أياً من حدّي المنطقة. — *From the batch-02 fact-check; the arm values are not in content/facts, so the lesson gives no number. Confirm the loading arrangement figure in IM Section 6.*
### E021 — الرفع والإسناد (draft)
- [ ] مواقع نقاط الرفع ووسائد الرفع في 172 وطريقة رفع عجلة رئيسية واحدة. — *Jack points are paid maintenance-manual data (catalog note); not given in the lesson. Confirm the method and locations in the Cessna 172 maintenance manual, chapter 07.*
- [ ] رفع العجلة الأمامية في 172 بخفض الذيل بالضغط عند حاجز في مخروط الذيل أو بتثقيله، وعدم الضغط على المثبت الأفقي. — *Common practice written from memory; confirm in the maintenance manual and IM Section 8 (ground handling).*
- [ ] عند رفع الطائرة كلها يُسند الذيل أو يُثقَّل حسب الدليل، وقد يطلب الدليل حداً للوقود أو تفريغه. — *From memory; confirm the jacking procedure and fuel conditions in the maintenance manual.*
- [ ] أنواع الرافعات ووسائد الرفع وأقفال الأمان وخطوات الرفع والإنزال كما وردت. — *Written from general shop practice; the chapter location (GEN Chapter 1) comes from the catalog sources_hint. Confirm the jacking section in FAA-H-8083-30B.*
- [ ] استرداد الطائرة بعد حادث برافعة علوية وحبال يحدده دليل الصيانة وإجراءات الاسترداد. — *General statement; hoisting provisions for the 172 not checked in the maintenance manual.*
### E022 — التسوية والوزن (draft)
- [ ] وسيلة التسوية لطائرة 172 تحددها صحيفة بيانات شهادة النوع (موضع يوضع عليه ميزان الماء)، ولم تُذكر قيمتها في الدرس. — *Leveling means is a TCDS 3A12 value (needs_review seed); confirm on the current revision in FAA DRS and in the maintenance manual chapter 08 before adding any detail.*
- [ ] الوزن الفارغ الأساسي يضم الوقود غير القابل للاستعمال والسوائل اللازمة للتشغيل والزيت كاملاً في صيغة الأدلة الحديثة، وبعض الطائرات الأقدم اعتمدت تعريفاً لا يضم إلا الزيت غير القابل للتصريف. — *Written from memory of GEN Chapter 6 and the GAMA format; verify the definitions in GEN Chapter 6 and IM Section 6, and the older definition for 172N/P (all 172N/P data is needs_review).*
- [ ] تحرير الفرامل أثناء قراءة الموازين، والوزن داخل هنجر مغلق، وتسوية الطائرات الخفيفة بتعديل امتداد الدعامة الأمامية أو ضغط الإطارات أو بحشوات تحت العجلات. — *General weighing practice written from memory; confirm in GEN Chapter 6 and in the 172 maintenance manual weighing procedure.*
- [ ] إعادة الوزن الفعلي تلزم عند ضياع السجل أو بعد تغييرات كبيرة يصعب حسابها، وقد تطلب السلطة المحلية أو المشغل إعادة الوزن دورياً. — *General statement; reweighing requirements depend on the operator and the national authority (e.g. Iraqi CAA) and were not checked.*
### E023 — السحب والمناولة الأرضية (draft)
- [ ] حد زاوية دوران العجلة الأمامية عن المنتصف لكل جهة عند السحب بمركبة، وتجاوزه يضر جهاز الهبوط الأمامي. — *Fact tow.nose_turn_limit was proposed from memory in content/facts.d/E023.json (needs_review); confirm the value and wording in IM Section 8, Ground Handling.*
- [ ] دليل المعلومات يصف قضيب السحب على العجلة الأمامية بأنه أسهل طريقة وأكثرها أماناً، وينبّه إلى ارتفاع الذيل مع اهتزاز الدعامة الأمامية أو نقص ضغطها أو ضغط الإطار الأمامي عند الإدخال إلى الهنجر. — *Paraphrased from memory of IM Section 8 (Ground Handling); confirm against the manual before publishing.*
- [ ] يجب إزالة قفل دفة الاتجاه الخارجي قبل السحب لأن الدفة مرتبطة بتوجيه العجلة الأمامية. — *From memory of the IM towing caution; confirm in IM Section 8 and the maintenance manual chapter 09.*
- [ ] رفع الأنف للتدوير بالضغط على مخروط الذيل عند حاجز يحدده الدليل، وعدم الدفع على أسطح التحكم أو أطراف المروحة. — *Common shop practice written from memory; confirm the approved push and press points in the 172 maintenance manual.*
- [ ] توزيع أدوار فريق السحب (قائد، ومراقبا الجناحين والذيل، وشخص مؤهل على الفرامل) والسحب بسرعة المشي، والتوجيه بالإشارات الموحدة. — *General ramp practice; the chapter location (GEN Chapter 1) comes from the catalog sources_hint. Confirm the towing and hand-signal sections in FAA-H-8083-30B.*
### E024 — الإيقاف والربط والتخزين (draft)
- [ ] دليل المعلومات ينبّه إلى عدم ضبط فرامل الوقوف حين تكون الفرامل ساخنة جداً أو في الطقس البارد حين قد تتجمد الرطوبة فيها. — *Paraphrased from memory of IM Section 8 (Parking); confirm the wording.*
- [ ] نقاط ربط 172 تحت الجناحين وفي الذيل وقد يذكر الدليل نقطة عند الأنف، مع قفل دفة الاتجاه الخارجي وغطاء أنبوب بيتو. — *From memory of IM Section 8 (Tie-down); the required rope or chain strength is not given in the lesson. Confirm tie-down points and items in the IM.*
- [ ] ترك ارتخاء قليل في الحبال التي تنكمش إذا ابتلت، واستعمال عقد لا تنفلت. — *General tie-down practice written from memory; confirm in GEN Chapter 1 (securing aircraft).*
- [ ] صانع المحرك يرى أن التشغيل الأرضي لا يغني عن الطيران وقد يزيد التكثف، وإجراءات حفظ المحرك (زيت حافظ، وسدادات التجفيف، وإغلاق الفتحات) من منشوراته. — *SL114 (cited) is only a list of Lycoming publications and points to Service Letter L180 for engine preservation; L180 itself is not in content/sources.json and was not checked. Confirm the ground-run and preservation guidance and its intervals in L180, then cite it.*
- [ ] مستويات التخزين (جاهز للطيران، ومؤقت أو طويل) ومددها، وملء الخزانات أو تفريغها، وتدوير المروحة يدوياً أثناء التخزين، تختلف بين دليل الطائرة ودليل المحرك. — *Storage categories and intervals are not in content/facts; confirm in IM Section 8 (Flyable storage) and the engine maker's preservation publication. No intervals are given in the lesson.*
### E025 — اللوحات والعلامات (draft)
- [ ] الفقرة 91.9 تمنع تشغيل الطائرة دون الالتزام بالحدود الواردة في دليلها وعلاماتها ولوحاتها. — *تحقق في eCFR: نص 14 CFR 91.9 كُتب من الذاكرة. والسلطة المحلية (مثل سلطة الطيران المدني العراقية) قد تختلف.*
- [ ] إن كانت علامات العداد مرسومة على الزجاج فيجب أن توجد علامة انزلاق بين الزجاج وعلبة العداد. — *From memory of the Part 23 certification rule on instrument markings; confirm in eCFR (14 CFR 23 instrument marking requirements) and AC 43.13 before publishing.*
- [ ] قائمة لوحات 172S (لوحة الحدود قرب الطيار، ولوحة الأمتعة، ولوحة صمام الانتقاء، وعلامات فتحات الوقود والزيت، وعلامات منع الدوس) ومحتوى علامة الوقود (النوع والدرجة والسعة). — *Written from memory of IM Section 2 (Placards) and typical aircraft markings; confirm the exact list, wording and locations in the IM. No placard text is copied.*
- [ ] لوحة التعريف تحمل اسم الصانع والطراز والرقم التسلسلي، وعلامات التسجيل تحدد سلطة دولة التسجيل مقاسها وموضعها، والبادئة YI للعراق. — *General knowledge (FAA model: identification and registration marking rules of Part 45; ICAO nationality marks); no Part 45 source exists in sources.json. Confirm with Iraqi CAA rules.*
- [ ] فحص مجموعة المقصورة في Part 43 Appendix D (c) يشمل علامات العدادات. — *From memory; confirm the wording of 14 CFR Part 43 Appendix D paragraph (c) in eCFR.*
### E026 — الخدمة: الوقود والزيت والإطارات والدعامة (draft)
- [ ] درجات الوقود المعتمدة في دليل المعلومات، وأشهرها 100LL الأزرق. — *Fuel grades and colours are not in content/facts; confirm the approved grades in IM Section 2 (Fuel limitations) and Section 8.*
- [ ] أخذ عينات الوقود قبل كل رحلة وبعد كل تزود من كل نقاط التصريف تحت الجناحين وأسفل جسم الطائرة، وملء الخزانات بعد آخر رحلة لتقليل التكثف. — *Paraphrased from memory of IM Section 8 (Fuel Contamination) and the Section 4 preflight checklist, which call for sampling before every flight and after every refueling (FAA SAIB CE-10-40R1 also asks for all drains before each flight; not in sources.json). The number and locations of the drains are not given. Confirm against the IM.*
- [ ] يوصي الدليل بمستوى زيت أقل من الامتلاء للرحلات القصيرة وبالامتلاء للطويلة، والزيت المعدني في فترة التليين ثم الزيت المشتت عديم الرماد، واللزوجة حسب حرارة الجو. — *From memory of IM Section 8 (Oil) and Lycoming guidance; no level recommendations or temperatures are given in the lesson. Confirm in the IM and the engine maker's publications.*
- [ ] إضافة الهواء أو السائل إلى الدعامات وتعبئة السائل الهيدروليكي من الصيانة الوقائية في نموذج FAA. — *From memory of 14 CFR Part 43 Appendix A (c); verify in eCFR. Local authority rules may differ.*
- [ ] سائل الفرامل في 172 من النوع نفسه المستعمل في الدعامة الأمامية، ويُخزن في الأسطوانات الرئيسية المتصلة بالدواسات. — *Fact fluid.hydraulic (IM Section 8) names the fluid for brakes and nose strut; the reservoir arrangement was written from memory. Confirm in IM Section 7/8.*
### E027 — سلامة الساحة والتزود بالوقود (draft)
- [ ] التأريض إلى الأرض أثناء التزود تختلف المراجع والإجراءات المحلية في طلبه، والربط بين الطائرة ومعدات التزود هو الأساس. — *Written from memory of current fueling guidance; confirm what GEN Chapter 1 (fueling, static electricity) says about grounding versus bonding, and the local airport procedure.*
- [ ] ترتيب التوصيل والفصل: ربط المركبة بالطائرة أولاً، ثم ربط الفوهة قبل فتح الغطاء، والفصل بالعكس بعد إغلاق الغطاء. — *General fueling practice written from memory; confirm in GEN Chapter 1 and SSL28 (contents of SSL28 not checked).*
- [ ] أصناف المطافئ A وB وC وD وما يناسب كل صنف، وأن بعض المواد المطفئة تضر المحرك وتحتاج تنظيفاً بعده. — *From memory of GEN Chapter 1 (fire protection); confirm the classification and agent guidance there.*
- [ ] حروف أصناف المطافئ في الدرس من التصنيف الأمريكي (NFPA) الذي يعتمده كتاب FAA، والتصنيف الدولي المستعمل في بلدان كثيرة يختلف في معنى بعض الحروف ومنها C، والصنف B للسوائل القابلة للاشتعال في التصنيفين. — *From general knowledge of NFPA 10 and the international/European classes (ISO 3941 / EN 2: C = flammable gases, no letter for electrical fires, F = cooking oils); neither standard is in content/sources.json. Confirm, and check which system Iraqi airports and suppliers use.*
- [ ] المحرك المكبسي الذي زُوّد بوقود نفاث قد يُشغَّل ويُقلع بالوقود الباقي في الخطوط ثم يفقد القدرة باحتراق انفجاري، وبعض طائرات الفئة تعمل بمحركات ديزل تستعمل الوقود النفاث بتعديل معتمد. — *General misfueling knowledge written from memory; confirm with SSL28 and FAA misfueling guidance.*
- [ ] الخزان الممتلئ تماماً في الشمس قد يفيض من فتحة التهوية بسبب تمدد الوقود. — *General statement; confirm any related caution in IM Section 8 for the 172S vent system.*
### E028 — البراغي والصواميل والحلقات (draft)
- [ ] علامات رؤوس البراغي: صليب أو نجمة للفولاذ القياسي، وشرطة واحدة للفولاذ المقاوم للتآكل، وشرطتان لسبائك الألمنيوم، ومثلث للبرغي ضيق التفاوت. — *Head markings written from memory; confirm against the bolt identification table in GEN Chapter 7 and AC 43.13-1B Chapter 7.*
- [ ] قدر بروز السن من الصامولة بعد الشد يحدده AC 43.13، ورأس البرغي إلى الأعلى أو الأمام أو الخارج حين يسمح المكان. — *General rules from memory; the thread-protrusion requirement is not quantified in the lesson. Confirm the wording in AC 43.13-1B Chapter 7 and GEN Chapter 7.*
- [ ] الصامولة ذاتية القفل بحلقة غير معدنية لا تُستعمل في المواضع الحارة، وذاتية القفل لا تُستعمل حيث يدور البرغي أو الصامولة، وتُستبدل إن دارت بالأصابع بعد جزء القفل. — *From memory of AC 43.13-1B Chapter 7 (self-locking nuts); the temperature limit is not given in the lesson. Confirm the exact conditions there.*
- [ ] مواضع لا تُستعمل فيها حلقة القفل المشقوقة: الهيكل الأساسي والثانوي، والمواضع التي تُفك كثيراً أو تتعرض للتآكل، والمواضع التي قد يسبب فقدها ضرراً. — *From memory of AC 43.13-1B Chapter 7 (lock washers); confirm the list there.*
- [ ] عُدد هيكل 172 (مفصل دفة الارتفاع، ودعامة الجناح، والذراع الزاوي، وقاعدة المحرك) يحددها كتالوج قطع الهيكل من صانع الطائرة ودليل الصيانة. — *The 172 airframe illustrated parts catalog is not among our sources (content/sources.json); the cited IPC is the Lycoming IO-360-L2A engine parts catalog and covers engine hardware only. Add an airframe parts catalog source or confirm in the 172 maintenance manual.*
- [ ] رموز المواصفات AN وMS وNAS يتبعها أرقام وحروف تدل على القطر والطول والمادة ووجود ثقب للمسمار الفاصل. — *General description from GEN Chapter 7; no specific codes or part numbers are given. Confirm the code structure there.*
### E029 — البرشام والمسامير اللولبية (draft)
- [ ] علامات رؤوس البرشام: النقرة لسبيكة 2117 التي تُدق كما وصلت، والنقطة البارزة لسبيكة 2017، والشرطتان البارزتان لسبيكة 2024. برشام 2017 و2024 هو «برشام الثلاجة» الذي يُعالج حرارياً ويُحفظ مبرداً حتى يُدق، أما برشام 7050 (E) فيُدق كما وصل. — *Corrected after fact-check batch-03 (icebox rivets are 2017-T and 2024-T; 7050 is driven as received per the U.S. Air Force aircraft structural repair technical order cited in the fact-check report, which is not in sources.json). Head markings written from memory; confirm against the rivet identification table in GEN Chapter 7 and AF Chapter 4.*
- [ ] قطر البرشامة يُختار حسب سماكة أسمك صفيحة، والمسافة من الحافة وخطوة البرشمة تُقاس بمضاعفات القطر. — *Principles from memory of AC 43.13-1B Chapter 4; no values are given in the lesson. Confirm the wording and that the 172 structural repair data does not override them.*
- [ ] طريقة إزالة البرشامة: الثقب من جهة الرأس المصنوع بمثقب أصغر قليلاً من الساق، ثم فصل الرأس ودفع الساق، وحل الثقب المتوسع ببرشامة أكبر قطراً مع الحفاظ على المسافة من الحافة. — *Shop practice written from memory; confirm in AF Chapter 4 and AC 43.13-1B Chapter 4.*
- [ ] البرشامة العمياء لا تحل محل المصمتة إلا حيث تسمح البيانات المعتمدة، والمسمار ذاتي اللولبة للأجزاء غير الإنشائية فقط. — *From memory of AC 43.13-1B Chapters 4 and 7; confirm the substitution conditions and screw limitations there.*
### E030 — سلك الأمان والمسامير الفاصلة (draft)
- [ ] عدد القطع في سلسلة الجدل المزدوج محدود في AC 43.13، وطريقة السلك المفرد للقطع المتقاربة في نمط مغلق ولأدوات الطوارئ بسلك القص. — *From memory of AC 43.13-1B Chapter 7 (safetying); no counts or wire diameters are given. Confirm the rules there.*
- [ ] الطريقة المفضلة لثني المسمار الفاصل (طرف فوق نهاية البرغي وطرف على وجه الصامولة) والطريقة البديلة حول جانبي الصامولة. — *From memory of AC 43.13-1B Chapter 7 (cotter pin safetying); confirm the figure and wording.*
- [ ] محاذاة الصامولة التاجية بالشد ضمن مدى العزم وعدم فكها، والحل من الدليل إن لم يتحاذ الشق. — *Standard practice from memory of AC 43.13-1B Chapter 7 and GEN Chapter 7; confirm the wording.*
- [ ] مرشح الزيت ووصلات الشد وأجزاء نظام التحكم في 172 من مواضع القفل الميكانيكي. — *Locations named as examples from memory; confirm which fasteners on the 172S and IO-360-L2A are safety-wired or cotter-pinned in the maintenance manuals.*
### E031 — العزم وأدوات القياس الدقيقة (draft)
- [ ] قاعدة تصحيح قراءة مفتاح العزم مع وصلة على امتداده (القراءة = العزم المطلوب × طول الذراع ÷ (طول الذراع + طول الوصلة))، وأن الوصلة العمودية لا تحتاج تصحيحاً. — *Standard formula written from memory; confirm where it appears in FAA-H-8083-30B (Chapter 7 torque section or Chapter 11 torque wrenches) and its wording.*
- [ ] القيم العامة لعزم الشد في AC 43.13 مكتوبة لأسنان نظيفة جافة، والأسنان المزيّتة تعطي شداً أكبر بالعزم نفسه، وقيمة الصانع تتقدم على الجدول العام. — *From memory of the notes to the torque table in AC 43.13-1B Chapter 7; no torque values are given in the lesson. Confirm the wording.*
- [ ] شد الصامولة لا رأس البرغي كلما أمكن، وإضافة عزم احتكاك الصامولة ذاتية القفل إلى القيمة حين يطلب المرجع ذلك. — *Standard practice from memory of AC 43.13-1B Chapter 7 and GEN Chapter 7; confirm the exact guidance and when the friction drag is added.*
- [ ] أنواع مفاتيح العزم (الذراع المنحني، والقضيب الملتوي بساعة، والطقطقة)، وحفظ مفتاح الطقطقة مُرخى إلى أدنى قيمة، واختيار مفتاح تقع القيمة في الجزء الأوسط من مداه. — *From memory of GEN Chapter 11 and general workshop practice; storage and usable range follow the tool maker's instructions. Confirm.*
- [ ] الفقرة 43.13(a) تطلب استعمال الأدوات والمعدات اللازمة وفق الممارسات المقبولة في الصناعة، والأداة الخاصة التي يوصي بها الصانع أو ما يعادلها مما تقبله السلطة. — *تحقق في eCFR: 14 CFR 43.13(a) كُتب من الذاكرة، ولا يوجد مصدر Part 43 (غير الملحق D) في sources.json.*
- [ ] الشد الخاطئ لشمعة الإشعال قد يجعلها تنفك أو يتلف الأسنان في رأس الأسطوانة. — *General example, not taken from the engine manufacturer's documents; confirm with the engine maintenance data before use.*
### E032 — الأنابيب والخراطيم والوصلات (draft)
- [ ] الفقرة (d) من الملحق D في Part 43 تطلب فحص الخطوط والخراطيم والمرابط في مجموعة المحرك والكنّة بحثاً عن التسرب وسوء الحالة والارتخاء. — *Paraphrased from memory of 14 CFR Part 43 Appendix D (d); check the current wording in eCFR.*
- [ ] حجم الأنبوب يُكتب برقم بعد شرطة يدل على قطره الخارجي بأجزاء من ستة عشر من الإنش، والخرطوم يُعرّف بقطره الداخلي. — *Sizing convention from memory of GEN Chapter 9; confirm wording (no sizes are given in the lesson).*
- [ ] في 172S تمر خطوط الوقود من الخزانين إلى صمام الانتقاء ثم إلى المقدمة، وتنزل خطوط المكابح على أرجل جهاز الهبوط، وتغذي خطوط رفيعة من الفولاذ المقاوم للصدأ فوهات الحقن من صمام التوزيع. — *General layout from the IM Section 7 system description and memory; line materials and routing are not in content/facts. Confirm in the maintenance manual.*
- [ ] زاوية البوق في وصلات الطائرات القياسية تختلف عن وصلات السيارات، ولا يوضع مانع على سطح البوق، ويوضع المانع على الأسنان الخارجية المخروطية فقط مع ترك أول سن نظيفاً. — *Standard practice from memory of GEN Chapter 9; flare angles deliberately not stated. Confirm.*
- [ ] الخرطوم يقصر قليلاً تحت الضغط فيحتاج ارتخاءً، وله نصف قطر انحناء أدنى، ويحمل علامة تاريخ التصنيع، وبعض الأدلة تحدد عمراً لخراطيم حجرة المحرك، وأمام الجدار الناري تُستعمل خراطيم مقاومة للنار أو مغطاة. — *From memory of GEN Chapter 9 and general practice; any hose life limit or fire-resistance requirement for the 172S and IO-360-L2A must come from the manufacturers' manuals.*
- [ ] شريط تعريف الخطوط يحمل اسم السائل ولوناً ورمزاً وسهماً لاتجاه الجريان، وقد لا يوجد على 172S. — *From memory of GEN Chapter 9; colors and symbols deliberately not listed. Whether 172S lines carry such tapes is unknown.*
- [ ] سائل مكابح السيارات لا يوضع في نظام مكابح 172S لأن السائل غير المطابق قد يتلف الموانع. — *General principle; the fluid type comes from fact fluid.hydraulic (IM Section 8). Confirm the compatibility statement in the maintenance manual.*
### E033 — التعرف على التآكل ومعالجته (draft)
- [ ] وصف أشكال التآكل وأسبابها: النقري، والغلفاني وتآكل الفجوات، والبين حبيبي من معالجة حرارية غير صحيحة، والتقشري في المعدن المدرفل أو المبثوق، والخيطي من تحضير سطح سيئ، والتشقق بالتآكل الإجهادي. — *Summarised from memory of GEN Chapter 8 and AC 43.13-1B Chapter 6; confirm the wording and causes.*
- [ ] لا يُستعمل صوف الفولاذ أو الفرشاة الفولاذية على الألومنيوم، ويُتجنب الكشط الزائد الذي يزيل طبقة الألومنيوم النقي الواقية. — *Standard practice from memory of AC 43.13-1B Chapter 6 and AC 43-4B; confirm.*
- [ ] تسلسل المعالجة: التنظيف، والإزالة الكاملة، والتنعيم، والقياس مقابل الحدود، وطلاء التحويل الكيميائي، ثم الطلاء الأساسي والنهائي أو مركب منع التآكل، والتسجيل. — *General sequence from memory of AC 43.13-1B Chapter 6; damage limits deliberately not given. Materials and limits for the 172S come from the maintenance manual.*
- [ ] مناطق التآكل المذكورة في 172S (البطارية، ومجرى العادم، وتحت الأرضية، وسكك المقاعد، والأبواب، ووصلات الدعامات، والعارضة العابرة، ودفة الارتفاع، وأرجل جهاز الهبوط). — *General experience and prior research, not a verified list for the 172S; confirm against the manufacturer's corrosion program for the model.*
- [ ] سلطة الطيران الأسترالية نشرت نشرات صلاحية عن تآكل العارضة العابرة ودفة الارتفاع في 172، وعن تآكل وتشقق أرجل جهاز الهبوط الرئيسي في طائرات سيسنا. — *Prior research (CASA-57, CASA-53, CASA-51); links marked verify in sources.json. Confirm titles and the models covered.*
- [ ] AC 43-4B مرجع FAA للتحكم في التآكل. — *Source AC43-4B is prior_research in sources.json (verify the link is live and the current revision).*
### E034 — الفحص غير الإتلافي (draft)
- [ ] قدرات الطرق وحدودها كما وردت: السائل النافذ للعيوب المفتوحة على السطح في المواد غير المسامية، والجسيمات المغناطيسية للمواد المغناطيسية مع المغنطة في اتجاهين وإزالة المغنطة بعدها، والتيارات الدوامية للمعادن الموصلة وكثيراً عبر طلاء رقيق ولقياس الموصلية، والموجات فوق الصوتية لقياس السماكة والعيوب الداخلية، والأشعة للعيوب الداخلية، والنقر للمواد المركبة. — *Summarised from memory of AC 43.13-1B Chapter 5 and GEN Chapter 10; confirm the wording and limits.*
- [ ] الصنفرة أو التنعيم بالرمل قبل الفحص بالسائل النافذ قد تسحب المعدن فتغلق فم الشق. — *Standard caution from memory of AC 43.13-1B Chapter 5; confirm and check whether an etch step is required by the procedure.*
- [ ] الطرق المتخصصة تُجرى بيد أشخاص مدربين ومؤهلين حسب معيار معترف به. — *General statement; the qualification standard accepted by the FAA and by the Iraqi CAA is not in the project sources. Confirm.*
- [ ] المغنطة المتبقية قد تؤثر في البوصلة المغناطيسية إن كانت القطعة قريبة منها. — *General principle, not taken from 172S documents; confirm.*
- [ ] قاعدة المحرك وأرجل جهاز الهبوط ودعامة الجناح والمروحة أمثلة لقطع قد يطلب الدليل فحصها بطريقة غير إتلافية، وكثير من بنود الفحص الإضافي تطلب التيارات الدوامية. — *Examples from general knowledge; the actual 172S maintenance manual and SID items and their methods were not checked.*
### E035 — قراءة المخططات ومخططات الأسلاك (draft)
- [ ] أنواع الرسومات ومحتوى جدول العنوان وجدول المراجعات وقابلية التطبيق والملاحظات وأرقام المناطق، ومعاني الخطوط (المرئية والمخفية والمركز والأبعاد والقطع والتظليل). — *Summarised from memory of GEN Chapter 4; confirm the wording and line conventions.*
- [ ] لا يُقاس على الورقة لاستنتاج بعد غير مكتوب، والتفاوت العام في جدول العنوان حين لا يُكتب عند البعد. — *Standard drafting practice from memory of GEN Chapter 4; confirm.*
- [ ] مسار دائرة تسخين أنبوب بيتو في 172S: الناقل، ثم القاطع، ثم المفتاح، ثم عنصر التسخين، ثم الأرضي. — *Simplified generic path; only the breaker rating (cb.pitot_heat) and system voltage come from IM Section 7. The bus assignment, connectors and wire codes for the NXi 172S were not checked in the wiring diagrams.*
- [ ] بعض الدوائر قد تبقى موصولة بالبطارية مباشرة حين يكون المفتاح الرئيسي مطفأ، وللبطارية الاحتياطية دائرتها الخاصة. — *General caution; which 172S circuits are battery-direct was not checked. Confirm in the 172S wiring diagrams.*
- [ ] رمز كل سلك مطبوع على عازله عادة، ويُظهر مخطط الأسلاك كل سلك وموصل ودبوس ووصلة وأرضي. — *General aerospace wiring practice; the manufacturer's wire coding for the 172S was not checked.*
### E036 — مواد الطائرات ومواصفات القطع (draft)
- [ ] نظام تسمية سبائك الألومنيوم المشكّلة بالرقم الأول للعنصر الرئيسي (1xxx ألومنيوم نقي، 2xxx نحاس، 3xxx منغنيز، 4xxx سيليكون، 5xxx مغنيسيوم، 6xxx مغنيسيوم وسيليكون، 7xxx زنك) ورموز الحالة O وH وT، ومعنى 2024-T3 و6061-T6، وخصائص 2024 و6061 و7075 كما وردت. — *From memory of GEN Chapter 7; confirm the wording and the temper definitions.*
- [ ] هيكل 172S أساساً من سبائك الألومنيوم، وقاعدة المحرك من أنابيب فولاذية ملحومة، وأرجل جهاز الهبوط الرئيسي من فولاذ نابضي، وأغطية العجلات من مادة مركبة، والزجاج الأمامي من بلاستيك شفاف. — *General knowledge; only the spring-steel main gear comes from the parts catalog. The exact alloys and materials of the 172S were not checked in the maintenance manual or parts catalog.*
- [ ] تسمية الفولاذ بأرقام يدل أولها على النوع، وسلسلة 41xx من فولاذ الكروم والموليبدنوم شائعة في الأنابيب الملحومة وقواعد المحركات. — *From memory of GEN Chapter 7 and AC 43.13-1B Chapter 4; confirm.*
- [ ] حالة المعالجة لا تُرى بالعين، وتُتحقق باختبار الصلادة أو بقياس الموصلية، والتسخين أو اللحام يغيّر خصائص القطعة المعالجة. — *From memory of GEN Chapter 7 and AC 43.13-1B Chapter 4; confirm.*
- [ ] في نموذج FAA تُرفق بالقطع عادة وثيقة إفراج مثل Form 8130-3، والمادة بلا وثيقة مصدر تُعزل. — *General FAA practice from memory; the documents accepted by the Iraqi CAA are not in the project sources. Confirm.*
- [ ] برادة المغنيسيوم قابلة للاشتعال ولها مطفأة خاصة. — *General shop-safety knowledge; confirm with the GEN handbook and the shop's safety data.*
### E037 — العوامل البشرية في الصيانة (draft)
- [ ] نموذج PEAR بمجموعاته الأربع (الناس والبيئة والأفعال والموارد) وقائمة العوامل الاثني عشر كما وردت في الدرس. — *Written from general maintenance human-factors knowledge; confirm the model and the list wording against FAA-H-8083-30B Chapter 14.*
- [ ] تصنيف الخطأ إلى هفوة وسهو وخطأ في القرار ومخالفة متعمدة، ونموذج «شرائح الجبن» لتراكم الأسباب. — *General human-factors literature from memory; check whether GEN Chapter 14 uses these terms and adjust the wording to the source.*
- [ ] كثير من الورش تطلب فحصاً ثانياً مستقلاً لأدوات التحكم حتى حيث لا تفرضه اللوائح. — *Industry practice statement, not a cited rule; confirm what the Iraqi CAA and the operator's procedures require for flight-control work on a 172.*
- [ ] التوقيع في سجل الصيانة شهادة بأن العمل أُنجز حسب البيانات الصحيحة. — *تحقق في eCFR: مضمون 14 CFR 43.9 و43.13 كُتب من الذاكرة، والسجلات المطلوبة محلياً تحكمها أنظمة سلطة الطيران المدني العراقية.*
- [ ] توجد في الولايات المتحدة برامج إبلاغ طوعي عن أخطاء الصيانة، وللسلطة العراقية أنظمتها الخاصة. — *General statement; the program names and the Iraqi CAA reporting system are not in the project sources.*
- [ ] اتجاه الحركة الصحيح: دفع العجلة يخفض الحافة الخلفية لدفة الارتفاع، وإدارتها لليسار ترفع الجنيح الأيسر وتخفض الأيمن. — *Standard control-direction convention (AF Chapter 2); confirm against the 172 maintenance manual rigging check before publication.*
### E038 — الهيكل شبه الأحادي القشرة للطائرة 172 (draft)
- [ ] 172S معدنية في أغلب هيكلها من سبائك الألومنيوم، بجسم وجناح شبه أحاديي القشرة، وقاعدة محرك من أنابيب فولاذية على الجدار الناري، وأرجل هبوط رئيسية من فولاذ نابضي مثبتة ببنية أسفل الجسم. — *Structural description from memory and the parts catalog; confirm in AF Chapter 1 and the 172 maintenance manual.*
- [ ] حدود معامل الحمل في الفئتين العادية وutility كما في دليل المعلومات. — *Values are from the 2004 Information Manual; confirm they match the current POH of NXi aircraft (needs_review_seed).*
- [ ] أساس الاعتماد يضيف هامش أمان فوق الحمل الحدّي قبل الانهيار، والهيكل الذي تجاوز الحد الحدّي قد يتشوه تشوهاً دائماً. — *General certification principle from memory (14 CFR Part 23 factor of safety); no value is given. Verify wording in eCFR and AF Chapter 1.*
- [ ] التجعد المائل بين المقويات قد يدل على حمل قص أو التواء زائد، والتموج الذي يطقطق قد يعني ضعف التثبيت أو حملاً سابقاً زائداً. — *Inspection interpretation from general knowledge; confirm with AF Chapter 1/4 and the manufacturer's structural inspection guidance.*
- [ ] دعامة جناح 172 مشدودة في الطيران بمعامل حمل موجب ومضغوطة على الأرض. — *Basic strut-braced wing mechanics; confirm with AF Chapter 1 before publication.*
### E039 — هيكل الجناح: العوارض والأضلاع والقشرة (draft)
- [ ] في جناح 172 عارضتان أمامية وخلفية، والقلابات والجنيح مثبتة بمفصلات وحوامل تنقل أحمالها إلى الهيكل عند العارضة الخلفية. — *Based on the parts catalog names and memory; confirm the wing layout and hinge attachment in AF Chapter 1 and the 172 maintenance manual.*
- [ ] خزان الوقود في 172S مدمج في بنية الجناح، حيّز بين العوارض والأضلاع مختوم بمانع تسرب. — *Tank construction from memory and the parts catalog name; confirm in IM Section 7 and the maintenance manual for the serial range.*
- [ ] طرف الجناح غطاء غير حامل يُثبت بمسامير وفيه ضوءا الموقع والوميض، وضوءا الهبوط والدرج في الحافة الأمامية للجناح الأيسر، والمنارة على الزعنفة. — *wingtip is marked verify in appendix C; confirm material, attachment and the light locations for the 172S, which may differ by serial number.*
- [ ] أي عمل إنشائي في منطقة الخزان المدمج يحتاج تفريغ الوقود والتهوية وإعادة الختم حسب الدليل. — *General integral-tank practice; the actual procedure and sealant are in the paid maintenance manual and are not reproduced.*
### E040 — دعامات الجناح ووصلاتها والعارضة العابرة (draft)
- [ ] مسار الحمل في 172: وصلات العارضتين عند الجذر، والعارضة العابرة في سقف المقصورة تربط نقطتي تثبيت الجناحين ببعضهما وبالجسم، والدعامة بين الجناح وأسفل الجسم. — *Structural description from memory; confirm the attach arrangement in AF Chapter 1 and the 172 maintenance manual.*
- [ ] دعامة 172 أنبوب ألومنيوم بمقطع انسيابي قد يتآكل من الداخل، وفي أسفله فتحات تصريف. — *From memory; confirm strut construction, drain provisions and any internal inspection method in the maintenance manual.*
- [ ] صدرت عن FAA في الماضي توجيهات صلاحية بشأن تآكل دعامات الجناح في طائرات سيسنا ذات الجناح العلوي. — *Memory, no AD number cited on purpose; search the FAA DRS by model and serial number and add the applicable AD reference if confirmed.*
- [ ] سلطة الطيران المدني الأسترالية نشرت نشرة صلاحية عن تآكل العارضة العابرة في طائرات 172. — *Source CASA-57 is prior_research (link not verified); confirm the bulletin content and its applicability to the 172S.*
- [ ] الماء المتسرب من موانع الزجاج والأبواب أو من فتحات التهوية قد يصل إلى العارضة العابرة، وبرامج الفحص الإضافي للطائرات المتقادمة تتناول هذه المنطقة. — *Water paths are an inference; SID coverage of the carry-through spar is from memory. Confirm with CASA-57 and the Cessna SID for the serial range.*
- [ ] الفصل 6 من AC 43.13-1B يشرح التعرف على التآكل وإزالته وحماية المعدن بعده. — *Chapter scope from memory; confirm the chapter title and sections in the current AC 43.13-1B.*
- [ ] يجب إسناد الجناح بالحوامل قبل فك أي برغي من وصلة الدعامة أو الجناح. — *General safe practice; the exact support procedure is in the paid maintenance manual and is not reproduced.*
### E041 — جسم الطائرة والحواجز ومخروط الذيل (draft)
- [ ] تقسيم جسم 172 ومواضع الأحمال: الحواجز الخلفية تحمل نقاط تثبيت المثبتين، وقوائم الأبواب قريبة من وصلات الجناح، وبنية الأرضية فوق جهاز الهبوط الرئيسي، والكابلات تمر في مخروط الذيل على بكرات وأدلة. — *Structural description from memory and the parts catalog; confirm in AF Chapter 1 and the 172 maintenance manual.*
- [ ] حدود الوزن لمناطق الأمتعة تعكس أيضاً ما تتحمله الأرضية وبنيتها، لا مركز الثقل وحده. — *Inference from general weight-and-balance practice; confirm the wording and basis of the limits in IM Section 6.*
- [ ] تحت مخروط الذيل حلقة ربط يتكرر عندها ضرر الاحتكاك بالمدرج، واصطدام الذيل يستوجب فحص الحواجز الخلفية ونقاط تثبيت المثبتين والكابلات. — *From memory; confirm the tail tie-down location and the tail-strike inspection in the maintenance manual.*
- [ ] بعض الألواح الرقيقة تتموج قليلاً بطبيعتها، والتموج الجديد أو المتزايد يحتاج تقييماً. — *General inspection guidance; acceptance criteria are in the manufacturer's structural data and are not given.*
- [ ] رواسب العادم على البطن والماء المتجمع تحت الأرضية من أسباب التآكل الشائعة في هذه المنطقة. — *General corrosion guidance (AC 43.13-1B Chapter 6, GEN Chapter 8) from memory; confirm the areas listed in the AC.*
### E042 — الذيل وتآكل دفة الارتفاع (draft)
- [ ] نشرة CASA (AWB 53-006، عام 2007) لطرازات 172 حتى 172N ولطراز 188 عن تآكل شديد في محوّل أنبوب الالتواء لدفة الارتفاع يصعب رؤيته، وأوصت بفحصه بضوء ومرآة، وقد يلزم فك الدفة. — *CASA-53 is prior_research; the bulletin file was not opened (casa.gov.au blocked), content is from web search summaries. Applicability to the 172S is unconfirmed. A CASA page titled 'Elevator Torque Tube Corrosion - CANCELLED' suggests it may be cancelled or superseded; check. FAA SAIB CE-17-25 (2017) on elevator torque tube cracking and corrosion may be closer to the 172S but is not in sources.json.*
- [ ] دفة الارتفاع نصفان يربطهما عند جذرهما أنبوب الالتواء، ويتصل بكل نصف بمحوّل مثبت فيه. — *General 172 layout from memory; confirm the torque tube and adapter arrangement for the 172S in the maintenance manual.*
- [ ] في طرفي دفة الارتفاع وأعلى دفة الاتجاه امتدادات أمام خط المفصلة فيها أثقال موازنة، ولسان الموازنة على الحافة الخلفية لدفة الارتفاع. — *From memory; elevator_trim_tab is marked verify in appendix C. Confirm horn and weight locations and the trim tab side in the maintenance manual.*
- [ ] أسباب التآكل داخل دفة الارتفاع: الماء الداخل والمتكاثف، وفتحات التصريف المسدودة، والأسطح المتلامسة، والتآكل الغلفاني حول الأثقال والبراغي. — *General corrosion principles from GEN Chapter 8 and AC 43.13-1B Chapter 6, applied to this surface by inference; they are not findings of CASA-53, which concerns the torque tube adapter.*
- [ ] يمكن النظر داخل دفة الارتفاع بمنظار داخلي عبر الفتحات التي يسمح بها الدليل. — *Borescope access not confirmed for the 172 elevator; check the maintenance manual for the recommended access.*
- [ ] أي إصلاح أو طلاء في سطح تحكم يستوجب فحص موازنته حسب الدليل قبل الطيران. — *Standard practice; balance limits and procedure are in the paid maintenance manual and are not reproduced (see E046).*
### E043 — الأبواب والنوافذ والزجاج الأمامي (draft)
- [ ] الفقرة (c) من الملحق D تطلب فحص النوافذ والزجاج الأمامي بحثاً عن التدهور والكسر، والأبواب تدخل في فحص الجسم وأنظمته. — *تحقق في eCFR: نص 14 CFR Part 43 Appendix D (c) و(d) كُتب من الذاكرة ولم يُقارَن بالنص الحالي.*
- [ ] الزجاج الأمامي ونوافذ 172 من البلاستيك الشفاف من نوع الأكريليك عادة. — *Material from memory; confirm in the maintenance manual or parts catalog description for the 172S.*
- [ ] قائمة التنظيف: الماء والصابون والقماش الناعم، ومنع المسح الجاف والوقود والكحول والأسيتون والمرققات ومنظفات الزجاج المنزلية. — *Summarized from memory of AF Chapter 7 and AC 43.13-1B Chapter 3; confirm the lists and the manufacturer's approved cleaners.*
- [ ] ثقب إيقاف الشق في البلاستيك الشفاف حل محدود المواضع، والشق في مجال رؤية الطيار يعني الاستبدال غالباً. — *From memory of AC 43.13-1B Chapter 3; confirm acceptance criteria in the maintenance manual. No hole sizes are given.*
- [ ] استبدال النوافذ الجانبية قد يُعد صيانة وقائية إن لم يمس الهيكل أو الأنظمة، والزجاج الأمامي ليس من هذه القائمة. — *تحقق في eCFR: 14 CFR Part 43 Appendix A (c) كُتب من الذاكرة، والصيانة الوقائية محلياً تحكمها أنظمة سلطة الطيران المدني العراقية.*
- [ ] باب المقصورة في 172 على جانبي الطائرة، له مفصلات ومزلاج ومانع تسرب، وفيه نافذة تُفتح. — *cabin_door is marked verify in appendix C; confirm the door description in IM Section 7 and the maintenance manual.*
- [ ] يسمح دليل المعلومات بفتح نوافذ الأبواب حتى السرعة المذكورة. — *Value from the 2004 Information Manual; confirm against the current POH of NXi aircraft.*
### E044 — أساسيات إصلاح الصفائح المعدنية (draft)
- [ ] مبادئ الإصلاح المعدني (المتانة والشكل والوزن والحماية من التآكل)، وأن الإصلاح الأصلب بكثير ينقل تركيز الإجهاد إلى حوافه. — *Summarized from memory of AF Chapter 4; confirm the wording of the repair principles in FAA-H-8083-31B. The fact-checker recalls them as original strength, original contour, minimum weight, then flutter and vibration precautions, with corrosion protection as a separate step.*
- [ ] تصنيف الضرر: مهمل، وقابل للإصلاح برقعة، وقابل للإصلاح بقطعة مُدخلة، ويستوجب الاستبدال. — *Classification from memory of AF Chapter 4; confirm the category names and definitions.*
- [ ] AC 43.13 بيانات مقبولة للإصلاحات الصغيرة، والإصلاح الكبير يحتاج بيانات معتمدة ويُوثق على Form 337. ويجوز أن يكون AC 43.13 بيانات معتمدة لإصلاح كبير إذا ناسب المنتج وانطبق مباشرة على الإصلاح ولم يخالف بيانات الصانع، مع ذكر الفصل والصفحة والفقرة في الخانة 8 من Form 337. — *From the AC 43.13-1B preface as summarized in web search results (fact-check batch 05) and 14 CFR Part 43; confirm the exact wording in the AC and eCFR. Local documentation is set by the Iraqi CAA.*
- [ ] التخويش للصفيحة السميكة والتنقير للرقيقة، وسماح الثني يعتمد على زاوية الثني ونصف قطره وسماكة المعدن، وأصغر نصف قطر للثني يعتمد على السبيكة وحالتها وسماكتها. — *General sheet-metal practice from AF Chapter 4 and AC 43.13-1B Chapter 4; thickness thresholds and tables are deliberately not given.*
- [ ] تسلسل إصلاح برقعة كما ورد بخطواته التسع. — *Generic sequence written from memory; check against AF Chapter 4 and the manufacturer's structural repair data before publication.*
### E045 — القطع المركبة والبلاستيكية (draft)
- [ ] في 172S تُصنع أغطية العجلات وطرف الجناح وبعض الأغطية الصغيرة غالباً من مواد مركبة أو بلاستيك. — *Materials from memory; wingtip is marked verify in appendix C. Confirm part materials in the maintenance manual and parts catalog descriptions.*
- [ ] فحص النقر: الصوت الحاد يدل على طبقات ملتصقة، والمكتوم يدل غالباً على انفصال. — *General composite inspection practice; confirm the description in AF Chapter 7.*
- [ ] خطوات الإصلاح المشطوف للألياف الزجاجية، ونطاق AC 43.13 للأجزاء غير الحاملة. — *Summarized from memory of AC 43.13-1B Chapter 3 and AF Chapter 7; confirm the chapter scope and repair steps. No ply counts, overlaps or cure values are given.*
- [ ] اللدائن الحرارية قد تحتاج لاصقاً أو طريقة إصلاح خاصة بنوعها. — *General statement; confirm the thermoplastic repair guidance in AC 43.13-1B Chapter 3.*
- [ ] الطين المتراكم في غطاء العجلة قد يحتك بالإطار أو يعيق دورانه، والغطاء المنفصل في الطيران قد يضرب الذيل. — *Operational experience statement, not from a cited source; confirm with the maintenance manual and service information for wheel fairings.*
### E046 — الطلاء والتشطيب وموازنة الأسطح (draft)
- [ ] نظام التشطيب (طلاء التحويل ثم الأساسي ثم النهائي) وأسماء عيوب الطلاء وأسبابها كما وردت. — *Summarized from memory of AF Chapter 8; confirm the finishing system description and defect names in FAA-H-8083-31B.*
- [ ] شرح الموازنة الساكنة وطريقة فحصها: إسناد السطح عند خط المفصلة، وقياس العزم اللازم لموازنته، ومقارنته بالحدود، والتصحيح بالأثقال أو بإزالة الطلاء. — *From general AMT knowledge; it is not confirmed that AF Chapter 8 covers control-surface balancing (it may be in another AF chapter). The 172 method and limits are in the paid maintenance manual and are not given.*
- [ ] السطح الثقيل الحافة الخلفية أكثر عرضة للرفرفة، والطلاء يضيف وزناً خلف خط المفصلة غالباً. — *General flutter and balance principle; confirm wording with AF and the maintenance manual before publication.*
- [ ] إعادة الطلاء الكاملة تستوجب تحديث الوزن والاتزان بالوزن أو بالحساب حسب ما يقبله الدليل. — *General practice; the accepted method and record requirements depend on the maintenance manual and the Iraqi CAA.*
- [ ] بعض الطلاءات ومحفزاتها تضر الجهاز التنفسي بشدة عند الرش وتحتاج جهاز تنفس مناسباً. — *General safety statement; specific hazards and protection come from each product's safety data sheet.*
### E047 — بنية نظام التحكم: الكابلات والبكرات والأذرع (draft)
- [ ] سيسنا 172S لا تحمل أنظمة هيدروليكية أو معززات قوة في أدوات التحكم، والتحكم ميكانيكي بالكابلات والقضبان. — *From general knowledge of the IM Section 7 flight-control description; confirm wording against IM Section 7.*
- [ ] تغيّر شد الكابل مع الحرارة بسبب اختلاف تمدد الفولاذ والألومنيوم، ووجود جدول حرارة في دليل الصيانة. — *General principle from AF Chapter 2; the 172 tension chart and values are in the paid maintenance manual and are not given.*
- [ ] أنبوب التواء يربط نصفي دفة الارتفاع في 172. — *Memory of the 172 empennage layout; confirm in the maintenance manual illustrations.*
### E048 — الجنيحات (draft)
- [ ] مسار كابلات الجنيح في 172: خلف اللوحة ثم عبر جانب المقصورة إلى الجناح، وذراع زاوي في كل جناح يحرك قضيباً متصلاً بالجنيح، وكابل موازنة رابط بين الذراعين. — *Memory of the 172 aileron system layout; confirm against the maintenance manual illustrations (paid document).*
- [ ] حلول تقليل الانعراج المعاكس: الجنيحات التفاضلية وجنيح فرايز وربط الجنيحين بالدفة. — *Summarized from memory of PHAK Chapter 6; confirm in FAA-H-8083-25C. Which method the 172 uses is not stated and needs the TCDS or maintenance manual.*
- [ ] مدى حركة الجنيحين صعوداً ونزولاً في 172. — *TCDS 3A12 values are needs_review per the brief; no values are given in the lesson.*
- [ ] قد يحمل الجنيح ثقل موازنة أمام خط المفصلة. — *General design statement; whether and where the 172 aileron carries balance weights is not verified.*
### E049 — دفة الارتفاع ولسان موازنتها (draft)
- [ ] لسان الموازنة على أحد نصفي الدفة (يُذكر عادة الأيمن) ويُحرَّك بكابلات ومشغّل لولبي وقضيب. — *Part elevator_trim_tab is marked verify in appendix C; confirm the side and the actuator type in IM Section 7 and the maintenance manual.*
- [ ] محرك موازنة كهربائي يحرك النظام نفسه في طائرات NXi المزودة بالطيار الآلي، ويُفصل بزر A/P TRIM DISC. — *From the NXi AFCS description; how the trim servo connects to the 172 trim system is not verified.*
- [ ] أطراف دفة الارتفاع قد تحمل أثقال موازنة أمام خط المفصلة. — *Memory of the 172 elevator horns; confirm in the maintenance manual.*
- [ ] نشرة CASA (AWB 53-006، عام 2007) لطرازات 172 حتى 172N ولطراز 188 عن تآكل في محوّل أنبوب الالتواء لدفة الارتفاع، وأوصت بفحصه بضوء ومرآة، وقد يلزم فك الدفة. — *CASA-53 is prior_research; the bulletin file was not opened (casa.gov.au blocked), content is from web search summaries. Applicability to the 172S is unconfirmed. A CASA page titled 'Elevator Torque Tube Corrosion - CANCELLED' suggests it may be cancelled or superseded; check. FAA SAIB CE-17-25 (2017) may be closer to the 172S but is not in sources.json.*
- [ ] نصفا دفة الارتفاع يربطهما عند جذرهما أنبوب الالتواء، وله محوّلات تصله بكل نصف. — *General 172 layout from memory; confirm the torque tube and adapter arrangement for the 172S in the maintenance manual.*
- [ ] مسار كابلات الدفة تحت أرضية المقصورة وفي مخروط الذيل إلى ذراع في الدفة. — *General 172 layout from memory; confirm in the maintenance manual illustrations.*
### E050 — دفة الاتجاه ونابض التوجيه (draft)
- [ ] في الجو تعيد حدبة توسيط داخل الدعامة الأمامية العجلة إلى الوسط حين تمتد الدعامة، فتتحرك الدفة دون أن تدير العجلة. — *General Cessna nose gear design from memory; confirm in IM Section 7 and the maintenance manual.*
- [ ] مسار كابلات الدفة تحت أرضية المقصورة وفي مخروط الذيل إلى قرن أسفل الدفة. — *General 172 layout from memory; confirm in the maintenance manual illustrations.*
- [ ] حدود الانعطاف عند السحب معلّمة على الدعامة الأمامية أو مذكورة في دليل الطائرة، وتجاوزها قد يتلف التوجيه. — *From memory of IM Section 8 ground handling; confirm the exact wording and markings for the 172S.*
- [ ] قفل أدوات التحكم الداخلي لا يقفل دفة الاتجاه، ويُستعمل قفل خارجي في الرياح القوية. — *From memory of IM Section 7; confirm in the IM control lock description.*
### E051 — القلابات الكهربائية أحادية الشق (draft)
- [ ] آلية النظام في 172S: محرك ومشغّل لولبي يحركان ذراعاً زاوياً في أحد الجناحين، وقضبان إلى القلابات، وكابلات بين ذراعي الجناحين، وبكرات في سكك. — *Memory of the 172S flap system; the wing that holds the motor and the exact linkage need confirmation in IM Section 7 and the maintenance manual.*
- [ ] الاختيار المسبق بآلية متابعة ومفاتيح حد توقف المحرك عند الموقع المختار. — *From memory of IM Section 7; confirm the 172S flap control description.*
- [ ] حدود سرعة القلابات وأقصى انحراف كما في دليل المعلومات. — *Speed facts are IM 2004 values for training only; match against the current NXi POH per the brief.*
- [ ] انقطاع رابط بين الجناحين قد يسبب عدم تماثل القلابات. — *General principle; the 172S failure modes and any protection are not verified.*
### E052 — فحص كابلات التحكم ووصلات الشد (draft)
- [ ] طرق الفحص (القماش، والثني، والتآكل الخارجي، والصدأ الداخلي، والنهايات المكبوسة) وأنماط تآكل البكرات كما وردت في الدرس. — *Summarized from memory of AC 43.13-1B Chapter 7 Section 8 and AF Chapter 2; confirm wording, paragraph numbers and figure of pulley wear patterns.*
- [ ] حدود دخول اللولب في وصلة الشد وطرق اللف بسلك الأمان ومشبك القفل. — *From memory of AC 43.13-1B Chapter 7; no thread counts or turns are given; confirm the methods and limits in the AC and the maintenance manual.*
- [ ] AC 43.13-1B بيانات مقبولة تُستعمل حين لا يعطي دليل الصيانة المعتمد تعليمات أخرى. — *General statement of the AC scope; confirm in the AC preface and with Iraqi CAA rules.*
### E053 — ضبط الأسطح وقياس مداها (draft)
- [ ] رقم صحيفة بيانات شهادة النوع لعائلة 172 هو 3A12. — *Fact airframe.tcds is prior_research (from NZ TAR); confirm on FAA DRS.*
- [ ] صحيفة البيانات تذكر مدى حركة الأسطح لكل طراز، ودليل الصيانة يذكر قيم الشد وطريقة الضبط والأدوات. — *TCDS 3A12 control-surface movements are needs_review per the brief; no values are given in the lesson. The maintenance manual is a paid document.*
- [ ] تسلسل الضبط العام وأدوات قياس المدى (المنقلة، والقوالب، وقياس الإزاحة) كما وردت. — *Summarized from memory of AF Chapter 2; confirm in FAA-H-8083-31B. The 172 procedure and tools come from the maintenance manual.*
- [ ] يُضبط النظام بحيث يلمس السطح مصدّاته قبل مصدّات أداة التحكم في القمرة. — *General rigging principle from memory; confirm in AF Chapter 2 and the 172 maintenance manual.*
- [ ] الفحص المستقل بعد العمل على أدوات التحكم حيث يطلبه الدليل أو نظام المشغّل. — *Requirement depends on the operator's program and the local authority (Iraqi CAA); not verified for Part 91 operations.*
### E054 — عمود التحكم وقفل التحكم (draft)
- [ ] نشرة أسترالية (AWB 27-4) توصي بفحص نير التحكم بحثاً عن تآكل داخلي من رطوبة محبوسة، في طائرات سيسنا 172 و180 و185 المذكورة أرقامها في نشرة الصانع. — *CASA-YOKE من بحث سابق؛ المحتوى من ملخصات بحث (casa.gov.au محجوب)، وانطباقها على 172S غير مؤكد (قيل إن تصميم النير تغيّر في الإنتاج). batch-06.*
- [ ] آلية تحويل دوران العجلة إلى حركة كابلات الجنيحين في 172 تعتمد سلاسل وتروساً مسننة، والدفع والسحب يحرك ذراعاً أو أنبوب التواء متصلاً بكابلات دفة الارتفاع. — *From memory of the 172 control column layout; confirm in the maintenance manual for the model.*
- [ ] وصف القفل: قضيب فولاذي مشكّل بعلم أحمر يدخل في ثقب أنبوب عجلة الطيار وثقب الإطار على اللوحة، ويقفل الجنيحين ودفة الارتفاع، والعلم يلفت النظر عند مفتاح الإشعال. — *Paraphrased from memory of IM Section 7; confirm the description, the locked positions and the flag placement in the IM.*
- [ ] حوادث محاولة الإقلاع مع قفل التحكم مركّباً. — *General safety knowledge; no specific accident report is cited.*
### E055 — العجلات الرئيسية ذات النابض الفولاذي (draft)
- [ ] الدعامات الرئيسية في 172S أنبوبية من فولاذ نابضي، والطرازات الأقدم استعملت دعامات مسطحة. — *Catalog names the part tubular spring-steel; the change between flat and tubular legs by model year is from memory (all older-model data is needs_review).*
- [ ] محاذاة العجلات تُضبط برقائق بين المحور والدعامة وبحمل محدد في الدليل. — *General Cessna spring-gear practice from memory; confirm in the maintenance manual.*
- [ ] نشرة أسترالية (AWB 51-006) عن تآكل وتشقق مجموعات التقوية في جهاز الهبوط الرئيسي لطائرات سيسنا ذات الدعامات الفولاذية المسطحة القديمة، لا الدعامات الأنبوبية في 172S. — *CASA-51 من بحث سابق؛ الانطباق والمحتوى من ملخص بحث، والملف لم يُفتح (casa.gov.au محجوب). batch-06.*
- [ ] وصف كتاب هيكل الطائرة الفصل 13 لجهاز الهبوط النابضي: البساطة، وإعادة الطاقة، وقلة التبديد. — *Summarized from memory of AF Chapter 13; confirm in FAA-H-8083-31B.*
- [ ] إفراغ الإطار قبل فك نصفي العجلة. — *General safety practice from AF Chapter 13; confirm wording.*
### E056 — خدمة دعامة العجلة الأمامية هواء/زيت (draft)
- [ ] خطوات الخدمة العامة: رفع الوزن عن العجلة، وتفريغ الهواء، والتعبئة بالسائل والدعامة مضغوطة، وإخراج الهواء المحبوس، والنفخ والدعامة ممتدة. — *Generic sequence summarized from memory of AF Chapter 13; the 172S procedure, fluid level and permitted gas (air or nitrogen) are in the maintenance manual and are not verified.*
- [ ] حدبة توسيط داخل الدعامة الأمامية، وذراع منع الدوران، وربط مخمد الاهتزاز ونابض التوجيه بالدعامة. — *General Cessna nose gear layout from memory; confirm in the maintenance manual.*
- [ ] الضغط الزائد في الدعامة قد يجعل التوجيه على الأرض صعباً بسبب حدبة التوسيط. — *Common shop knowledge, not from a project source; confirm with the maintenance manual.*
- [ ] السائل نفسه يُستعمل في المكابح، ولا يُخلط بسوائل من نوع آخر. — *Fact fluid.hydraulic covers brakes and nose strut; the compatibility statement is general practice and should be checked against the maintenance manual.*
### E057 — توجيه العجلة الأمامية ومخمد الاهتزاز (draft)
- [ ] الدواسات ترتبط بذراع التوجيه في الدعامة الأمامية عبر نابض التوجيه. — *General Cessna nose gear layout from memory; confirm the linkage and the steering arm location in the maintenance manual and IPC.*
- [ ] حدبة توسيط تعيد العجلة الأمامية إلى الوسط حين تمتد الدعامة في الجو، فتتحرر الدواسات والدفة. — *From memory of the Cessna nose gear design; confirm in IM Section 7 and the maintenance manual.*
- [ ] أسباب اهتزاز العجلة الأمامية: خلوص ذراع منع الدوران ووصلات التوجيه، ومخمد فارغ أو مرتخٍ، وعدم اتزان العجلة، وضغط الإطار، ومحمل مرتخٍ، وامتداد الدعامة. — *Summarized from memory of FAA-H-8083-31B Chapter 13 and shop practice; check the chapter text and the maintenance manual troubleshooting.*
- [ ] تزويد 172S بمخمد اهتزاز هيدروليكي بمكبس وفتحة، يُثبت طرفه على جزء ثابت والآخر على الجزء الدائر، ووجود مخمدات بلا سائل تُركّب بديلاً معتمداً على بعض الطائرات الخفيفة. — *Part shimmy_damper is marked verify in appendix C; the damper type, attachment points and approved alternatives for the 172S must be confirmed in the maintenance manual and IPC.*
- [ ] المخمد الهيدروليكي في طائرات سيسنا يُملأ بالسائل نفسه المستعمل في المكابح والدعامة الأمامية. — *Fact fluid.hydraulic covers the brakes and nose strut only (IM Section 8); the damper fluid is from memory.*
- [ ] حد انعطاف العجلة الأمامية عند السحب بمركبة كما في الحقيقة tow.nose_turn_limit. — *Fact tow.nose_turn_limit is needs_review (from memory of IM Section 8, Ground Handling).*
### E058 — العجلات والمحامل (draft)
- [ ] عجلات 172S منقسمة إلى نصفين من سبيكة خفيفة يجمعهما براغي ربط، وقرص المكبح مثبت بالعجلة الرئيسية ويدور معها. — *General light-aircraft wheel design from memory and AF Chapter 13; confirm the installed wheel and brake type in the 172S maintenance manual and IPC.*
- [ ] في كل عجلة محملان من نوع البكرات المخروطية، الحلقة الخارجية مكبوسة في نصف العجلة والمخروط يُخرج باليد. — *General description from memory; confirm in the maintenance manual.*
- [ ] عيوب المحامل (الانطباع، وتقشّر السطح، وتغيّر اللون من الحرارة، والتآكل) كما يتناولها كتاب هيكل الطائرة الفصل 13. — *Defect list summarized from memory; check FAA-H-8083-31B Chapter 13 wording.*
- [ ] الممارسة الشائعة استبدال المخروط والحلقة الخارجية معاً. — *Common shop and bearing-maker practice from memory; confirm in the maintenance manual.*
- [ ] مبدأ ضبط صامولة المحور: الشد مع تدوير العجلة ثم الإرخاء ثم الضبط النهائي والتأمين بمسمار فاصل جديد. — *Generic principle from AF Chapter 13 as remembered; the 172S procedure and values are in the paid maintenance manual and are deliberately not given.*
- [ ] الفقرة (e) من الملحق D في Part 43 تطلب فحص العجلات بحثاً عن الشقوق والعيوب وحالة المحامل. — *تحقق في eCFR: صياغة 14 CFR Part 43 Appendix D (e) مكيّفة من الذاكرة.*
### E059 — الإطارات (draft)
- [ ] في تسمية مقاس الإطار يعطي الرقم الأول عرض المقطع والأخير قطر حافة العجلة، وكلاهما بالإنش. — *From memory of the low-pressure (Type III) tire designation in AF Chapter 13; confirm the chapter text.*
- [ ] تصنيف الطبقات مؤشر على القدرة على تحمل الحمل والضغط وليس بالضرورة عدد الطبقات الفعلي. — *General tire knowledge from memory; confirm in AF Chapter 13.*
- [ ] إطارات 172 غالباً من النوع ذي الأنبوب الداخلي. — *From memory; confirm the installed tire and tube type in the 172S IPC and maintenance manual.*
- [ ] ربط أنماط الاهتراء بأسبابها (الكتفان للضغط الناقص، والوسط للزائد، والحافة للمحاذاة، والبقعة المسطحة للانزلاق مفرملاً). — *Common practice summarized from memory of AF Chapter 13; confirm wording.*
- [ ] تمدد الإطار الجديد بعد تركيبه وإعادة فحص ضغطه، وعلامة الجهة الأخف وموضعها بالنسبة لصمام الأنبوب. — *Tire manufacturer practice from memory; follow the tire maker's current care and service manual.*
- [ ] تخزين الإطارات في مكان بارد جاف مظلم بعيداً عن الوقود والزيوت والمحركات الكهربائية المولدة للأوزون. — *From memory of AF Chapter 13 tire storage guidance; confirm.*
- [ ] الفقرة (e) من الملحق D تطلب فحص الإطارات بحثاً عن الاهتراء والقطوع. — *تحقق في eCFR: صياغة 14 CFR Part 43 Appendix D (e) مكيّفة من الذاكرة.*
### E060 — المكابح القرصية والأسطوانات الرئيسية (draft)
- [ ] في 172S مكبح قرصي واحد على كل عجلة رئيسية، موصول بأسطوانة رئيسية مثبتة على دواسة الطيار في جهته، ودواسات المساعد مترابطة معها. — *Paraphrased from memory of IM Section 7 (Brake System); confirm the current IM text.*
- [ ] نوع المكبح في 172S: قرص ثابت بالعجلة وكالبر عائم ينزلق على مسامير تثبيت في صفيحة مربوطة بالمحور، وبطانتان على صفيحة ضغط وصفيحة خلفية. — *From memory of AF Chapter 13 (single-disc, fixed-disc brakes) and common light-aircraft practice; confirm the installed brake in the 172S maintenance manual and IPC.*
- [ ] للأسطوانة الرئيسية خزان صغير، وفتحة تعويض تصلها بالخزان والدواسة حرة. — *General master cylinder design from AF Chapter 13 as remembered; confirm the 172S master cylinder design and the fluid level check in the maintenance manual.*
- [ ] علامات تسبق تعطل المكابح: ضعف تدريجي، وضجيج أو جرّ، ودواسة لينة أو إسفنجية، ومشوار زائد مع فرملة ضعيفة. — *Facts from IM Section 7 rewritten in our words from memory; confirm against the IM.*
- [ ] طريقتا تنفيس الهواء: بالضغط من الكالبر صعوداً، أو بالجاذبية من الأعلى، والاختيار حسب الدليل. — *From memory of AF Chapter 13; the 172S bleeding procedure is in the maintenance manual.*
- [ ] البطانات الجديدة تحتاج إجراء تهيئة يحدده صانعها قبل الطيران. — *Brake lining maker practice from memory; confirm with the lining manufacturer's instructions.*
- [ ] السائل المعتمد أساسه بترولي وقابل للاشتعال، ولا يُخلط بأنواع أخرى لأن موانع التسرب مصممة لنوع واحد. — *General hydraulic fluid knowledge (AF Chapter 12/13) from memory; the fluid specification itself is the verified fact fluid.hydraulic.*
### E061 — مكبح الإيقاف (draft)
- [ ] مقبض فرامل الوقوف تحت الجهة اليسرى من اللوحة؛ تُضبط بالضغط على أعلى الدواستين ثم سحب المقبض وإدارته إلى الأسفل، وتُحرر بإدارته ودفعه. — *Paraphrased from memory of IM Section 7 (Brake System); confirm the wording and the release steps in the current IM/POH.*
- [ ] تصميم فرامل الوقوف المركّب في 172S (صمام يحبس الضغط أو قفل ميكانيكي للأسطوانات الرئيسية)، واستنتاج أن ترتيب الخطوات ينسجم مع تصميم يحبس الضغط. — *Not in project sources; the inference is ours. Confirm the 172S parking brake design and location in the maintenance manual and IPC.*
- [ ] دليل المعلومات ينبّه إلى عدم ضبط فرامل الوقوف حين تكون المكابح ساخنة جداً أو في البرد حين قد تتجمد الرطوبة فيها. — *Paraphrased from memory of IM Section 8 (Parking); confirm the wording.*
- [ ] أثر الحرارة على الضغط المحبوس: الانكماش عند التبريد يضعف الإمساك، والتسخين يرفع الضغط. — *General physics reasoning, not from a project source; confirm with AF Chapter 13 or the maintenance manual.*
- [ ] خطوات فحص فرامل الوقوف في الصيانة (الإمساك بعد مدة، والتحرير الكامل، والوصلات، والتسرب) وأسباب الأعطال. — *Generic shop practice from memory; the 172S test method and adjustments are in the maintenance manual.*
### E062 — تنبيهات شوكة العجلة الأمامية وأنبوب التوجيه (draft)
- [ ] نشرة صلاحية أسترالية عن شوكات العجلة الأمامية في طائرات سيسنا ذات المحرك الواحد. — *Source CASA-NLG is prior_research: the link, text, applicability and recommended inspection are not verified. No details are given in the lesson.*
- [ ] تنبيه صعوبات خدمة كندي عن أنبوب التوجيه في طرازات سيسنا 150 و172 و175. — *Source TC-STEER is prior_research: the advisory text, the affected part, the defect and the applicability to the 172S are not verified. The part number in the source URL is deliberately not quoted.*
- [ ] الشوكة في أسفل الجزء المنزلق من الدعامة، وذراع منع الدوران يصلها بالجزء العلوي وينقل إليها التوجيه. — *General Cessna nose gear layout from memory; confirm in the maintenance manual and IPC.*
- [ ] في نموذج FAA: توجيه الصلاحية ملزم، ونشرة الخدمة توصية للتشغيل الخاص ما لم تُفرض، ونشرة SAIB إرشادية، والنشرات الأجنبية غير ملزمة لطائرة مسجلة في دولة أخرى. — *General regulatory summary from memory (GEN Chapter 2, 14 CFR Part 39); verify, and check the Iraqi CAA position on foreign bulletins.*
- [ ] الإبلاغ عن العيوب بتقرير صعوبات الخدمة إلى السلطة والمصنّع. — *Reporting route and form differ by authority (FAA uses a malfunction or defect report); confirm the current FAA and Iraqi CAA reporting method.*
- [ ] الشوكة المتشققة تُستبدل عادة، ولا يُجلخ الشق ولا يُلحم ولا يُثقب لإيقافه إلا بإجراء معتمد. — *General practice for primary landing gear parts; confirm in the maintenance manual.*
### E063 — نظرة عامة على محرك IO-360-L2A (draft)
- [ ] صحيفة بيانات شهادة نوع المحرك 1E10. — *Fact engine.tcds is prior_research (from NZ TAR); confirm on FAA DRS.*
- [ ] المدة الموصى بها بين العَمرات للمحرك الجديد أو المعاد بناؤه في المصنع كما في الحقيقة engine.tbo. — *Fact engine.tbo is needs_review (prior research from SI 1009); check the current revision of SI 1009 and its conditions.*
- [ ] الإشعال الإلكتروني المزدوج قياسي في طائرات Skyhawk الجديدة منذ 2025. — *اقترح تقرير التدقيق parts-05 (بالبحث) أن إعلان الصانع TXTEIS في 2025 جعل الإشعال الإلكتروني المزدوج قياسياً في Skyhawk، وأن خبر AVWEB-EIS في 2026 وسّعه لبقية الطائرات المكبسية؛ الحقيقتان needs_review/prior_research حتى يُفتح الإعلانان وPOH طائرة مسلَّمة.*
- [ ] في تسمية لايكومنغ يدل I على حقن الوقود وO على الأسطوانات المتقابلة، والرقم يقارب السعة، واللاحقة تميّز التشكيل. — *General Lycoming designation convention from memory (PP Chapter 1 describes engine designations generally); confirm in Lycoming documents.*
- [ ] ترقيم لايكومنغ للأسطوانات يبدأ من الأمامية اليمنى نظراً من مقعد الطيار، والأرقام الفردية على اليمين والزوجية على اليسار. — *From memory; confirm in the Lycoming operator's or overhaul manual for the IO-360-L2A before using it in the shop.*
- [ ] المحرك مباشر الإدارة بلا علبة تخفيض، ومبرّد بالهواء بزعانف وحواجز. — *General knowledge of the IO-360 family; confirm in the Lycoming operator's manual and IM Section 7.*
### E064 — استخدام كتالوج قطع Lycoming (draft)
- [ ] بناء الكتالوج: أشكال لكل تجميع بمنظر مفكك وأرقام فهرس، وقائمة فيها رقم القطعة والوصف بإزاحة والكمية وملاحظات الانطباق والإحلال. — *General IPC conventions from memory; confirm against the introduction and layout of the current Lycoming IO-360-L2A parts catalog (facts only, no copied tables).*
- [ ] الكتالوج لا يعطي إجراءات ولا عزوماً ولا حدوداً، ولا يجيز إصلاحاً أو تعديلاً. — *General FAA document hierarchy (GEN Chapter 2) as remembered; confirm the wording in GEN and in the catalog introduction.*
- [ ] القطع الجديدة من الصانع أو من منتِج بموافقة PMA، والمجددة أو المستعملة مع وثيقة إفراج مثل FAA Form 8130-3. — *General FAA parts-eligibility practice from memory (AC 20-62E covers eligibility); verify, and check the Iraqi CAA requirements for release documents.*
- [ ] الصانع ينشر مراجعات الكتالوج، والمراجعة الحالية هي المرجع. — *Based on the source URL in sources.json (IPC, 2025 revision); confirm the revision control statement in the catalog.*
### E065 — علبة المرفق وعمود المرفق وعمود الكامات (draft)
- [ ] علبة المرفق في IO-360-L2A نصفان من سبيكة ألمنيوم مصبوبة يلتقيان على خط عمودي ويُشدان بمسامير ملولبة وبراغي عابرة، وخلفها علبة الملحقات وفي أسفلها حوض الزيت. — *Lycoming engine facts from memory; confirm in the Lycoming operator's manual and parts catalog (facts only, our words).*
- [ ] عمود المرفق قطعة واحدة من فولاذ سبائكي مطروق، والمحامل الرئيسية انزلاقية بصدفة فولاذية مبطنة. — *General description from PP Chapter 1 as remembered; confirm for the IO-360-L2A.*
- [ ] نوع الأثقال الموازنة (ثابتة أو ديناميكية) في IO-360-L2A. — *Not stated in the lesson on purpose; check the parts catalog crankshaft figure.*
- [ ] عمود الكامات فوق عمود المرفق في محركات لايكومنغ المتقابلة، مع رافعات هيدروليكية. — *From memory of Lycoming design; confirm in the Lycoming operator's manual for this model.*
- [ ] الوقوف الطويل يسبب صدأ الكامات والرافعات ثم تقشر السطح والبرادة في المرشح. — *General Lycoming service guidance from memory (inactivity and corrosion); cite the specific Lycoming service letter or instruction after checking.*
- [ ] لصانع المحرك تعليمات لفحص المحرك بعد ارتطام المروحة، وقد تتطلب فكه. — *From memory of a Lycoming service bulletin on propeller strikes; confirm the current bulletin number, scope and applicability before citing.*
- [ ] تقييم البرادة في المرشح حسب تعليمات الصانع، وقياس حركة عمود المرفق وانحراف الشفة بحدود الصانع. — *General practice; the procedures and limits are in paid Lycoming manuals and are deliberately not given.*
### E066 — الأسطوانات والمكابس والحلقات والصمامات (draft)
- [ ] الأسطوانة برميل فولاذي بزعانف ورأس من سبيكة ألمنيوم فيه مقاعد وأدلة الصمامات وجلبتا الشمعتين، وتُثبت بمسامير ملولبة وصواميل. — *General construction from PP Chapter 1 as remembered; confirm for the IO-360-L2A in Lycoming documents (facts only).*
- [ ] بعض البراميل أضيق قرب الرأس لتستقيم عند الحرارة، وقد يُقسّى السطح أو يُطلى، ونوعه يحدد الحلقات المسموحة. — *Choke-bore and barrel surface concepts from memory of PP Chapter 1; the barrel type on a given cylinder comes from its markings and the manufacturer.*
- [ ] آلية الصمامات: رافعة هيدروليكية، وقضيب دفع في أنبوب واقٍ، وذراع متأرجحة، ونابضان لكل صمام. — *Lycoming valve train design from memory; confirm in the Lycoming operator's manual and parts catalog.*
- [ ] لصانع المحرك تعليمات لفحص الصمام العالق في دليله. — *From memory of a Lycoming service bulletin on exhaust valve sticking; confirm the current document before citing it.*
- [ ] علامات الأعطال: مواضع سماع التسرب في الاختبار، ومظهر الصمام المحترق، وضرر الاحتراق الانفجاري، ومواضع شقوق الرأس. — *General PP Chapter 1 and Chapter 10 knowledge as remembered; confirm, and use the manufacturer's acceptance criteria.*
- [ ] إجراء التشغيل الأولي بعد تركيب أسطوانة أو حلقات جديدة يحدده الصانع. — *From memory of Lycoming break-in guidance; cite the current Lycoming instruction after checking.*
### E067 — اختبار الانضغاط التفاضلي (draft)
- [ ] الضغط المنظَّم المعتاد في اختبار الانضغاط التفاضلي {{fact:compression.test_pressure}}. — *Proposed fact compression.test_pressure (facts.d/E067.json) is needs_review: written from memory of PP Chapter 10 and AC 43.13-1B Chapter 8; confirm the value and that the engine manufacturer's current instruction uses it.*
- [ ] بناء الجهاز: منظّم ومقياسان بينهما فتحة محددة القطر، والفرق بين المقياسين مقياس للتسرب. — *General description from memory of PP Chapter 10 and AC 43.13-1B Chapter 8; confirm wording and the paragraph in AC 43.13-1B.*
- [ ] طرق القبول تختلف بين صانعي المحركات: الفتحة المعيارية طريقة صانع محركات آخر، وصانع محرك {{fact:engine.model}} ينشر تعليمات خاصة (SI 1191A) تحدد الجهاز ومعايير القبول وتقوم على مقارنة الأسطوانات ببعضها وبالاختبارات السابقة. — *Attribution not verified: the master (calibrated) orifice method is associated with the other major piston-engine maker's guidance (Continental SB03-3); search-result summaries say Lycoming SI 1191A specifies a tester with a fixed orifice and its own acceptance criteria and does not use master-orifice calibration. SI 1191A was not opened here (lycoming.com blocked) and is not yet in sources.json: open the current SI, confirm the method and criteria for IO-360-L2A, and add it to sources.json. No limit is given in the lesson.*
- [ ] يفضّل الاختبار والمحرك دافئ، والمكبس عند النقطة الميتة العليا في شوط الانضغاط، وتُعاد الشمعات بحلقات جديدة وبعزم الصانع. — *Standard practice from memory of PP Chapter 10; confirm the exact sequence in the manufacturer's instruction.*
- [ ] مكان سماع التسرب: العادم لصمام العادم، ومدخل الهواء لصمام السحب، وتهوية علبة المرفق أو فتحة الزيت للحلقات، وفقاعات عند التقاء الرأس بالبرميل لتسرب الوصلة أو شق، وهواء من فتحة شمعة أسطوانة أخرى لصمام سحب أو عادم متسرب في الأسطوانة المختبرة لا لشق، لأن الأسطوانات منفصلة. — *General troubleshooting knowledge (PP Chapter 10) as remembered; the other-cylinder plug-hole path was corrected after fact-check batch-07 (separate cylinders, air reaches another cylinder only through shared induction or exhaust and an open valve there); confirm.*
- [ ] قد تتحسن القراءة المنخفضة بعد إدارة المحرك أو تشغيله، كأن تكون قشرة كربون علقت تحت صمام. — *From memory of engine-manufacturer compression-test guidance; confirm the retest steps in the current Lycoming instruction.*
- [ ] الفقرة (d) من الملحق D في Part 43 تطلب فحص انضغاط الأسطوانات دون أن تحدد طريقة الفحص، وإن ضعف الانضغاط فالحالة الداخلية والتفاوتات؛ والاختبار التفاضلي هو الطريقة الشائعة. — *Paraphrase of 14 CFR Part 43 Appendix D (d)(3) from memory and from lesson E013; it requires checking cylinder compression and names no method. Verify the current text in eCFR. Iraqi CAA requirements may differ.*
### E068 — الفحص بالمنظار الداخلي (draft)
- [ ] تذكر AC 43.13-1B المنظار بين أدوات الفحص البصري، ومنه الصلب والمرن والمرئي ذو الطرف المفصلي. — *From memory of AC 43.13-1B Chapter 5 and PP Chapter 10; confirm chapter and wording.*
- [ ] طريقة الفحص: من فتحة الشمعة، مع ضبط موضع المكبس قرب أسفل المشوار لرؤية الجدار وفي موضع إغلاق الصمامين لرؤية مقعديهما. — *General practice from memory; confirm with the engine manufacturer's borescope guidance for IO-360-L2A.*
- [ ] علامات الصورة: منطقة هلالية مختلفة اللون على وجه صمام العادم تدل على تسرب، ونمط التخشين المتقاطع في الجدار السليم، والخدوش الطولية، والنقر الحمراء للتآكل، والترسبات الزيتية لاحتراق الزيت، وكسر حافة المكبس للاحتراق الانفجاري. — *General borescope interpretation from memory of FAA and engine-manufacturer guidance; acceptance criteria and reference images come from the manufacturer, not from this lesson.*
- [ ] صانع المحرك ينشر صوراً وإرشادات لقراءة ما يظهر في المنظار. — *From memory of Lycoming and Continental publications on borescope inspection; identify the current Lycoming document (e.g. via SL114 list) before citing.*
- [ ] يُستعمل المنظار أيضاً داخل كاتم الصوت وأنابيب السحب والجناح وذيل الجسم. — *General maintenance practice; access to these areas on the 172S depends on the maintenance manual.*
### E069 — قاعدة المحرك ومخمدات الاهتزاز (draft)
- [ ] قاعدة محرك 172S أنابيب فولاذية سبائكية ملحومة تُثبت على الجدار الناري، والمحرك مربوط بها عبر عوازل مطاطية مربوطة بأجزاء معدنية. — *From PP Chapter 8 (general), lesson E013 and part card engine_mount; confirm the 172S mount construction in the maintenance manual and parts catalog.*
- [ ] محرك 172S مركّب على قاعدة ديناميكية البؤرة بعوازل مائلة تلتقي محاورها تقريباً عند مركز ثقل المحرك. — *Dynafocal mounting is common on Lycoming opposed engines; the mount type on the IO-360-L2A installation in the 172S is from memory and must be confirmed in the IPC and the maintenance manual.*
- [ ] شريط التأريض ضروري لأن العوازل المطاطية تعزل المحرك كهربائياً، وانقطاعه يرسل التيار عبر كابلات أو خطوط. — *General bonding knowledge (PP / AC 43.13-1B Chapter 11) as remembered; confirm the 172S ground-strap location and number in the maintenance manual.*
- [ ] تُستبدل العوازل غالباً مجموعة كاملة، مع إسناد وزن المحرك برافعة وتركيب كل جزء في اتجاهه. — *General practice from memory; the replacement procedure and criteria come from the airframe maintenance manual and the engine manufacturer.*
- [ ] إصلاح قاعدة المحرك باللحام قد يُعد إصلاحاً كبيراً يحتاج بيانات معتمدة. — *Verify the classification in 14 CFR Part 43 Appendix A in eCFR and the manufacturer's repair policy; Iraqi CAA rules may differ.*
- [ ] بنود فحص القاعدة والعوازل: الشقوق، وارتخاء القاعدة والمحرك عليها، وسوء حالة العوازل المرنة وتلفها. — *Paraphrase of 14 CFR Part 43 Appendix D (d)(4) and (d)(5) from memory; verify in eCFR.*
- [ ] الفراغ غير المتساوي بين مخروط المروحة والغطاء قد يدل على عوازل هابطة أو قاعدة منحنية. — *General workshop observation (also in part card engine_mount), not tied to a published source.*
### E070 — التبريد: الحواجز والغطاء (draft)
- [ ] في 172S يدخل هواء التبريد من فتحتين في مقدمة الغطاء، وتوجهه الحواجز حول الأسطوانات، ويخرج من فتحة في أسفل مؤخرة الغطاء، ولا توجد بوابات غطاء. — *From memory of IM Section 7 (engine cooling); confirm the wording and that no cowl flaps are fitted on all 172S serials.*
- [ ] يجب أن تنثني موانع تسرب الحواجز نحو جهة الضغط العالي فوق الأسطوانات. — *General pressure-cooling practice (PP Chapter 6) as remembered; confirm the seal orientation and material in the 172S maintenance manual and engine IPC.*
- [ ] حواجز صغيرة بين الأسطوانات وتحتها تجبر الهواء على الالتفاف حول البرميل والرأس، وفقدان أحدها يرفع حرارة أسطوانة بعينها. — *General Lycoming installation knowledge; confirm the intercylinder baffle arrangement for IO-360-L2A in the IPC.*
- [ ] حرارة الزيت ترتفع إن قل الهواء الذي يصل إلى مبرد الزيت. — *General principle; the oil cooler location and its air supply on the 172S are not described in the project sources.*
- [ ] التأكد من اتجاه الموانع بضوء من الفتحتين الأماميتين بعد إعادة الغطاء العلوي. — *Common workshop practice, not from a published source; the maintenance manual cowling installation steps govern.*
### E071 — تشغيل المحرك وتشخيص الأعطال (draft)
- [ ] فحص المغناطيسين عند {{fact:runup.rpm}}، بهبوط لا يزيد عن {{fact:runup.mag_drop_max}} وفرق لا يزيد عن {{fact:runup.mag_diff_max}}. — *Proposed facts runup.rpm, runup.mag_drop_max and runup.mag_diff_max (facts.d/E071.json) are needs_review: from memory of IM Section 4 (pilot before-takeoff check); confirm in the IM/POH, and use the maintenance manual or engine manufacturer values for maintenance run-ups.*
- [ ] في نموذج FAA يُطلب تشغيل المحرك قبل الإعادة للخدمة بعد الفحص السنوي أو فحص 100 ساعة، لفحص القدرة (الدورات الثابتة والخمول) والمغناطيسين وضغط الوقود والزيت وحرارة الأسطوانات والزيت. — *From memory of 14 CFR 43.15(c)(2); no Part 43 main-text source in sources.json. Verify in eCFR. Iraqi CAA rules may differ.*
- [ ] فحص خليط الخمول بسحب الخليط ببطء نحو القطع ومقارنة تغير الدورات بما يحدده الصانع. — *General PP Chapter 10 practice as remembered; the expected change and method come from the engine/fuel-injection manufacturer.*
- [ ] تفسير الأعطال: خشونة مغناطيس واحد للشمعة أو السلك، وغياب الهبوط لسلك أرضي مقطوع، والخمول الخشن لتسرب السحب أو فوهة مسدودة، والدورات الثابتة المنخفضة لمرشح أو باب هواء بديل أو مغناطيس أو انضغاط. — *General troubleshooting knowledge (PP Chapter 10 troubleshooting tables) as remembered; confirm, and use the manufacturer's troubleshooting charts.*
- [ ] إجراء الإفقار في دليل الطائرة قد يزيل ترسبات الرصاص عن الشمعات. — *From memory of POH/IM guidance on spark plug fouling; confirm in IM Section 4 or the current POH.*
- [ ] AC 20-105 تتناول الوقاية من فقد قدرة المحركات المكبسية ومراقبة الاتجاه، وتذكر أخطاء الصيانة من أسباب فقد القدرة. — *Content of AC 20-105 described from memory; the source AC20-105C is prior_research (verify the link and revision letter) and confirm the content.*
- [ ] يعرض شريط مؤشرات المحرك في 172S تدفق الوقود بدل ضغط الوقود. — *From the cockpit appendix (EIS strip lists FFLOW GPH, no fuel pressure); confirm in the CRG/NXi Pilot's Guide.*
### E072 — فك وتركيب المحرك (draft)
- [ ] أسباب فك المحرك: بلوغ مدة العمرة، واصطدام المروحة أو التوقف المفاجئ، والبرادة في المرشح، والانضغاط الضعيف، واستهلاك الزيت، وتحليل الزيت، والتآكل بعد الوقوف. — *General list from memory of PP Chapter 8; the engine manufacturer's instructions (e.g. on prop strike and sudden stoppage) decide when removal is required. TBO value is not given (fact engine.tbo is needs_review).*
- [ ] ترتيب الفك: البطارية، الإشعال، تأريض المغناطيسين، قطع الوقود، الغطاء، المروحة، الزيت، ثم فصل الأنظمة ثم الرفع من نقطة الصانع. — *General sequence from memory of PP Chapter 8; the 172S maintenance manual procedure governs.*
- [ ] رفع المحرك ينقل مركز الثقل إلى الخلف وقد تجلس الطائرة على ذيلها، فيُركَّب حامل ذيل أو ثقل حسب الدليل. — *General principle (also lesson E021); the 172S maintenance manual method for tail support must be checked.*
- [ ] يجب أن يصل ذراع وحدة التحكم بالوقود والهواء إلى نهايتي مداه قبل المقبض، مع هامش عند المقبض. — *General engine-control rigging practice (PP Chapter 8) as remembered; the 172S rigging procedure and cushion value are in the maintenance manual and are not given here.*
- [ ] يحدد الصانع نوع الزيت لفترة التشغيل الأولي، وقد يطلب تزييتاً مسبقاً وإجراء تشغيل أولي في الطيران الأول. — *From memory of Lycoming break-in and installation guidance; identify the current Lycoming document before citing.*
- [ ] محتوى قيد سجل الصيانة حسب 14 CFR 43.9: وصف العمل، وتاريخ إنجازه، واسم من أداه إن لم يكن هو من يوافق على الإعادة إلى الخدمة، وتوقيع الموافق ورقم شهادته ونوعها. — *14 CFR 43.9 paragraph from memory and AC 43-9D; verify in eCFR, and follow Iraqi CAA record rules (batch-08).*
- [ ] تركيب محرك من طراز مختلف عن صحيفة بيانات الطائرة تعديل يحتاج موافقة معتمدة. — *General Part 21/43 principle (lesson E001/E007); the exact approval path depends on the case and on the authority.*
### E073 — محركات O-320 في 172N/P (draft)
- [ ] 172N تحمل O-320-H2AD و172P تحمل O-320-D2J، وقدرتهما المقننة {{fact:o320.power}}. — *Proposed fact o320.power (facts.d/E073.json) and engine models come from prior research (Wikipedia W172), not a primary source. Verify in TCDS 3A12 model sections and the 172N/172P POH; model-year changes within each model are possible.*
- [ ] محرك O-320-H2AD اشتهر بمشكلات في الرافعات وعمود الكامات صدرت بشأنها توجيهات صلاحية. — *From memory; identify the applicable ADs and Lycoming service documents for O-320-H2AD before publishing.*
- [ ] نظام الوقود في 172N/P يعمل بالجاذبية إلى المكربن، بلا مضخة يديرها المحرك ولا مضخة كهربائية إضافية. — *All 172N/P claims are needs_review per the brief; confirm in the 172N/172P POH Section 7.*
- [ ] كان منتقي الوقود في بعض الطرازات القديمة يضم موقع OFF بدل صمام قطع منفصل. — *Same note as the fuel_selector cockpit hotspot; which 172N/P years have an OFF position must be checked in each POH.*
- [ ] توجد في 172N/P مضخة تحضير يدوية في القمرة يجب قفلها بعد الاستعمال، ومقبض تسخين المكربن قرب الخانق. — *172N/P cockpit details are needs_review per the brief; confirm in the POH.*
- [ ] مكونات المكربن ذي العوامة وآلية جليد المكربن وتسخينه، والهواء المسخّن لا يمر عادة بالمرشح. — *General description from memory of PP Chapter 2 and PHAK Chapter 7; confirm the 172N/P carburetor heat system layout in the maintenance manual.*
- [ ] في تسمية لايكومنغ يدل I على حقن الوقود، والرقم يقارب السعة بالبوصات المكعبة. — *Same claim as lesson E063 (needs_review there); confirm with Lycoming model designation documents.*
- [ ] كثير من طائرات 172N/P عُدّلت بشهادات نوع إضافية لمحرك أقوى أو لوقود آخر، وسعات الخزانات تختلف بين السنوات والخيارات. — *General knowledge; check the aircraft records and POH of the specific aircraft.*
### E074 — مخطط نظام الوقود في 172S (draft)
- [ ] ترتيب المسار: المنتقي، فالخزان الاحتياطي، فالمضخة الإضافية، فصمام القطع، فالمصفاة، فمضخة المحرك، فوحدة التحكم، فصمام التوزيع، فالفوهات. — *Same sequence as lesson P020 (needs_review there); confirm against IM Section 7 fuel schematic.*
- [ ] خط التهوية يبرز تحت الجناح الأيسر وفيه صمام عدم رجوع، والأغطية مهوّاة. — *From lesson P020 and the part fuel_vent_line; confirm vent arrangement (including any interconnect between tanks) in IM Section 7.*
- [ ] الخزان الاحتياطي تحت الأرضية ويبقي المضخات مغمورة، والمصفاة على الجدار الناري وفيها شبكة وحوض وصمام تصريف. — *Locations and functions from memory; confirm in IM Section 7 and the maintenance manual.*
- [ ] في كل خزان مرسل كمية يرسل إشارته إلى شريط مؤشرات المحرك، ومجس تدفق في خط الوقود. — *Transmitter type and flow transducer location are not in the project sources; confirm in the maintenance manual and the CRG.*
- [ ] البقع الزرقاء الجافة عند الوصلات تدل على تسرب من الخزان المدمج. — *General workshop knowledge (100LL is dyed blue); the evaluation of tank seepage and repair method come from the maintenance manual.*
- [ ] العمل داخل الخزان المدمج وإعادة إحكامه له إجراءات خاصة تشمل التفريغ والتهوية. — *General safety principle (AF Chapter 14); the 172S procedure is in the maintenance manual.*
### E075 — أخذ عينات الوقود والتلوث (draft)
- [ ] نقاط التصريف في 172S: صمامات أسفل كل خزان في الجناحين، وصمام الخزان الاحتياطي، وصمام المصفاة، وعدد نقاط الجناح يختلف حسب الرقم التسلسلي. — *From memory of IM Section 4/8 and lesson P020; the exact number and location of drains per serial range must be confirmed in the POH of the aircraft.*
- [ ] يطلب دليل المعلومات أخذ العينات قبل كل رحلة وبعد كل تزود. — *172R/172S manual text found by search: before each flight and after each refueling; 'first flight of the day' is older 172N wording — open IM Sections 4 and 8 to confirm (batch-08).*
- [ ] أنواع التلوث: الماء الحر والمعلّق، والشوائب الصلبة، والنمو الميكروبي الأشيع في الوقود النفاث، والوقود الخطأ. — *General description from memory of AF Chapter 14 and SSL28 (prior_research link); confirm wording.*
- [ ] خليط من البنزين الجوي والوقود النفاث قد يبقى مائلاً إلى الزرقة فيخدع العين. — *General misfueling guidance from memory (SSL28 and industry guidance); confirm before publishing.*
- [ ] بعض الإرشادات توصي بتحريك الجناحين وخفض الذيل ليصل الماء المحبوس إلى نقاط التصريف. — *From memory of Cessna and FAA fuel-contamination guidance; identify the current document and whether it applies to the 172S.*
- [ ] البنزين الجوي الشائع يحتوي على الرصاص، والوقود يهيج الجلد والعينين. — *General knowledge about 100LL; confirm with the fuel safety data sheet.*
### E076 — مضخات الوقود (draft)
- [ ] في 172S المضخة الإضافية الكهربائية بعد الخزان الاحتياطي، ومضخة المحرك على علبة الملحقات بعد المصفاة، ومفتاح الإضافية في اللوحة السفلى ويحميها قاطع دائرة. — *Order from IM Section 7 as in lesson P020; pump mounting, switch position and circuit-breaker identity are from memory. Confirm in IM Section 7, the IPC and the 172S wiring data. No cockpit hotspot exists for the fuel pump switch or its breaker, so none is linked.*
- [ ] تُستعمل المضخة الإضافية للتحضير قبل التشغيل وبديلاً إن تعطلت مضخة المحرك، وتبقى مطفأة في التشغيل العادي. — *From memory of IM Section 7; confirm, and check whether the current POH also calls for it in other cases (e.g. fuel-flow fluctuation or hot conditions).*
- [ ] تسلسل تحضير المحرك البارد: المضخة تشغيل، والخليط غني حتى يستقر التدفق، ثم القطع وإطفاء المضخة. — *Rewritten from the CAPCL reference sequence in the author pack; the POH of the aircraft governs, including the hot-start procedure.*
- [ ] مضخات الوقود في المحركات الصغيرة غالباً إزاحة موجبة (ريش دوارة أو حجاب حاجز)، فيها صمام تنفيس ضغط، وفي مضخة المحرك صمام تجاوز. — *General description from memory of PP Chapter 2 and AF Chapter 14; the pump types fitted to the 172S and IO-360-L2A are not confirmed (see IPC).*
- [ ] وقود يخرج من فتحة تصريف أو تهوية مضخة المحرك قد يدل على تلف مانع تسرب داخلي. — *General knowledge for diaphragm and vane pumps; confirm with the pump manufacturer's instructions and the maintenance manual.*
- [ ] تذبذب التدفق بالقدرة العالية مع تحسنه بالمضخة الإضافية يشير إلى ضعف مضخة المحرك أو هواء قبلها أو مصفاة شبه مسدودة، والانسداد البخاري يحدث في الطقس الحار خصوصاً مع محرك حار بعد وقوف قصير. — *General troubleshooting knowledge as remembered; confirm with the maintenance manual troubleshooting charts.*
### E077 — نظام حقن الوقود (draft)
- [ ] وحدة التحكم في IO-360-L2A من النوع المنظَّم بالضغط: فنتوري وأنابيب تواجه الهواء وحجابان وصمام كروي، والخليط يغيّر مساحة المرور إلى فتحة القياس وفي نهايته قطع الخمول، والخانق مرتبط بصمام وقود الخمول. — *Principle as remembered from PP Chapter 2 (servo-regulated injection); the exact unit type and internal design on the IO-360-L2A are not confirmed. Check the IPC and the injector manufacturer's data.*
- [ ] صمام التوزيع يحمله نابض وحجاب، لا يفتح حتى يبلغ الضغط حداً معيناً، ويقطع الوقود عن الفوهات كلها معاً عند القطع. — *General description from PP Chapter 2 as remembered; confirm for the distribution valve fitted to the IO-360-L2A.*
- [ ] الفوهات في رؤوس الأسطوانات وترش في منفذ السحب قرب صمام السحب، والحقن مستمر التدفق. — *PHAK Chapter 7 places the nozzles in the cylinder heads; continuous flow from PP Chapter 2 as remembered. Confirm the nozzle location in the IPC.*
- [ ] قائمة مزايا الحقن وعيوبه منسوبة إلى PHAK الفصل 7. — *Attribution and wording from memory; verify in FAA-H-8083-25C Chapter 7.*
- [ ] في 172S بالشاشات يأتي التدفق من مجس في خط الوقود، وفي أنظمة أخرى يُعرض ضغط صمام التوزيع على أنه تدفق. — *Sensor type and location in the 172S not confirmed (same open item as lesson E074); check IM Section 7 and the airframe wiring data.*
- [ ] في الوحدة مصفاة لمدخل الوقود تُنظف دورياً، والوحدة وصمام التوزيع يُختبران ويُصلحان حسب تعليمات صانعهما لدى جهة مؤهلة. — *Inlet screen and its interval depend on the unit; confirm in the injector manufacturer's instructions and the maintenance manual.*
- [ ] خطوط الفوهات يجب أن تبقى مثبتة بمشابكها لأن الخط غير المثبت يتشقق بالاهتزاز. — *General maintenance knowledge; confirm clamp locations and requirements in the IPC and the engine manufacturer's instructions.*
### E078 — خدمة فوهات الحقن (draft)
- [ ] فوهات IO-360-L2A من نوع منفذ الهواء، وفيها فتحة معايَرة وشبكة على ثقوب الهواء، وعليها علامة معايرة يحددها كتالوج القطع. — *Nozzle type and identification on the IO-360-L2A not confirmed; check the IPC and the injection system manufacturer's data.*
- [ ] في الأنظمة التي يُعرض فيها ضغط صمام التوزيع على أنه تدفق، تُظهر الفوهة المسدودة تدفقاً أعلى من الحقيقي، وعرض حرارة العادم لكل أسطوانة في 172S بالشاشات. — *Pressure-type indication principle from memory of PP Chapter 2; whether the 172S NXi shows EGT for every cylinder on the EIS strip or a separate page is not confirmed (check the CRG and NXi Pilot's Guide).*
- [ ] تبديل فوهتين بين أسطوانتين لمعرفة هل ينتقل العرض مع الفوهة. — *Common troubleshooting practice; confirm that the maintenance manual and the engine manufacturer allow it and how it must be recorded.*
- [ ] التنظيف بالنقع في مذيب معتمد والتجفيف بهواء مضغوط في عكس اتجاه التدفق، ومنع إدخال سلك أو مثقاب، وعدم تفكيك الفوهة. — *General guidance as remembered from PP Chapter 2 and injection system manufacturers' instructions; the approved solvent and method come from the current manufacturer's instructions.*
- [ ] فحص تدفق الفوهات بأوعية شفافة متماثلة وهي موصولة بخطوطها خارج الأسطوانات. — *Described from memory of manufacturers' field procedures; method, duration and limits must come from the approved instructions only.*
### E079 — هواء السحب: المرشح والباب البديل (draft)
- [ ] مسار الهواء في 172S: فتحة في مقدمة الغطاء السفلي، ثم المرشح، ثم صندوق الهواء، ثم جسم الخانق في وحدة التحكم، ثم مجاري السحب وأنابيبها. — *Written in our words from memory of IM Section 7; confirm the inlet and filter location on current 172S aircraft.*
- [ ] الباب البديل في صندوق الهواء يبقى مغلقاً ويفتحه شفط المحرك حين ينسد المرشح، فيدخل هواء من داخل غطاء المحرك، ولا مقبض له في القمرة. — *From IM Section 7 as remembered (same open item as lesson P019); the closing means (spring or magnet) and the absence of a cockpit control are not confirmed.*
- [ ] سبب نقص القدرة مع الباب البديل: هواء أدفأ وأقل كثافة ولا يستفيد من اندفاع المدخل. — *Explanation is ours; IM gives only the approximate loss.*
- [ ] الغبار يظهر في تحليل الزيت على شكل ارتفاع في السيليكون. — *General oil-analysis knowledge; confirm with the oil analysis laboratory guidance and the engine manufacturer's publications.*
- [ ] نوع عنصر المرشح في 172S، وهل يُنظف أم يُستبدل فقط، وطريقة ذلك. — *Filter element type and cleaning permission depend on the filter fitted; check IM Section 8 and the filter manufacturer's instructions.*
- [ ] تقليل التشغيل الأرضي في الغبار، وعدم إجراء فحص التشغيل فوق أرض رملية، وتغطية المدخل بغطائه المعتمد والطائرة واقفة. — *General good practice, not quoted from a specific source; align with the operator's procedures.*
### E080 — فحص العادم وخطر أول أكسيد الكربون (draft)
- [ ] تخطيط العادم في 172S: أنبوب صاعد من كل أسطوانة، والأنابيب تلتقي عند كاتم واحد أسفل المحرك حوله غلاف التسخين، ثم أنبوب خلفي يخرج تحت الغطاء، مع وصلات منزلقة. — *Layout written from memory of IM Section 7; the number of mufflers, slip joints and clamps on the current 172S must be confirmed in the maintenance manual and IPC.*
- [ ] PP الفصل 3 يعدّ كل عطل في العادم خطراً جدياً، ويخص الشقوق في سطح الكاتم داخل غلاف التسخين. — *Attribution from memory; verify wording in FAA-H-8083-32B Chapter 3.*
- [ ] عنوان قسم العادم ورقم الفصل في AC 43.13-1B، وطريقة اختبار التسرب بهواء خفيف ومحلول صابون. — *AC 43.13-1B chapter 8 section titles are in the needs_review seed; the leak test method is remembered, not checked. Use the maintenance manual's method and pressure.*
- [ ] لا تُعلّم أجزاء العادم بقلم رصاص لأن بقايا العلامة قد تضعف المعدن مع الحرارة. — *Remembered from PP Chapter 3; verify the wording and the approved marking materials.*
- [ ] أجزاء العادم تُستبدل غالباً أو تُصلح بطرق معتمدة لدى جهة مؤهلة، ولا لحام ارتجالي. — *General guidance; the airframe and engine manufacturers' instructions govern what may be repaired and by whom.*
- [ ] قياس أول أكسيد الكربون في المقصورة بجهاز أثناء تشغيل أرضي والتدفئة مفتوحة بعد العمل على الكاتم. — *Common shop practice, not quoted from a specific FAA source here; FAA carbon monoxide guidance (e.g. an advisory circular on CO contamination) is not in sources.json.*
- [ ] رقم فقرة AIM التي تتناول التسمم بأول أكسيد الكربون في الطيران. — *Paragraph number not given on purpose; verify in AIM Chapter 8, Section 1.*
### E081 — تدفئة وتهوية المقصورة وإزالة الضباب (draft)
- [ ] مسار الهواء في 172S: غلاف حول الكاتم، وأنبوب مرن إلى صمام عند الجدار الناري يفتحه مقبض CABIN HT بكابل، ومقبض CABIN AIR للهواء الخارجي، ومجمّع خلف الجدار يمزجهما، ومخارج قرب الأرضية وعند قاعدة الزجاج. — *Same open item as lesson P027 and the part card cabin_heat_air_controls; written from general knowledge of the 172S system. Confirm in IM Section 7 and the maintenance manual.*
- [ ] فتحات الهواء النقي في السقف تأخذ هواءها من مداخل في الجناحين، ومستقلة عن المقبضين. — *From memory; confirm the ventilator inlets and their number on the current 172S.*
- [ ] لفتحتي الضباب في 172S أنبوبان من مجمّع هواء المقصورة، وعلى كل فتحة مقبض صغير يحرك صماماً منزلقاً يضبط كمية الهواء، أما حرارته فمن المقبضين CABIN HT وCABIN AIR. — *Corrected after docs/factcheck/parts-01-001-020.md, per the 172R/172S IM description; same open item as the part card defroster_outlets. The exact knob shape and position, and whether current NXi aircraft keep this layout, still to be confirmed in IM Section 7 and photos.*
- [ ] 172S ليست معتمدة للطيران في ظروف التجمد المعروفة، وفتحات الضباب ليست حماية من الجليد. — *General knowledge of the 172S limitations; confirm the kinds-of-operation limitations in the POH.*
- [ ] قائمة حريق المحرك في POH تطلب إغلاق التدفئة والهواء. — *Same open item as lesson P027: from memory of IM Section 3, which may keep the overhead vents open; check the current POH.*
- [ ] وصف كتاب فنيي صيانة الهيكل للتدفئة بغلاف العادم، وتحذيره من أول أكسيد الكربون، ونصحه بالكاشف. — *Attribution to AF Chapter 16 from memory; verify the wording in FAA-H-8083-31B.*
### E082 — مؤشر كمية الوقود (draft)
- [ ] في 172S مرسل كمية من نوع العوامة والمقاومة المتغيرة في كل خزان، وإلكترونيات الطائرة تحول المقاومة إلى غالونات في شريط المؤشرات. — *Same open item as lesson E074: the number of transmitters per tank and the signal path (airframe interface unit) on the 172S NXi are not confirmed. Check IM Section 7, the maintenance manual and the GMM.*
- [ ] PHAK يذكر أن قواعد الاعتماد تشترط دقة المؤشر عند «فارغ» فقط ويطلب التحقق البصري. — *Attribution from memory of the fuel gauges paragraph; verify in FAA-H-8083-25C Chapter 7.*
- [ ] المؤشر مُعاير ليقرأ الصفر حين لا يبقى إلا الوقود غير القابل للاستعمال في طيران أفقي، والقراءات لا يُعتمد عليها في الانزلاق والأوضاع غير المعتادة. — *From memory of IM Section 7 and the general certification principle; confirm wording in the current POH.*
- [ ] الفقرة 91.205 تطلب مؤشراً لكمية الوقود في كل خزان ضمن معدات الطيران النهاري بالرؤية. — *Paragraph cited from memory (style guide rule): verify 14 CFR 91.205(b) in eCFR.*
- [ ] علامة البيانات غير الصالحة على الشاشة تدل غالباً على دائرة مفتوحة أو إشارة خارج المدى، وبعد استبدال المرسل تُجرى معايرة بتعبئة كميات معروفة والطائرة مستوية. — *General knowledge of integrated engine indication systems; the calibration procedure and when it is required come from the maintenance manual and the GMM.*
- [ ] في طائرات NXi تنبيه انخفاض الوقود لكل خزان يعتمد على القراءة المقيسة. — *From general knowledge of the G1000 NXi-style annunciations; the annunciation, its source signal and its threshold were not checked (threshold deliberately not stated). Confirm in the POH and the CRG.*
### E083 — المغانيط وحزمة أسلاك الإشعال (draft)
- [ ] وصف المغناطيس عالي الجهد: مغناطيس دائم دوار، وملفان أساسي وثانوي، ونقاط قاطع تفتحها حدبة، ومكثف، وموزّع، وفجوة E بوصفها التوقيت الداخلي. — *Summarized from memory of PP Chapter 4; verify wording and that the magnetos on the IO-360-L2A are of this conventional breaker-point type (IPC).*
- [ ] وصلة الدفع تمسك المغناطيس وتشحن نابضاً ثم تفلته قرب النقطة الميتة العليا، وتتعطل أذرعها بالقوة الطاردة بعد التشغيل. — *General description from PP Chapter 4; which magneto (one or both) carries an impulse coupling on the 172S is not confirmed, so it is not stated.*
- [ ] التوقيت على المحرك يُضبط للأسطوانة الأولى في شوط الانضغاط قبل النقطة الميتة العليا بزاوية يحددها الصانع، وينزاح مع تآكل النقاط وتابع الحدبة. — *General principle; the timing value, reference cylinder and method are in the engine manufacturer's data and are deliberately not given.*
- [ ] المغانيط مثبتة على علبة الملحقات ويديرها المحرك بتروس. — *Consistent with the accessory_housing part card (itself needs_review); confirm in the IPC.*
- [ ] مواعيد فحص التوقيت والفحص الداخلي للمغناطيس واختبار عزل الحزمة. — *Intervals and test methods come from the magneto manufacturer's and engine manufacturer's instructions; not stated on purpose.*
### E084 — خدمة شمعات الإشعال (draft)
- [ ] تُنزع الشمعات وتُفحص في كل فحص 100 ساعة تقريباً. — *Typical practice, not a quoted requirement; the inspection checklist of the maintenance manual and the engine manufacturer govern.*
- [ ] أوصاف الترسبات وأسبابها: الكربون الجاف من الخليط الغني، والزيت المبتل من الحلقات والأدلة، والرصاص الصلب الرمادي المصفر من التشغيل البارد والخليط الغني. — *Summarized from memory of PP Chapter 4 and spark plug manufacturers' guidance; verify wording and colors.*
- [ ] طرق التنظيف: أداة الاهتزاز للرصاص ثم الرمل الخفيف، وضبط الفجوة بتحريك القطب الأرضي فقط بأداة مخصصة، واختبار الشمعة في جهاز تحت الضغط. — *General practice; fine-wire plugs may need different handling. Methods and gap values come from the spark plug manufacturer's current instructions.*
- [ ] التدوير: من العلوي إلى السفلي وإلى أسطوانة تتغير فيها القطبية، لأن كل موضع يطلق الشرارة بقطبية ثابتة. — *Principle remembered from PP Chapter 4; the exact rotation chart for the IO-360-L2A comes from the engine or plug manufacturer.*
- [ ] حلقة إحكام جديدة في كل تركيب، ومركّب منع الالتصاق على اللولبة بعيداً عن السن الأول، واستبعاد الشمعة التي سقطت. — *Common manufacturer guidance as remembered; confirm with the current spark plug manufacturer's instructions (reuse of gaskets and lubricant type vary).*
- [ ] لا تُركّب إلا أنواع الشمعات التي يعتمدها صانع المحرك لمحرك IO-360-L2A. — *Approved plug list is in the engine manufacturer's service instruction (not in sources.json); no plug model is named here on purpose.*
### E085 — نظام الإشعال الإلكتروني المزدوج (draft)
- [ ] صار نظام إشعال إلكتروني مزدوج من لايكومنغ قياسياً بدل المغانيط في طائرات Skyhawk الجديدة منذ {{fact:eis.skyhawk_standard_year}}، ثم في بقية طائرات سيسنا المكبسية الجديدة منذ {{fact:eis.standard_year}}، ومع هذه المرحلة الإصدار السابع لبرمجيات G1000 NXi (System Release 7). — *Fact eis.standard_year is prior_research (AVWEB-EIS); TXT26 and TXTEIS are prior_research links. Confirm with the manufacturer release and the POH/TCDS of a delivered aircraft, including effectivity (serial numbers) and whether the engine designation changes.*
- [ ] طائرات 172S الأقدم ومعظم الأسطول الذي سيقابله الطالب تعمل بمغناطيسين، ولا يُفترض نظام الإشعال من سنة الصنع وحدها. — *Two magnetos per IM Section 7 for the 172S it describes; the cut-in point between magneto and EIS production aircraft was not checked.*
- [ ] مبدأ الإشعال الإلكتروني: حساس موضع، ودائرة تقرر الشرارة، وملفات، وتوقيت متغير متأخر عند التشغيل وأكثر تقدماً حين يسمح الحمل، فلا حاجة إلى وصلة الدفع ولا نقاط تتآكل. — *General description; whether PP Chapter 4 (FAA-H-8083-32B) covers electronic ignition in these terms is not verified, and the Lycoming system's timing logic was not checked.*
- [ ] مصادر الطاقة الممكنة: نظام الطائرة، أو مولّد خاص يديره المحرك، أو بطارية احتياطية مخصصة، أو مزيج منها؛ والنظام المزدوج بلا مغانيط يحتاج تصميماً يضمن استمرار الإشعال عند تعطل المولد أو البطارية. — *General knowledge of electronic ignition designs; the power source and backup of the Lycoming dual EIS on Cessna aircraft, and that it keeps two independent systems feeding the plugs, must be confirmed in SI1569, TXTEIS and the POH of a delivered aircraft.*
- [ ] فحص الإشعال قبل الإقلاع في النظام الإلكتروني المزدوج يختبر كل نظام وحده، وقد يختلف فيه شكل المفتاح وتسمياته والدورات والهبوط المقبول، وقد يضاف فحص لمصدر الطاقة الاحتياطي. — *Expected by analogy with the magneto check; the switch design and the run-up procedure for EIS aircraft were not verified (the brief lists the switch shape with dual EIS as needs_review). Confirm in the POH of an EIS aircraft.*
- [ ] تركيب إشعال إلكتروني في طائرة أقدم يحتاج بيانات معتمدة، غالباً شهادة نوع إضافية، ويُعدّ عادة تعديلاً كبيراً يُوثَّق في نموذج 337 ومعه ملحق دليل الطيران وتعليمات استمرار الصلاحية وتحديث الوزن والاتزان. — *General FAA model from GEN Chapter 2 and AC 43.9-1G as remembered; no specific retrofit approval for the 172 was checked, the classification depends on the approval, and the local authority (e.g. Iraqi CAA) may require acceptance of a foreign approval.*
- [ ] نشرة صانع المحرك SI 1569 تتناول تركيب نظامه الإلكتروني وتشغيله وصيانته. — *From the document title in sources.json only; its content and applicability to the 172 were not reviewed.*
- [ ] ما يتغير في الصيانة: مواعيد الفحص من تعليمات الصانع، وحساسية الحساسات والأسلاك، ونوع الشمعات، وأن النظام قد يبقى قادراً على الشرارة ما دامت تصله طاقة أو قد يولّدها إن دار المحرك. — *General expectations for electronic ignition; confirm against the maintenance manual, the engine maker's instructions and the POH of the specific aircraft.*
### E086 — نظام الزيت (draft)
- [ ] حدود الزيت: سعة الحوض {{fact:oil.sump}} والكلية {{fact:oil.total}} وأدنى كمية للتشغيل {{fact:oil.min_operate}}، والضغط {{fact:oil.press_min}} و{{fact:oil.press_normal}} و{{fact:oil.press_max}}، والحرارة {{fact:oil.temp_max_f}}. — *From IM 2004 (training only); match with the POH of current 172S aircraft (needs_review seed: IM 2004 limits vs NXi POH).*
- [ ] ترتيب المسار في IO-360-L2A: مصفاة الشفط، فمضخة تروس في علبة الملحقات، فصمام التنظيم، فالمرشح كامل التدفق بصمام تجاوزه، فالمبرّد بصمامه الحراري، فالممرات والمحامل. — *Same open items as the part cards oil_pump, oil_filter and oil_cooler_bypass_valve; the exact order of relief valve, filter and cooler on this engine is not confirmed (check the engine manufacturer's manual).*
- [ ] نوع الزيت: معدني في التشغيل الأولي بعد العَمرة، ثم مشتت عديم الرماد، واللزوجة حسب حرارة الجو من صانع المحرك. — *From memory of the engine manufacturer's oil guidance (not in sources.json); confirm in the current Lycoming publications and IM Section 8.*
- [ ] تقييم البرادة: بضع ذرات دقيقة قد تكون مقبولة والرقائق والقطع الكبيرة إنذار، والقرار من إرشادات صانع المحرك. — *General guidance; acceptance criteria are in the engine manufacturer's service publications and are not reproduced.*
- [ ] تؤخذ عينة تحليل الزيت في منتصف التصريف، والمرشح يُركّب بحلقة مدهونة ويُؤمَّن بسلك الأمان حيث يطلب الدليل. — *Common practice as remembered; sampling method from the laboratory's instructions and filter installation from the engine manufacturer's instructions.*
- [ ] انسداد خط التنفس يرفع الضغط داخل علبة المرفق ويدفع الزيت من المانعات. — *General knowledge; check the breather installation and any ice-protection provision on the 172S in the maintenance manual.*
### E087 — تحليل الزيت والمرشح (draft)
- [ ] أمثلة مصادر العناصر: الحديد من الأسطوانات وعمود الكامات والرافعات والتروس، والألمنيوم من المكابس وعلبة المرفق، والنحاس والقصدير من المحامل والجلب، والكروم من الحلقات أو الأسطوانات المطلية، والسيليكون من الغبار، والرصاص أساساً من الوقود. — *General oil-analysis knowledge from memory; the exact materials of the IO-360-L2A and their interpretation come from the laboratory and the engine manufacturer. Confirm against PP Chapter 6 and the lab's guide.*
- [ ] كتاب فنيي صيانة المحركات (PP) يتناول برنامج التحليل الطيفي للزيت ومعادن البلى في الفصل السادس. — *Located in ch. 6 of 8083-32/32A per the FAA table of contents found by search (batch-09 fact-check); confirm the section in FAA-H-8083-32B.*
- [ ] تؤخذ العينة بعد تدفئة المحرك ومن منتصف التصريف في وعاء المختبر النظيف، ويُرسل معها طراز المحرك وساعاته وساعات الزيت والزيت المضاف. — *Common practice as remembered; the sampling method and required data come from the laboratory's instructions.*
- [ ] سعة نظام الزيت {{fact:oil.total}}، والزيت المضاف يخفف التركيز والساعات الأطول ترفعه. — *Capacity from IM 2004 (training only); match with the POH of the aircraft. The dilution reasoning is general.*
- [ ] المحرك الجديد أو بعد تبديل أسطوانة يعطي قيم بلى أعلى في التشغيل الأولي ثم تستقر. — *General knowledge; break-in guidance and expected values come from the engine manufacturer and the lab.*
- [ ] تقدم مختبرات كثيرة تحليل محتوى المرشح لتحديد نوع السبيكة، وقطع مانع التسرب السيليكوني والكربون قد تشبه المعدن. — *General practice; not taken from a source in sources.json.*
- [ ] عند وجود رقائق أو قفزة كبيرة في التحليل يُرجع إلى إرشادات صانع المحرك لتحديد الفحص القريب أو المنظار والانضغاط أو فك المحرك. — *Acceptance criteria and actions are in the engine manufacturer's service publications (not in sources.json) and are not reproduced.*
### E088 — نظام بادئ التشغيل (draft)
- [ ] مسار التيار في 172S: البطارية، فمرحّل البطارية الذي يغلقه نصف BAT، فمرحّل البادئ في وحدة توزيع الطاقة، فالبادئ؛ والبادئ لا يعمل ما لم يكن نصف BAT مشغلاً. — *Same open items as the part cards starter_motor and power_distribution_jbox; confirm in the IM Section 7 electrical schematic and the maintenance manual wiring diagram.*
- [ ] البادئ محرك تيار مستمر يُصمم ليعطي عزماً كبيراً عند بدء الدوران، كما يشرح PP. — *From memory of PP Chapter 5 (direct-cranking electric starters); verify the wording and section.*
- [ ] في IO-360-L2A يعشّق ترس البادئ حلقة تروس على حامل خلف المروحة، ويمنع قابض أحادي الاتجاه أو آلية فصل المحرك من إدارة البادئ. — *The engagement mechanism differs between starter models fitted to this engine; confirm in the IPC and the starter manufacturer's data.*
- [ ] تعطل وصلة الدفع قد يسبب ارتداد المحرك عند التشغيل فيضر البادئ وحلقة التروس. — *General knowledge; confirm in PP Chapters 4 and 5.*
- [ ] يحدد POH ووثائق صانع البادئ مدة قصوى لمحاولة التشغيل وفترة تبريد بين المحاولات. — *Values deliberately not quoted; read them from the POH of the aircraft and the starter manufacturer's instructions.*
- [ ] تطلب قوائم POH مراجعة الجهد والتيار بعد التشغيل، وعلامة البادئ المعشّق تعني إطفاء المحرك حسب القائمة. — *Exact post-start checklist items and any starter-engaged annunciation on G1000 NXi aircraft not confirmed; check the POH.*
- [ ] الفقرة (c) من الملحق D في Part 43 تشمل فحص البطاريات لسوء التركيب وسوء الشحن، والفقرة (d) فحص الملحقات لعيوب التثبيت الظاهرة. — *Paraphrased from memory of Appendix D; verify the wording in eCFR.*
### E089 — فحص المروحة ثابتة الخطوة (draft)
- [ ] مروحة 172S قطعة واحدة من سبيكة ألومنيوم مطروقة تُثبت ببراغي على شفة عمود المرفق. — *Same open item as the propeller part card; confirm the installation (spacer, bolts) in the maintenance manual and the propeller manufacturer's data.*
- [ ] دورات التشغيل الثابت {{fact:engine.static_rpm}} مؤشر على حال المحرك والمروحة معاً. — *Value from IM 2004 (training only); confirm the static RPM range in the POH of the aircraft.*
- [ ] التنعيم ومكانه وعمقه تحددها بيانات صانع المروحة وحدها، والشق المؤكد يرسل المروحة إلى محطة إصلاح معتمدة أو يرفضها، والشفرة المنحنية لا تُقوَّم في الساحة. — *General principle from PP Chapter 7 and AC 43.13-1B Chapter 8 as remembered; limits and repair rules come from the propeller manufacturer's manual and are not reproduced.*
- [ ] المسحوق الأسود أو الرمادي عند سطح تلامس المحور مع الشفة قد يدل على حركة وتآكل احتكاكي. — *General knowledge; not taken from a source in sources.json.*
- [ ] يوصي صانع المروحة بعَمرة دورية بالساعات أو بالزمن، وقد تنطبق على الطراز توجيهات صلاحية ونشرات خدمة. — *Intervals and applicable ADs not checked for this propeller model; search the FAA AD database and the manufacturer's service publications.*
- [ ] ارتطام المروحة يستلزم الرجوع إلى تعليمات صانعي المحرك والمروحة، وقد يشمل فحص عمود المرفق والتروس. — *Definition of a strike and the required actions come from the engine and propeller manufacturers' service publications (not in sources.json).*
### E090 — تسوية المروحة وتتبعها وموازنتها (draft)
- [ ] حدود التسوية: مكانها على الشفرة وعمقها وما يُسمح أن ينقص من العرض والسمك، وأقل قطر مسموح بعد إصلاح الأطراف مقارنة بالقطر الاسمي {{fact:prop.diameter}}. — *Catalog marks these limits needs_review. They come only from the propeller manufacturer's manual and the type data for this model and are deliberately not quoted.*
- [ ] طريقة التسوية: مبرد ناعم يدوي على طول الحافة، ثم صنفرة ناعمة اتجاهها الأخير على طول الشفرة، ثم فحص وحماية من التآكل وتسجيل. — *General method from PP Chapter 7 and AC 43.13-1B Chapter 8 as remembered; confirm the method, tools and finish in the propeller manufacturer's instructions.*
- [ ] طريقة فحص التتبع بمؤشر ثابت قرب طرف الشفرة وتدوير المروحة باليد، وأسباب خروجه: الجلوس على الشفة، والأجسام الغريبة، وتفاوت الشد، وانحراف الشفة، والشفرة المنحنية. — *From memory of PP Chapter 7 and AC 43.13-1B; the track tolerance is not quoted and comes from the manufacturer.*
- [ ] الموازنة الساكنة في الورشة بعد العَمرة أو الإصلاح، والديناميكية على الطائرة بحساس اهتزاز وحساس بصري، والأثقال على حاجز المخروط الخلفي بالطريقة المعتمدة. — *General practice; acceptable vibration levels, weight hardware and locations come from the propeller or airframe manufacturer and the balancer's instructions. Whether dynamic balancing is required for the 172S is not confirmed.*
- [ ] المخروط يُعاد إلى موضعه بعلامات المحاذاة، واستبداله يغيّر التوازن، وشقوقه تبدأ حول ثقوب البراغي وعند فتحات الشفرتين. — *Same open items as the spinner part card (marked verify in appendix C).*
### E091 — النظام الكهربائي 28 فولت (draft)
- [ ] قيم النظام: {{fact:elec.system}} والمولد {{fact:elec.alternator}} والبطارية {{fact:elec.battery}} وتنبيه الجهد المنخفض تحت {{fact:elec.low_volts}}. — *From IM 2004 (training only); match with the POH and maintenance manual of current 172S NXi aircraft.*
- [ ] بنية النواقل في 172S NXi: ناقلان كهربائيان وناقل أساسي وناقلا إلكترونيات وقواطع تغذية متبادلة. — *Same open items as the cockpit hotspots cb_bus1, cb_bus2 and cb_xfeed; confirm in the POH electrical schematic.*
- [ ] المولد فيه ملف مجال دوار وملفات ثابتة وثنائيات مقوّم داخلية، ووحدة التحكم تنظم الجهد بتيار المجال وتفصله عند الجهد الزائد وتشغّل تنبيه الجهد المنخفض. — *General description from AF Chapter 9 and PHAK as remembered; same open items as the alternator_belt and alternator_control_unit part cards.*
- [ ] النظام أحادي السلك، ويعود التيار في كثير من الدوائر عبر الهيكل. — *General principle from AF Chapter 9; which circuits use dedicated ground wires on the 172S is in the wiring diagrams.*
- [ ] خدمة البطارية: التهوية والتصريف، ومعادلة الحمض، وعدم خدمة بطاريات الرصاص والنيكل كادميوم في المكان نفسه، والحكم باختبار السعة. — *From memory of AC 43.13-1B Chapter 11; verify the section and follow the battery manufacturer's instructions.*
- [ ] الفقرة (c) من الملحق D في Part 43 تشمل فحص البطاريات لسوء التركيب وسوء الشحن. — *Paraphrased from memory; verify the wording in eCFR.*
- [ ] رقم فصل الكهرباء في الكتاب العام GEN هو الفصل 12. — *Chapter number from the catalog hint (GEN 12); verify in FAA-H-8083-30B.*
### E092 — حماية الدوائر وفحص الأسلاك (draft)
- [ ] قاطع تسخين أنبوب بيتو {{fact:cb.pitot_heat}} وقاطع القلابات {{fact:cb.flaps}} في نظام {{fact:elec.system}}. — *Values from IM 2004 (training only); breaker ratings may differ on current 172S NXi aircraft. Check the POH and wiring diagrams.*
- [ ] القاطع والمصهر يحميان السلك أولاً، وقيمة القاطع تُختار مع مقاس السلك وحمل الدائرة. — *General principle from AC 43.13-1B Chapter 11 and AF Chapter 9 as remembered; verify the sections.*
- [ ] الفقرة (i) تشمل الأسلاك وقنواتها والربط والتدريع، والفقرة (e) تشمل النظام الكهربائي في جهاز الهبوط للاحتكاك وسوء عمل المفاتيح. — *Paraphrased from memory of 14 CFR Part 43 Appendix D; verify the wording in eCFR.*
- [ ] بنود فحص الأسلاك: المشابك المبطنة، والمسار فوق خطوط السوائل حيث أمكن وبعيداً عن العادم، والارتخاء عند الأجزاء المتحركة، وحلقات التقطير، والأطراف المكبوسة. — *From memory of AC 43.13-1B Chapter 11 wiring installation guidance; verify sections and follow the maintenance manual.*
- [ ] إضافة جهاز تحتاج تحليل أحمال وقاطعاً مناسباً وبيانات مقبولة أو معتمدة، وقد تكون تعديلاً كبيراً. — *General regulatory practice; classification of the alteration depends on the installation and the local authority (e.g. the Iraqi Civil Aviation Authority).*
- [ ] بعض اللوحات التناظرية تجمع مفتاح الضوء وقاطعه في قطعة واحدة. — *Same open item as the cockpit hotspot light_switches_breakers.*
### E093 — الإنارة (draft)
- [ ] مواضع الأضواء في 172S: أحمر على الطرف الأيسر وأخضر على الأيمن وأبيض في مؤخرة الطائرة، ووميض أبيض في كل طرف، ومنارة حمراء في أعلى المثبت العمودي. — *Same open items as the wingtip and vertical_stabilizer part cards; the exact location of the white rear position light and the beacon colour per equipment fit to be confirmed in IM Section 7.*
- [ ] ضوءا الهبوط والتدرج في الحافة الأمامية للجناح الأيسر في 172S. — *From memory; confirm the location for the aircraft's serial range in IM Section 7 and the maintenance manual.*
- [ ] في طائرات {{fact:cockpit.light_switch_since}} وما بعدها مفتاح ثلاثي LAND/RECOG-TAXI/OFF، ووضعه الأوسط يشغّل ضوء التدرج وضوء التعرف. — *The switch and year are from CAP172S; what the middle position switches on, and whether these lights are LED, is not confirmed.*
- [ ] متطلبات Part 91 للطيار بالرؤية ليلاً (أضواء الموقع، ونظام منع التصادم، ومصدر كافٍ للطاقة، ومصهرات احتياطية، وضوء هبوط للرحلات بأجر)، وأضواء منع التصادم نهاراً للطائرات الصغيرة المعتمدة بعد تاريخ محدد، وقاعدة تشغيل الأضواء. — *From memory of 14 CFR 91.205(b), 91.205(c) and 91.209; verify paragraph numbers and wording in eCFR. Local rules (Iraqi Civil Aviation Authority) may differ.*
- [ ] مزود طاقة الوميض يشحن مكثفاً إلى جهد عالٍ يبقى بعد الإطفاء مدة، ويُنتظر قبل اللمس المدة التي يحددها الصانع. — *General knowledge of xenon strobe systems; whether the aircraft has xenon strobes or LED units depends on its equipment fit.*
- [ ] استبدال المصباح بنوع مختلف يحتاج بيانات معتمدة أو مقبولة، لأن الشدة واللون والتغطية من متطلبات شهادة النوع، وبعض دوائر الثنائيات تسبب تداخلاً في الراديو. — *General regulatory practice; the certification light requirements (14 CFR Part 23) are not in sources.json.*
- [ ] مصباح الهبوط الهالوجيني لا يُترك مضاءً طويلاً على الأرض بلا تبريد. — *General practice; follow the POH and maintenance manual for ground operation of the landing light.*
### E094 — نظام البيتو والضغط الساكن واختبار التسرب (draft)
- [ ] أنبوب بيتو تحت الجناح الأيسر وفيه سخان وفتحة تصريف، وفتحة الضغط الساكن على الجانب الأيسر من مقدمة الجسم، وصمام المصدر البديل في اللوحة السفلى. — *Same open item as the pitot_static part card and P024: from IM Section 7 as remembered; confirm locations and the drain hole for the aircraft's serial range.*
- [ ] في لوحة NXi تصل الأنابيب إلى حاسوب بيانات الهواء الذي يرسل الارتفاع الضغطي إلى المرسل المجيب، والجهاز الاحتياطي يتصل بالمصادر نفسها. — *Functional description from memory; the plumbing to the ADC and to the standby instrument (mechanical or GI 275) and the altitude source of the transponder must be checked in the maintenance manual and the CRG.*
- [ ] معيار اختبار التسرب لطائرة غير مضغوطة: خفض الضغط حتى يرتفع الارتفاع المبين {{fact:leaktest.static_altitude_rise}} فوق ارتفاع الطائرة، ومراقبة {{fact:leaktest.static_hold_time}} دون ضخ، ونقص لا يتجاوز {{fact:leaktest.static_max_loss}}. — *From memory of 14 CFR Part 43 Appendix E(a)(2); Appendix E is not in sources.json and the paragraph numbers are not verified. Verify in eCFR and use the aircraft maintenance manual procedure.*
- [ ] الفقرة 91.411 تطلب الاختبار خلال {{fact:reg.altimeter_static_months}} للطيران بالأجهزة في المجال المراقب، وبعد أي فتح للنظام إلا صمام التصريف والمصدر البديل، وتسمح لفني الهيكل باختبار نظام الضغط الساكن وحده. — *Paragraphs 91.411(a)(1)-(2) and (b)(3) from memory; verify wording and paragraph numbers in eCFR. Local rules (Iraqi Civil Aviation Authority) may differ.*
- [ ] الفقرة 91.413 تطلب فحص المرسل المجيب خلال {{fact:reg.transponder_months}} وفق الملحق F، واختبار تطابق بيانات الارتفاع وفق الملحق E بعد أي عمل قد يُدخل خطأ فيها، ويُكتب على مقياس الارتفاع تاريخ اختباره وأقصى ارتفاع اختُبر إليه، ويُدخل في سجل الطائرة (الملحق E). — *91.413(a)(b) and Part 43 Appendix E(c)(d) and Appendix F from memory; verify in eCFR. Appendices E and F are not in sources.json. reg.transponder_months is needs_review.*
- [ ] الملحق E يطلب التأكد من عدم وجود تعديل أو تشوه في سطح الجسم يؤثر في علاقة ضغط النظام بالضغط الحقيقي. — *From memory of Part 43 Appendix E(a)(4); verify in eCFR.*
- [ ] اختبار تسرب خط بيتو يُرفع فيه الضغط حتى سرعة مبينة يحددها دليل الصيانة، والمرسل المجيب قد يبث ارتفاعاً غير حقيقي أثناء الاختبار. — *General shop practice (AF Chapter 10 and test set instructions) written from memory; the pitot leak criterion and the transponder setting during the test come from the maintenance manual and the test set manual.*
- [ ] القاطع {{fact:cb.pitot_heat}} لدائرة تسخين بيتو. — *Value from IM 2004 for the analog panel; confirm for NXi aircraft.*
### E095 — نظام الفاكيوم مقابل نظام AHRS (draft)
- [ ] في 172S التناظرية مضختا فاكيوم جافتان يديرهما المحرك من علبة الملحقات، وتنبيه L VAC أو VAC R يدل على الجهة التي انخفض فاكيومها، وتكفي مضخة واحدة لحفظ الفاكيوم. — *Two pumps from IM 2004 (BRIEF facts_seed) and the annunciator in cockpit.json; dry pump type, mounting on the accessory case and the manifold/check-valve arrangement are from memory. Check IM Section 7 and the maintenance manual for the serial range.*
- [ ] الطرازات الأقدم مثل 172N و172P فيها نظام فاكيوم، لكن عدد المضخات ونوعها ومواضع المقياس والتنبيه تختلف. — *All 172N/P data is needs_review per the brief; verify in the POH and maintenance manual of the model.*
- [ ] يذكر PHAK مدى نموذجياً {{fact:vac.normal}} لمقياس الفاكيوم، والمرجع للطائرة دليلها. — *vac.normal is a PHAK typical range, not a 172S limit; check the green arc or limit in the IM/POH of the analog aircraft.*
- [ ] نظام AHRS يستعين ببيانات أخرى مثل السرعة الجوية ليصحح انحرافه، والمقياس المغناطيسي مركّب بعيداً عن مصادر المغناطيسية. — *General description of G1000-style AHRS aiding (same open item as P029); the aiding sources and the magnetometer location in the 172S NXi are not verified in the CRG or maintenance manual.*
- [ ] طائرات NXi قبل GI 275 تحمل أجهزة احتياطية ميكانيكية، ومصدر تشغيل مؤشر الموقف الاحتياطي فيها (فاكيوم أم كهرباء) غير مذكور هنا. — *Model-year specific: whether NXi aircraft from 2017 to 2022 kept a vacuum pump for the standby attitude indicator is not confirmed in content/facts; check the equipment list and POH of the aircraft.*
- [ ] بعد {{fact:cockpit.gi275_after}} لا نظام فاكيوم في الطائرات الجديدة، وGI 275 حلّ محل الأجهزة الاحتياطية الميكانيكية. — *Confirmed in CAP172S (fact cockpit.gi275_after); the exact delivery cut-over by serial number is not confirmed.*
- [ ] بنود فحص الفاكيوم: الخراطيم، واستبدال المرشح والشبكات، وضبط المنظم، وعدم استعمال مواد إحكام عند تركيب المضخة الجافة، وفحص قارنة الإدارة؛ وبنود فحص AHRS: التثبيت والموصلات والتبريد والبيئة المغناطيسية والمعايرة بعد الاستبدال. — *General practice from AF Chapter 10 and pump manufacturers' instructions written from memory; intervals, regulator settings and the post-installation calibration come from the maintenance manual and the system maintenance manual (GMM), not given here.*
- [ ] مضخة الفاكيوم الجافة قد تتعطل فجأة دون مقدمات حين تنكسر ريشها. — *Commonly described failure mode of dry vacuum pumps (AF Chapter 10, from memory); verify wording in the handbook.*
### E096 — وحدات G1000 NXi لفني الصيانة (draft)
- [ ] وحدة شاشة الطيران الرئيسية {{fact:cockpit.pfd_unit}} ووحدة الشاشة متعددة الوظائف {{fact:cockpit.mfd_unit}}. — *Facts cockpit.pfd_unit and cockpit.mfd_unit are needs_review (exact PFD/MFD assignment); check the CRG and the aircraft equipment list.*
- [ ] لوحة الصوت {{fact:cockpit.audio_panel}}. — *Verified for the NXi Pilot's Guide Rev A and SMM 2022; newer aircraft may carry a different audio panel (needs_review in the author pack).*
- [ ] الوحدات البعيدة في 172S NXi: وحدة إلكترونيات متكاملة للاتصال والملاحة وGPS، ووحدة واجهة المحرك والهيكل، وحاسوب بيانات الهواء مع حرارة الهواء الخارجي، ونظام AHRS مع مقياس مغناطيسي، والمرسل المجيب، وخوادم الطيار الآلي، ومستقبل طقس اختياري، يربطها ناقل بيانات. — *Functional architecture written from memory of the G1000 family; unit split, model names and options for the 172S NXi are not verified. No model names or part numbers are given on purpose; check the CRG and the system maintenance manual (GMM).*
- [ ] شاشة الطيران الرئيسية على الناقل الأساسي الذي تغذيه البطارية الاحتياطية وحده {{fact:elec.stby_batt_min}} على الأقل. — *Endurance and essential-bus-only feed from CAP172S; the list of units on the essential bus is not matched with the NXi POH wiring diagram (same open item as cockpit.json cb_ess_bus).*
- [ ] استبدال أي وحدة يتبعه تحميل البرمجيات والإعدادات والتحقق من توافق الإصدارات والمعايرة واختبارات ما بعد التركيب، ووحدة AHRS تحتاج تثبيتاً مستوياً ومعايرة. — *General practice for integrated avionics from memory; the actual requirements are in the system maintenance manual (GMM, prior_research link) and are deliberately not reproduced.*
- [ ] تحديث قاعدة بيانات الملاحة مسألة مختلفة عن إصدار البرمجيات، ومن يحق له تحميلها تحدده أنظمة السلطة المحلية. — *In the FAA model some database updates may be done by the pilot under conditions in Part 43; the paragraph is not cited here and was not verified in eCFR. Iraqi CAA rules may differ.*
- [ ] بنود مجموعة الراديو في الملحق D من Part 43 (الفقرة (i)): التركيب والتثبيت، ومسار الأسلاك، والربط والتدريع، والهوائيات. — *Appendix D paragraph (i) wording from memory (adapted); verify in eCFR.*
- [ ] مراوح التبريد خلف اللوحة، وارتفاع الحرارة قد يظهر تنبيهاً. — *General G1000-family behaviour from memory; check the CRG annunciation list and the maintenance manual for the 172S installation.*
### E097 — جهاز إرسال الطوارئ (draft)
- [ ] نوع ELT في 172S الحالية: IM 2004 يذكر {{fact:elt.freqs_im}}، والأجهزة الأحدث تبث على {{fact:elt.freq_406}} برسالة رقمية تحمل رمز التعريف، ومعها عادةً {{fact:com.emergency_vhf}} للتوجيه. — *ELT type and the newer frequency in current 172S aircraft are in needs_review_seed (elt.freq_406 is needs_review); com.emergency_vhf is needs_review. Match with the unit data plate and its POH supplement.*
- [ ] الجهاز في مخروط الذيل خلف حجرة الأمتعة، وهوائيه على ظهر المخروط، ومفتاحه البعيد في لوحة العدادات، وبطاريته غالباً ليثيوم غير قابلة للشحن. — *Same open items as the elt part card; location and battery chemistry depend on the installed unit; check IM Section 7, the maintenance manual and the ELT manufacturer's manual.*
- [ ] نظام كوسباس-سارسات توقف عن معالجة الترددين القديمين في 2009. — *General knowledge (Cospas-Sarsat ended satellite processing of the two older ELT frequencies in February 2009); no project source; verify in AIM Chapter 6 Section 2.*
- [ ] 91.207: الجهاز مطلوب مع استثناءات، والفحص خلال {{fact:reg.elt_inspection_months}} يشمل التركيب وتآكل البطارية وعمل المفاتيح وحساس الصدمة وإشارة الهوائي، واستبدال البطارية بعد {{fact:reg.elt_battery_use_hr}} تشغيل متراكم أو انقضاء {{fact:reg.elt_battery_life_pct}} من عمرها، وكتابة التاريخ على الجهاز من الخارج وفي السجل. — *91.207(a)(c)(d)(f) from memory; all three regulation facts are needs_review. Verify wording and paragraph numbers in eCFR. Iraqi CAA rules may differ.*
- [ ] AIM يحدد أوقات الاختبار ومدته، وكثير من الأجهزة الرقمية لها وضع اختبار ذاتي، ويُبلغ المراقبة إن انطلق الجهاز خطأً. — *From memory of AIM Chapter 6 Section 2; the test window and number of sweeps are not given here. Check the current AIM paragraph and the unit manufacturer's instructions.*
- [ ] الجهاز الرقمي قد يحمل موقع الطائرة إن وُصل بمصدر ملاحة، ويجب أن يطابق رمز تعريفه تسجيل الطائرة لدى الجهة المختصة. — *General knowledge of digital (elt.freq_406) ELTs; navigation interface depends on the installation, and registration rules depend on the country (e.g. Iraqi CAA). Not linked to a project source.*
- [ ] سهم على الجهاز يشير عادةً إلى مقدمة الطائرة، وحساس الصدمة يستجيب لتباطؤ في اتجاه محدد. — *General installation practice from memory; the orientation and mounting come from the ELT manufacturer's installation manual.*
### E098 — نظام التحذير من الانهيار (draft)
- [ ] منبه الانهيار في 172 هوائي: فتحة في الحافة الأمامية للجناح الأيسر يصلها أنبوب بصفّارة قصبة قرب الطيار، ويُفحص بسحب الهواء بلطف لا بالنفخ. — *Publicly known description (IM Sections 4 and 7, as in P025); the horn location in the cabin, the tube routing and the test tool are not verified. The type of stall warning on 172N/P is not stated (all 172N/P data is needs_review).*
- [ ] يبدأ صفير المنبه قبل الانهيار بهامش يذكره دليل الطائرة. — *The margin is in IM Section 7 but is not in content/facts, so no value is given; verify before adding it as a fact.*
- [ ] تغيّر موضع الفتحة أو شكل الحافة حولها يغيّر نقطة التحذير، والضبط والتحقق بالطريقة التي يحددها دليل الصيانة، وقد يحتاج التحقق إلى طيران. — *General principle from AF Chapter 10 written from memory; the direction of the effect (low inlet = late, high inlet = early) is from aerodynamics (batch-10 fact-check); whether the 172 inlet has an adjustment and how the warning point is checked come from the 172 maintenance manual (not in sources.json).*
- [ ] مؤشر زاوية الهجوم قياسي منذ {{fact:cockpit.aoa_since}} وله مستشعر مستقل عن منبه الانهيار. — *Year from CAP172S (verified); the AoA sensor type, location and power source are not verified.*
- [ ] حماية ESP من السرعة المنخفضة تعمل تحت {{fact:esp.low_speed_protection}} عبر خوادم الطيار الآلي، إن كان النظام مفعّلاً. — *Threshold from CAP172S; ESP availability depends on the aircraft (esp.introduced is needs_review). Check the POH G1000 NXi supplement.*
- [ ] كاشف الرفع الكهربائي لسان في الحافة الأمامية يغلق مفتاحاً، ويحتاج كهرباء وأحياناً تسخيناً. — *General description from AF Chapter 10 written from memory; not a 172 system. Verify wording in FAA-H-8083-31B.*
### E099 — الحماية من الحريق: الجدار الناري والمطافئ (draft)
- [ ] في 172 لا يوجد عادةً نظام كشف حريق أو مطفأة ثابتة في حجرة المحرك. — *General knowledge of light single-engine aircraft; not confirmed for every 172S equipment fit. Check IM Section 7 and the equipment list.*
- [ ] مادة الجدار الناري معدن مانع للحريق، والفولاذ المقاوم للصدأ والتيتانيوم مثالان، وقاعدة المحرك مثبتة عليه. — *AF names common materials in general; the 172 firewall material and engine-mount attachment are the same open items as the firewall part card. Check the maintenance manual.*
- [ ] تعريف المادة المانعة للحريق (تصمد كالفولاذ) والمقاومة للحريق (تصمد كسبيكة الألومنيوم). — *From memory of 14 CFR 1.1 definitions of fireproof and fire resistant; Part 1 is not in sources.json. Verify in eCFR.*
- [ ] خطوط الوقود والزيت المرنة في حجرة المحرك محمية عادةً بأغلفة مقاومة للنار حيث يحددها التصميم. — *General practice from AF Chapter 17 and PP Chapter 9 from memory; which 172 hoses carry fire sleeves comes from the maintenance manual and parts catalogue.*
- [ ] تحمل كثير من طائرات 172 مطفأة يدوية في المقصورة، ونوعها وعاملها وموضعها يختلف. — *No content/facts entry for the 172 cabin extinguisher; type, agent and location deliberately not given. Check the IM/POH equipment list and the unit placard.*
- [ ] بنود فحص المطفأة: الحامل، والمؤشر، والمسمار والختم، وبطاقة الفحص، والوزن، والاختبار الهيدروستاتيكي، والاستبدال بعد أي استعمال، والتهوية بعد الاستعمال في المقصورة. — *General maintenance practice from AF Chapter 17 written from memory; intervals and limits come from the extinguisher manufacturer and the national authority.*
- [ ] الفقرة (d) من الملحق D في Part 43 (مجموعة المحرك والكنّة) تشمل التسربات والخطوط والمشابك والعادم وقاعدة المحرك. — *Appendix D paragraph lettering and items from memory; where the firewall itself falls in Appendix D is not verified. Verify in eCFR.*
### E100 — الوزن والاتزان بعد تغيير المعدات (draft)
- [ ] الدرس يشرح الطريقة دون مثال رقمي. — *No empty weight, arm or datum value of the 172 exists in content/facts (datum and CG range are TCDS needs_review items), and the validator rejects fictional numbers with units, so the worked example is given in words only. Principles follow GEN Chapter 6; FAA-H-8083-1 (Weight & Balance Handbook) is not in sources.json and was not cited.*
- [ ] الذراع موجبة خلف نقطة الإسناد وسالبة أمامها في اصطلاح كتب FAA. — *Standard FAA sign convention (GEN Chapter 6) from memory; the aircraft manual's own convention governs.*
- [ ] قائمة المعدات بأوزانها وأذرعها في القسم السادس من دليل الطائرة. — *IM Section 6 layout as remembered; current aircraft may carry the equipment list as a separate document. Check the aircraft's POH.*
- [ ] فحص التحميل الأسوأ يلزم حين يقترب مركز الثقل من حدوده أو يخرج الوزن الفارغ عن مداه المحدد، والصابورة الثابتة أو قيد التحميل باللوحة حلّان معتمدان. — *From memory of GEN Chapter 6; when an adverse-loading check is required and how ballast is approved and placarded must be checked in GEN Chapter 6 and AC 43.13-1B (chapter number needs_review).*
- [ ] مثال التحديث: الإزالة من الأمام والنقل إلى الذيل يدفعان مركز الثقل نحو الخلف، والإضافة في اللوحة تدفعه نحو الأمام، والاتجاه الصافي من الحساب. — *Qualitative reasoning only; actual locations of the removed vacuum pumps and instruments relative to the empty-weight CG of a given 172 are not in content/facts.*
- [ ] نقل البطارية من الجدار الناري إلى مخروط الذيل مثال تعليمي يحتاج بيانات معتمدة. — *Battery location on the firewall is an open item (firewall and battery part cards); the example is hypothetical.*
- [ ] التعديل الكبير يُوثَّق على Form 337 في نموذج FAA، وسجل الوزن والاتزان جزء من وثائق الطائرة. — *From memory of Part 43 and AC 43.9-1G; verify in eCFR. Iraqi CAA rules may differ.*
- [ ] أقصى وزن للإقلاع والهبوط في الفئة العادية {{fact:weight.max_takeoff_landing}} وفي فئة utility {{fact:weight.utility_takeoff}}. — *Values from IM 2004; match with the POH of the aircraft. Utility-category conditions (baggage, rear seat) are not repeated here.*

## دروس الطيار

### P001 — امتيازات وحدود شهادة الطيار الخاص (draft)
- [ ] حدود الطيار الخاص: لا يقود طائرة مقابل تعويض أو أجر، ويجوز تقاسم نفقات التشغيل (الوقود والزيت ورسوم المطار والإيجار) بشرط ألا يدفع أقل من حصته، ويجوز الطيران العرضي للعمل بلا ركاب أو بضاعة بأجر، مع استثناءات محدودة أخرى. — *تحقق في eCFR: ملخص 14 CFR 61.113 كُتب من الذاكرة، ولم تُراجع الفقرات الفرعية والاستثناءات.*
- [ ] التعويض في تفسيرات FAA يشمل المنفعة غير المالية كساعات الطيران، وتقاسم النفقات يشترط غاية مشتركة للرحلة. — *من تفسيرات قانونية لمكتب المستشار العام في FAA تُذكر من الذاكرة؛ لا مصدر لها في sources.json.*
- [ ] الطائرة المعقدة تجمع جهاز هبوط قابلاً للطي وقلابات ومروحة متغيرة الخطوة، والطائرة عالية الأداء تتجاوز قدرة محركها حداً في اللائحة، ولكل منهما وللعجلة الخلفية تظهير خاص؛ و172S بمحرك {{fact:engine.power}} لا تحتاج أياً منها. — *تحقق في eCFR: التعريفات والتظهيرات من 14 CFR 61.1 و61.31 من الذاكرة؛ حد القدرة للأداء العالي لم يُكتب رقماً لأنه ليس في content/facts.*
- [ ] قائد الطائرة صاحب السلطة النهائية والمسؤولية المباشرة عن تشغيل الطائرة. — *تحقق في eCFR: 14 CFR 1.1 و91.3 من الذاكرة.*
- [ ] يحمل قائد الطائرة شهادة الطيار الأصلية والشهادة الطبية أو وثائق BasicMed وهوية رسمية بصورة، ولا يلزم الطيار الخاص حمل دفتر الطيران في كل رحلة. — *تحقق في eCFR: 14 CFR 61.3 و61.51 من الذاكرة.*
- [ ] التدريب الليلي جزء مطلوب من خبرة شهادة الطيار الخاص، والقيد الذي يمنع الطيران الليلي استثناء ضيق (تدريب وإقامة في ولاية ألاسكا). — *تحقق في eCFR: 14 CFR 61.109 و61.110 من الذاكرة.*
- [ ] المدارس والأندية وشركات التأمين تشترط عادة رحلة فحص وتدريباً على شاشات G1000 NXi-style قبل التأجير. — *ممارسة شائعة لا لائحة، وتختلف حسب المشغل؛ لا مصدر لها في sources.json.*
- [ ] تسمي ICAO الوثيقة إجازة الطيار الخاص (PPL) وتضع معاييرها في الملحق الأول، وأنظمة سلطة الطيران المدني العراقية قد تختلف عن نموذج FAA. — *لم يُراجع نص الملحق الأول ولا أنظمة السلطة العراقية؛ لا مصدر لهما في sources.json.*
### P002 — الشهادة الطبية والحداثة والمراجعة الدورية (draft)
- [ ] الشهادة الطبية لامتيازات الطيار الخاص تسري {{fact:reg.medical_under40_months}} لمن هو دون سن {{fact:reg.medical_age_threshold}} يوم الفحص و{{fact:reg.medical_40plus_months}} لمن بلغها، وتنتهي في آخر يوم من الشهر الأخير، والدرجة الأعلى تبقى صالحة لامتيازات الطيار الخاص للمدة نفسها. — *تحقق في eCFR: 14 CFR 61.23 من الذاكرة؛ الحقائق الثلاث مقترحة في content/facts.d/P002.json بحالة needs_review.*
- [ ] البديل الطبي الأساسي (Part 68): فحص لدى طبيب مرخص ودورة طبية عبر الإنترنت بمدد دورية، وشرط حمل شهادة طبية سابقة بعد تاريخ محدد، وقيود على الطائرة والارتفاع والسرعة ومنع الأجر؛ و172S بوزنها الأقصى {{fact:weight.max_takeoff_landing}} ضمن حدوده. — *تحقق في eCFR: 14 CFR Part 68 و61.113(i) من الذاكرة؛ لم تُكتب المدد والحدود رقماً لأنها ليست في content/facts.*
- [ ] لا يجوز أن يقود الطيار الطائرة وهو يعلم أو يجب أن يعلم بحالة طبية أو دواء يمنعه من استيفاء شروط شهادته. — *تحقق في eCFR: 14 CFR 61.53 من الذاكرة.*
- [ ] قاعدة الكحول: لا طيران خلال {{fact:reg.alcohol_hours}} بعد آخر مشروب، ولا بتركيز في الدم يبلغ {{fact:reg.alcohol_bac}} أو يزيد، ولا تحت التأثير. — *تحقق في eCFR: 14 CFR 91.17 من الذاكرة، ومطابقة AIM 8-1-1؛ الحقيقتان مقترحتان بحالة needs_review.*
- [ ] حداثة حمل الركاب: {{fact:reg.pax_currency_landings}} إقلاعات وهبوطات في آخر {{fact:reg.pax_currency_days}} في الفئة والصنف نفسيهما، وحتى التوقف الكامل في ذات العجلة الخلفية، والعدد نفسه ليلاً حتى التوقف الكامل في فترة تبدأ بعد الغروب بمدة {{fact:reg.night_currency_offset}} وتنتهي قبل الشروق بالمدة نفسها. — *تحقق في eCFR: 14 CFR 61.57(a)(b) من الذاكرة؛ الحقائق مقترحة بحالة needs_review.*
- [ ] المراجعة الدورية للطيران خلال آخر {{fact:reg.flight_review_months}} مع مدرب مخوّل وتظهير، ولها حد أدنى من التدريب الأرضي والطيران، ويقوم مقامها اختبار عملي لشهادة أو تأهيل جديد أو مرحلة من برنامج WINGS. — *تحقق في eCFR: 14 CFR 61.56 من الذاكرة؛ الحد الأدنى للتدريب لم يُكتب رقماً.*
- [ ] في معايير ICAO يحتاج حامل إجازة الطيار الخاص عادة الشهادة الطبية من الفئة الثانية، وأنظمة سلطة الطيران المدني العراقية قد تختلف في المدد والشروط. — *لم يُراجع ملحق ICAO الأول ولا أنظمة السلطة العراقية؛ لا مصدر لهما في sources.json.*
### P003 — متطلبات صلاحية الطيران والوثائق (draft)
- [ ] قائد الطائرة مسؤول عن التأكد أنها في حالة صالحة للطيران قبل الرحلة، والمالك أو المشغّل مسؤول عن إبقائها صالحة. — *تحقق في eCFR: 14 CFR 91.7 و91.403 من الذاكرة.*
- [ ] شهادة صلاحية الطيران العادية تبقى سارية ما دامت الصيانة والتعديلات وفق Part 43 وPart 91 والطائرة مسجلة. — *تحقق في eCFR: 14 CFR 21.181 من الذاكرة (الصياغة نفسها في الدرس E001).*
- [ ] وثائق ARROW: شهادة الصلاحية معروضة قرب المدخل، وشهادة التسجيل بمدة سريان تُجدَّد، ورخصة المحطة اللاسلكية للرحلات الدولية فقط، وحدود التشغيل (الدليل والعلامات واللوحات)، وبيانات الوزن والاتزان. — *تحقق في eCFR: 14 CFR 91.203 و91.9 وقواعد FCC من الذاكرة؛ مدة سريان التسجيل لم تُكتب رقماً.*
- [ ] فحص 100 ساعة يلزم حين تحمل الطائرة شخصاً غير الطاقم بأجر أو تقدّمها جهة تعطي عليها تدريباً بأجر، والفحص السنوي يقوم مقامه، ويجري الفحص السنوي فني يحمل تفويض الفحص. — *ملخص لـ14 CFR 91.409(a)(b) و65.95؛ الصياغة الدقيقة لشرط من يقدّم الطائرة تحتاج مطابقة النص في eCFR.*
- [ ] فحص ELT خلال {{fact:reg.elt_inspection_months}} حين تشترط اللائحة الجهاز (ولاشتراطه استثناءات، منها التدريب المحلي ضمن نطاق محدد)، واختبار الترانسبوندر خلال {{fact:reg.transponder_months}} شرط لاستعماله. — *تحقق في eCFR: 14 CFR 91.207(d)(f) و91.413 من الذاكرة؛ الحقيقتان مقترحتان في content/facts.d/P003.json بحالة needs_review.*
- [ ] تصريح الطيران الخاص لنقل طائرة غير صالحة إلى مكان الإصلاح، وجواز أن يجري الطيار المالك أو المشغّل صيانة وقائية محددة ويسجلها. — *تحقق في eCFR: 14 CFR 21.197 و43.3(g) وPart 43 Appendix A من الذاكرة.*
- [ ] أنظمة سلطة الطيران المدني العراقية في الوثائق ومدد الفحوص قد تختلف عن نموذج FAA. — *لم تُراجع أنظمة السلطة العراقية؛ لا مصدر لها في sources.json.*
### P004 — المعدات المطلوبة والمعطلة (draft)
- [ ] قائمة معدات الطيران بالرؤية نهاراً وإضافات الليل كما لُخّصت لطائرة مثل 172S، ومنها أحزمة الكتف لكل المقاعد للطائرات المصنوعة بعد تاريخ تحدده اللائحة (ومنها كل 172S؛ أما شرط المقعدين الأماميين وحدهما فلطائرات صغيرة أقدم)، وأضواء منع التصادم للطائرات الصغيرة التي صدرت شهادتها بعد تاريخ تحدده اللائحة، وضوء الهبوط ليلاً للرحلات بأجر فقط. — *تحقق في eCFR: 14 CFR 91.205(b)(11)(14)(16) و91.205(c) من الذاكرة، بما فيها التواريخ (لم تُكتب في الدرس لأنها ليست في content/facts) وشروط أحزمة الكتف.*
- [ ] في القسم 2 من أدلة 172S الحديثة قائمة KOEL تبيّن المعدات المطلوبة لكل نوع تشغيل. — *لم يُتحقق من وجود القائمة ومحتواها في IM 2004 ولا في POH طائرات NXi الحالية.*
- [ ] طريقة الطيران بلا MEL: أربعة أسئلة، ثم الإزالة أو التعطيل ولوحة «معطل» وقرار الطيار أو الفني المؤهل بأن العطل لا يشكل خطراً. — *تحقق في eCFR: 14 CFR 91.213(d) من الذاكرة، ومطابقة نص AC 91-67A.*
- [ ] يجوز للطيار تعطيل جهاز بسحب قاطع الدائرة وتثبيته إن لم يكن ذلك صيانة، أما الإزالة فصيانة يجريها فني مؤهل ويسجلها. — *من فهم AC 91-67A من الذاكرة؛ الحد بين التعطيل والصيانة يحتاج مطابقة النص وسياسة المشغّل.*
- [ ] قائمة MEL خاصة بالطائرة، مبنية على قائمة رئيسية للطراز ومعتمدة بخطاب تفويض، وإن وُجدت فهي المرجع بدل الأسئلة الأربعة. — *تحقق في eCFR: 14 CFR 91.213(a) من الذاكرة.*
- [ ] قواعد أخرى تشترط أجهزة لمجالات جوية معينة كالترانسبوندر. — *تحقق في eCFR: 14 CFR 91.215 و91.225 من الذاكرة.*
- [ ] أنظمة سلطة الطيران المدني العراقية في المعدات المطلوبة والمعطلة قد تختلف عن Part 91. — *لم تُراجع أنظمة السلطة العراقية؛ لا مصدر لها في sources.json.*
### P005 — دليل تشغيل الطيار وأقسامه (draft)
- [ ] في أغلب الطائرات الصغيرة الحديثة، ومنها 172S، يكون POH هو AFM المعتمد للطائرة بعينها، ويجب أن يكون على متنها. — *تحقق في eCFR: 14 CFR 91.9 و23.1581 من الذاكرة، ومطابقة PHAK الفصل 9 وصفحة العنوان في POH طائرة فعلية.*
- [ ] دليل المعلومات لا يخص طائرة بعينها ولا يُضمن تحديثه فلا يصلح للتشغيل. — *من مقدمة IM من الذاكرة؛ تحقق من نص التنبيه في IM 2004.*
- [ ] محتوى الأقسام التسعة كما لُخّص (ترتيب GAMA)، ومنها أن القسم 2 معتمد من FAA وأن القسم 6 يضم قائمة المعدات والوزن الفارغ الفعلي. — *ملخص من الذاكرة لترتيب GAMA Specification No. 1؛ لا مصدر لها في sources.json، فطابقه مع فهرس POH طائرة 172S فعلية.*
- [ ] السرعات {{fact:speed.vne}} و{{fact:speed.vy_sl}} وبقية الحدود المأخوذة من IM 2004 تطابق POH طائرات NXi الحالية. — *مطابقة سرعات وحدود IM 2004 لـPOH طائرات NXi الحالية غير متحقق منها (needs_review_seed).*
- [ ] المالك مسؤول عن إدخال مراجعات الدليل التي يصدرها المصنّع. — *ممارسة شائعة تُذكر من الذاكرة؛ تحقق من PHAK الفصل 9 ومن مقدمة POH.*
- [ ] قد تشترط سلطة الطيران المحلية نسخة معتمدة أو ترجمة أو ملحقاً وطنياً للدليل. — *لم تُراجع أنظمة سلطة الطيران المدني العراقية؛ لا مصدر لها في sources.json.*
### P006 — فئات المجال الجوي (draft)
- [ ] الفئة A من {{fact:airspace.class_a_floor}} حتى {{fact:airspace.class_a_ceiling}} وللطيران الآلي فقط. — *الحقيقتان مقترحتان في content/facts.d/P006.json بحالة needs_review من الذاكرة؛ تحقق في AIM 3-2-2.*
- [ ] الفئة B حتى {{fact:airspace.class_b_ceiling_typical}} في الغالب، وتشترط تصريحاً صريحاً وراديو وترانسبوندر مع ADS-B Out وشهادة طيار خاص أو تظهيراً للطالب، والترانسبوندر يلزم ضمن {{fact:airspace.mode_c_veil}} حولها. — *تحقق في AIM 3-2-3 وeCFR: 14 CFR 91.131 و91.215 و91.225 من الذاكرة؛ الحقيقتان مقترحتان بحالة needs_review.*
- [ ] الفئة C حتى {{fact:airspace.class_c_ceiling_typical}} في الغالب (فوق ارتفاع المطار، ومرسومة على الخريطة بقيمة MSL) بقلب ورف، ويُعدّ الاتصال قائماً حين يرد المراقب بنداء الطائرة ولو قال «انتظر». — *تحقق في AIM 3-2-4 من الذاكرة؛ الحقيقة مقترحة بحالة needs_review.*
- [ ] الفئة D حتى {{fact:airspace.class_d_ceiling_typical}} في الغالب (فوق ارتفاع المطار، ومرسومة على الخريطة بقيمة MSL)، وتتحول عادة إلى E أو G حين يُغلق البرج. — *تحقق في AIM 3-2-5 من الذاكرة؛ الحقيقة مقترحة بحالة needs_review.*
- [ ] الفئة E تبدأ في الغالب من {{fact:airspace.class_e_floor_common}} أو من السطح عند بعض المطارات، وتمتد حتى أسفل الفئة A. — *تحقق في AIM 3-2-6 من الذاكرة؛ الحقيقة مقترحة بحالة needs_review.*
- [ ] ألوان رموز الفئات وطريقة كتابة حدود الطبقات على خرائط الطيران بالرؤية الأمريكية. — *من الذاكرة؛ طابقها مع FAA Chart User's Guide الحالي.*
- [ ] تعتمد ICAO الفئات من A إلى G، وأبعاد المجال الجوي في العراق تحددها AIP العراق وأنظمة السلطة المحلية. — *لم تُراجع AIP العراق ولا ملحق ICAO الحادي عشر؛ لا مصدر لهما في sources.json.*
### P007 — المجالات الخاصة والقيود المؤقتة والنوتام (draft)
- [ ] تعريفات المنطقة المحظورة والمقيدة والتحذير ومنطقة العمليات العسكرية والتنبيه، وما يجوز فيها للطيار بالرؤية، كما لُخّصت؛ ومنها أن منطقة التحذير تمتد من مسافة قصيرة عن الساحل فوق مياه محلية أو دولية أو كليهما. — *من الذاكرة؛ تحقق في AIM 3-4-4 والفصل 3 القسم 4 وPHAK الفصل 15.*
- [ ] مناطق الرماية المراقبة لا تُرسم على الخرائط ويتوقف نشاطها عند اقتراب طائرة، ومناطق الأمن الوطني يُطلب تجنبها طوعاً وقد تُحظر مؤقتاً بنوتام. — *من الذاكرة؛ تحقق في AIM الفصل 3 القسم 4.*
- [ ] قيد الطيران المؤقت يصدر بنوتام FDC لأسباب منها الكوارث وتنقل الشخصيات الرسمية والعروض الجوية والأحداث الرياضية والإطلاق الفضائي، ويُعرض على خريطة رسومية. — *تحقق في AIM 3-5-3 وeCFR: 14 CFR 91.137 إلى 91.145 من الذاكرة.*
- [ ] تسمية النوتام «إشعار للعاملين في الجو» (Notice to Air Missions) وأنواعه، ومنها نوتام FDC. — *من الذاكرة؛ تحقق في AIM 5-1-3 من التصنيف الحالي لأنواع النوتام.*
- [ ] تشترط اللائحة على قائد الطائرة أن يطّلع قبل الرحلة على كل المعلومات المتاحة عنها. — *تحقق في eCFR: 14 CFR 91.103 من الذاكرة.*
- [ ] عند الاعتراض تتبع إشارات المعترِض وتعليماته وتستمع على تردد الطوارئ. — *ملخص من الذاكرة لإجراءات الاعتراض في AIM الفصل 5 القسم 6؛ راجع الخطوات كاملة.*
- [ ] عرض القيود المؤقتة على شاشة القمرة يحتاج مصدر بيانات قد لا يكون متاحاً. — *من الذاكرة عن واجهة G1000 NXi-style ومصادر البيانات (FIS-B أو اشتراك)؛ لم يُراجع في NXI-PG.*
- [ ] تسميات ICAO للمناطق P وR وD، ونشرها في AIP العراق، وصدور النوتام عن خدمات معلومات الطيران العراقية. — *لم تُراجع AIP العراق ولا أنظمة السلطة؛ لا مصدر لهما في sources.json.*
### P008 — الحدود الدنيا للطقس للطيران بالرؤية (draft)
- [ ] الحد الأساسي: رؤية {{fact:vfr.vis_basic}} والبعد {{fact:vfr.cloud_below}} تحت السحب و{{fact:vfr.cloud_above}} فوقها و{{fact:vfr.cloud_horizontal}} أفقياً، في الفئتين C وD والفئة E تحت الارتفاع العالي؛ والفئة B رؤية {{fact:vfr.vis_basic}} وخلو من السحب. — *الحقائق مقترحة في content/facts.d/P008.json بحالة needs_review من الذاكرة؛ تحقق في AIM 3-1-4 وeCFR 14 CFR 91.155(a).*
- [ ] حد الارتفاع العالي عند {{fact:vfr.high_altitude}} أو أعلى: رؤية {{fact:vfr.vis_high}} والبعد {{fact:vfr.high_cloud_vertical}} تحت السحب وفوقها و{{fact:vfr.high_cloud_horizontal}} أفقياً. — *الحقائق مقترحة بحالة needs_review من الذاكرة؛ تحقق في AIM 3-1-4 وeCFR.*
- [ ] حدود الفئة G: حتى {{fact:vfr.class_g_low}} نهاراً رؤية {{fact:vfr.class_g_day_vis}} وخلو من السحب وليلاً الحد الأساسي مع استثناء للدائرة قرب المدرج؛ وفوقه وتحت الارتفاع العالي نهاراً رؤية {{fact:vfr.class_g_day_vis}} مع البعد الأساسي وليلاً الحد الأساسي. — *الحقائق مقترحة بحالة needs_review من الذاكرة؛ تحقق في AIM 3-1-4 وeCFR 14 CFR 91.155(a)(b)، ومنها شروط استثناء الدائرة ليلاً.*
- [ ] في المنطقة السطحية للمجال المراقب: إن كان السقف أدنى من {{fact:vfr.ceiling_surface_area}} فلا طيران بالرؤية تحت السقف داخلها، ومنه العبور؛ ولا إقلاع ولا هبوط ولا دخول لدائرة المطار بالرؤية إلا برؤية أرضية {{fact:vfr.vis_basic}} على الأقل، وإن لم تُبلغ رؤية أرضية فرؤية الطيران. — *تحقق في eCFR: 14 CFR 91.155(c) (شرط السقف) و91.155(d) (الرؤية الأرضية للإقلاع والهبوط والدائرة) من الذاكرة؛ الحقيقة مقترحة بحالة needs_review.*
- [ ] الطيران بالرؤية الخاص: تصريح ورؤية {{fact:vfr.special_vfr_vis}} وخلو من السحب، وليلاً تأهيل آلي وطائرة مجهزة، ولا يُمنح في بعض المطارات المزدحمة. — *تحقق في AIM 4-4-6 وeCFR: 14 CFR 91.157 من الذاكرة؛ الحقيقة مقترحة بحالة needs_review.*
- [ ] تعريف السقف بأدنى طبقة سحب مكسورة أو ملبدة أو حاجبة للرؤية فوق الأرض. — *من الذاكرة (14 CFR 1.1 وAWH)؛ لم يُراجع النص في AWH.*
- [ ] الدخول غير المقصود في السحب أثناء الطيران بالرؤية من أخطر أسباب الحوادث القاتلة في الطيران العام. — *عبارة عامة شائعة في مطبوعات FAA؛ لم تُذكر نسبة، وتحتاج مرجعاً منشوراً (مثل PHAK أو AFH أو تقارير NTSB).*
- [ ] حدود ICAO في الملحق الثاني بوحدات مترية وقيم مختلفة، وAIP العراق وأنظمة السلطة المحلية هي المرجع في العراق. — *لم يُراجع الملحق الثاني ولا AIP العراق؛ لا مصدر لهما في sources.json.*
### P009 — أولوية المرور والارتفاعات الدنيا الآمنة (draft)
- [ ] على كل طيار في الظروف الجوية للرؤية أن يراقب ويتجنب غيره سواء طار بالقواعد الآلية أو بالرؤية، والأولوية لا تعفي من التجنب. — *تحقق في eCFR: 14 CFR 91.113(b) من الذاكرة.*
- [ ] قواعد الأولوية: الاستغاثة أولاً، وترتيب الفئات (المنطاد الحر، فالشراعية، فالمنطاد الموجّه، فالطائرات والمروحيات)، وأولوية القاطرة والمزوِّدة بالوقود، والانحراف إلى اليمين في المواجهة والتجاوز، وأولوية الهابط والأدنى بشرط عدم القطع. — *تحقق في eCFR: 14 CFR 91.113(c) إلى (g) من الذاكرة، ومنها مواضع الطائرات ذات الجناح المرن والمظلات الآلية في الترتيب.*
- [ ] أسلوب المسح البصري بحركات قصيرة منتظمة والتوقف في كل قطاع، وظهور طائرة التصادم ثابتة في الزجاج. — *ملخص من الذاكرة لـAIM 8-1-6 و8-1-8؛ لم تُكتب الزوايا والمدد لأنها ليست في content/facts.*
- [ ] في الطائرة ذات الجناح العالي ارفع الجناح قليلاً لترى جهة المنعطف قبل بدئه، وطائرة بجناح منخفض فوق أخرى بجناح عالٍ مثل 172S قد لا يرى أي منهما الآخر. — *ممارسة تدريبية شائعة تُذكر من الذاكرة؛ تحقق من موضعها في AFH أو AIM.*
- [ ] ألوان أضواء الموقع (أحمر يسار وأخضر يمين وأبيض في الذيل)، وأن رؤية الأحمر وحده على طائرة تقترب تعني أنها عن يمينك والأولوية لها. — *الألوان من 14 CFR 91.209 وقواعد الشهادة من الذاكرة؛ قاعدة الأحمر والأخضر وسيلة تعليمية لا نص لائحة.*
- [ ] الارتفاعات الدنيا: {{fact:msa.congested_height}} فوق أعلى عائق ضمن {{fact:msa.congested_radius}} فوق المناطق المكتظة، و{{fact:msa.other_height}} فوق السطح في غيرها، و{{fact:msa.sparse_distance}} عن الأشخاص والسفن والمركبات والمنشآت فوق المياه المفتوحة والمناطق قليلة السكان، إلا للإقلاع والهبوط. — *تحقق في eCFR: 14 CFR 91.119 من الذاكرة؛ الحقائق مقترحة في content/facts.d/P009.json بحالة needs_review.*
- [ ] سرعة أفضل انزلاق {{fact:speed.best_glide}} من IM 2004 تطابق POH طائرات NXi الحالية. — *مطابقة سرعات IM 2004 لـPOH طائرات NXi الحالية غير متحقق منها (needs_review_seed).*
- [ ] قواعد الأولوية في الملحق الثاني لـICAO قريبة من قواعد FAA، والارتفاعات الدنيا في العراق تحددها أنظمة السلطة المحلية وAIP العراق. — *لم يُراجع الملحق الثاني ولا أنظمة السلطة العراقية؛ لا مصدر لهما في sources.json.*
### P010 — القوى الأربع (draft)
- [ ] سرعة أفضل انزلاق {{fact:speed.best_glide}} عند الوزن الأقصى من IM 2004 تطابق POH طائرات NXi الحالية. — *مطابقة سرعات IM 2004 لـPOH طائرات NXi الحالية غير متحقق منها (needs_review_seed).*
- [ ] في الصعود الثابت يكون الرفع أقل قليلاً من الوزن لأن جزءاً من الوزن يعمل إلى الخلف، والطائرة تصعد بفائض القدرة. — *صيغة مبسطة من PHAK الفصل 5 تُذكر من الذاكرة؛ طابق الصياغة مع النص.*
- [ ] المثبت الأفقي يولّد عادة قوة إلى الأسفل لأن مركز الثقل أمام مركز الرفع، ومركز الثقل الأمامي يرفع سرعة الانهيار قليلاً. — *من الذاكرة لـPHAK الفصلين 5 و10؛ تحقق من الصياغة، ولا يُذكر رقم.*
### P011 — زاوية الهجوم والرفع والانهيار الهوائي (draft)
- [ ] منبّه الانهيار في 172S يعمل بالهواء: فتحة في الحافة الأمامية للجناح الأيسر تتصل ببوق قرب أعلى الزجاج الأمامي. — *من IM إصدار 2004 القسم 7 (طائرة بعدادات تناظرية)؛ تحقق أنه النظام نفسه في طائرات 172S بنظام G1000 NXi الحالية.*
- [ ] القوس الأبيض {{fact:speed.arc_white}} والقوس الأخضر {{fact:speed.arc_green}}، وبدايتاهما سرعتا الانهيار بالقلّابات الكاملة وبلا قلّابات عند الوزن الأقصى. — *الأرقام من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات NXi. ومعنى بداية القوسين من PHAK الفصل 8.*
- [ ] ترتيب خطوات الاستعادة: فصل الطيار الآلي، ثم تقليل زاوية الهجوم، ثم تسوية الجناحين، ثم القدرة، ثم العودة للمسار. — *ملخّص بكلماتنا لما في AFH (FAA-H-8083-3C) الفصل 5؛ طابقه مع النص ومع إجراء POH لطائرتك.*
### P012 — الاستقرار ومركز الثقل (draft)
- [ ] أوزان 172S وحدود منطقتي الأمتعة: {{fact:weight.max_takeoff_landing}} و{{fact:weight.ramp}} و{{fact:bag.area1_max}} و{{fact:bag.area2_max}} و{{fact:bag.total_max}}. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية ومن سجل الوزن الفعلي للطائرة.*
- [ ] لجناحي 172 زاوية زوجية صغيرة، والجناح العالي وتوزيع الوزن تحته يساعدان الاستقرار الجانبي. — *الزاوية الزوجية ظاهرة في تصميم 172 لكن قيمتها غير مذكورة هنا (TCDS/دليل الصيانة)؛ وأثر الجناح العالي منسوب إلى PHAK الفصل 5: تحقق من الصياغة.*
- [ ] سبب الحد الأصغر لمنطقة الأمتعة الخلفية (لم يُذكر في المتن ولا في الاختبار). — *لا يذكر IM سبب الحد صراحة. حسب تدقيق الدفعة 12 هو على الأرجح حد إنشائي (قوة الأرضية ونقاط الربط)، لأن مخطط مركز الثقل يحسب أثر الذراع وحده؛ تحقق من المصنّع قبل أي ذكر للسبب.*
### P013 — أسطح التحكم والموازنة (draft)
- [ ] حدود سرعة القلّابات {{fact:speed.vfe_10}} و{{fact:speed.vfe_10_30}} ومواضعها {{fact:flaps.settings}}. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية بنظام G1000 NXi.*
- [ ] في الطائرات التي تحمل طياراً آلياً متكاملاً مفتاح موازنة كهربائية على مقود الطيار وزر لفصل الطيار الآلي والموازنة، وعند حركة موازنة غير مطلوبة تثبّت المقود وتضغط زر الفصل. — *مكتوب من الملحق D (ap_trim_disconnect وcontrol_wheel) ومن قائمة CAP؛ تحقق من موضع المفتاح والزر وإجراء الموازنة الهاربة في POH وملحق الطيار الآلي للطائرة.*
- [ ] عجلة الموازنة في المنصة بين المقعدين، تُدار إلى الأمام لخفض الأنف وإلى الخلف لرفعه، وبجانبها مؤشر وعلامة لموضع الإقلاع. — *من وصف IM القسم 7 بكلماتنا؛ تحقق من شكل المؤشر وعلامة الإقلاع في الطائرة الفعلية.*
### P014 — ميول الانعطاف لليسار (draft)
- [ ] سرعتا الصعود {{fact:speed.vy_sl}} و{{fact:speed.vx_sl}} عند مستوى البحر. — *من IM إصدار 2004؛ تحقق من مطابقتهما لـPOH طائرات 172S الحالية بنظام G1000 NXi.*
- [ ] المصممون يضبطون الطائرة عادة لتكون متوازنة في طيران الإبحار، فيبقى على الطيار التصحيح في المراحل الأخرى. — *عبارة عامة منسوبة إلى PHAK الفصل 5؛ لم يُذكر هنا أي تعديل تصميمي خاص بطائرة 172S. تحقق من الصياغة.*
### P015 — معامل الحمل وسرعة المناورة (draft)
- [ ] في الانعطاف الأفقي المتناسق عند ميلان {{fact:phak.bank_60}} يبلغ معامل الحمل {{fact:phak.lf_bank_60}}. — *الحقيقتان phak.bank_60 وphak.lf_bank_60 مقترحتان في content/facts.d/P015.json بحالة needs_review؛ تحقق من الرقمين في منحنى معامل الحمل في PHAK الفصل 5.*
- [ ] سرعة المناورة {{fact:speed.va_2200}} عند {{fact:weight.va_table_mid}} و{{fact:speed.va_1900}} عند {{fact:weight.va_table_low}}. — *الوزنان weight.va_table_mid وweight.va_table_low مقترحان في content/facts.d/P015.json من جدول IM القسم 2؛ تحقق منهما ومن مطابقة الجدول لـPOH طائرات NXi.*
- [ ] حدود معامل الحمل في الفئتين وشروط فئة utility (الوزن والحجرة والمقعد الخلفي)، وسرعات {{fact:speed.va_2550}} و{{fact:speed.vno}} و{{fact:speed.vne}} والقوس الأصفر. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية، والشروط الكاملة لفئة utility (ومنها حدود مركز الثقل) من قسم الحدود.*
- [ ] سرعة المناورة لا تحمي من حركات كاملة في أكثر من محور معاً ولا من عكس الحركة الكاملة بسرعة. — *صياغة بكلماتنا لتحذير FAA في PHAK وAFH؛ تحقق من النص الحالي وموضعه في PHAK الفصل 5 أو الفصل 8.*
### P016 — تأثير الأرض (draft)
- [ ] باع جناحي 172 نحو {{fact:dim.c172_span}}. — *الحقيقة dim.c172_span حالتها needs_review (مصدرها ويكيبيديا، وهي تقريبية)؛ تحقق من الباع في IM القسم 1 أو TCDS.*
- [ ] سرعة الاقتراب بالقلّابات الكاملة {{fact:speed.approach_flaps30}} وسرعتا الصعود {{fact:speed.vx_sl}} و{{fact:speed.vy_sl}}. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية بنظام G1000 NXi.*
- [ ] عند الخروج من التأثير الأرضي تميل الطائرة إلى رفع أنفها قليلاً، وقراءة السرعة والارتفاع قد تكون أقل داخل التأثير الأرضي ثم ترتفع عند الخروج منه. — *منسوبة إلى PHAK الفصل 5؛ تحقق من النص الحالي في FAA-H-8083-25C، والأثر الفعلي على أجهزة 172S غير مقيس هنا.*
### P017 — الوعي بالدوران اللولبي (draft)
- [ ] منطق الاستعادة العام: الخانق إلى الحد الأدنى، والجنيحان في الوسط، ودواسة كاملة عكس الدوران، والمقود إلى ما بعد الوسط بحزم، ثم الدواسات إلى الوسط عند توقف الدوران، ثم الخروج اللطيف. — *ملخّص بكلماتنا لما في AFH (FAA-H-8083-3C) الفصل 5؛ طابقه مع النص الحالي ومع إجراء POH لطائرة 172S بعينها.*
- [ ] الكرة قد تشير إلى أي جهة في الدوران اللولبي حسب موقع الجهاز، والطائرة الرمزية أو إبرة الانعطاف تدل على الجهة. — *منسوبة إلى AFH الفصل 5؛ تحقق من الصياغة.*
- [ ] مؤشر معدل الانعطاف يظهر أعلى مؤشر الوضع الأفقي في شاشة الطيران الرئيسية، ويمكن الاستعانة به لتحديد جهة الدوران. — *وصف عام لشاشة G1000 NXi-style؛ لا نعرف سلوك AHRS والشاشة في دوران لولبي متطور. تحقق من دليل الطيار وPOH.*
- [ ] مهمة الوعي بالدوران اللولبي في ACS (Area VII, Task D) تركز على المعرفة وإدارة المخاطر. — *تحقق من عناصر المهمة في FAA-S-ACS-6C ومن تاريخ نفاذه، ومن متطلبات سلطة الطيران المحلية.*
### P018 — الهيكل والأبواب والمقاعد والأحزمة (draft)
- [ ] النوافذ يمكن فتحها في الطيران حتى {{fact:speed.windows_open_max}}، وحدود منطقتي الأمتعة {{fact:bag.area1_max}} و{{fact:bag.area2_max}} ومجموعهما {{fact:bag.total_max}}. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية.*
- [ ] عند انفتاح باب في الطيران يوصي AFH بأن يطير الطيار الطائرة أولاً ولا يفك حزامه، والأسلم غالباً الهبوط وإغلاقه على الأرض. — *ملخّص بكلماتنا لما في AFH (FAA-H-8083-3C) الفصل 18؛ تحقق من النص وموضعه، ومن إجراء POH لطائرة 172S.*
- [ ] لكل مقعد في 172S حزام أمان حول الحوض وحزام كتف، وفي بعض الطائرات أحزمة قابلة للنفخ؛ ولوائح FAA تطلب أحزمة الكتف في كل المقاعد للطائرات الصغيرة المصنوعة بعد تاريخ تحدده اللائحة، ومنها كل 172S. — *تحقق في eCFR: 14 CFR 91.205(b)(16) مكتوبة من الذاكرة، بما فيها التاريخ وشروط الفئة وعدد المقاعد (لم تُكتب في الدرس لأنها ليست في content/facts). وتحقق من ترتيب الأحزمة ونوعها في IM القسم 7 وPOH طائرتك؛ وأنظمة السلطة المحلية قد تختلف.*
- [ ] المطلوب إحاطة الركاب بربط الأحزمة وفكها قبل التشغيل. — *متطلب الإحاطة في لوائح FAA (14 CFR 91.107) مكتوب من الذاكرة: تحقق في eCFR، وأنظمة السلطة المحلية قد تختلف.*
- [ ] نشرة سلطة الطيران الأسترالية تتناول فحص قفل سكة المقعد قبل الطيران وصيانة السكك وحالة التعديلات. — *مصدر CASA-SEAT حالته prior_research (تحقق أن الرابط حي)؛ طابق الوصف مع نص النشرة، ولم تُذكر أي تفاصيل تعديل محددة.*
- [ ] الأثر الداكن حول المسمار البرشامي قد يدل على حركة في الوصلة. — *معلومة عامة من كتب الصيانة؛ لم تُربط بفصل محدد في AFH. تحقق قبل النشر أو أحِلها إلى الدرس الهندسي المناسب.*
### P019 — المحرك وأدوات التحكم: الخانق والخليط (draft)
- [ ] الدورات الثابتة بالخانق الكامل {{fact:engine.static_rpm}}، والخط الأحمر {{fact:engine.tach_redline}}، ونقص القدرة مع الهواء البديل نحو {{fact:induction.alt_air_power_loss}}. — *من IM إصدار 2004 وCAP172S؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية.*
- [ ] منطق الإفقار بمؤشر حرارة العادم: الإفقار حتى القمة ثم الإغناء بالقدر الذي يحدده POH، وقد يطلب POH الإفقار قبل الإقلاع حين يرتفع الارتفاع الكثافي. — *ملخّص عام من PHAK الفصل 7 وIM القسم 4 بلا أرقام؛ طابقه مع إجراء الإفقار في POH الحالي.*
- [ ] باب الهواء البديل في صندوق الهواء ينفتح بفعل الشفط حين ينسد المرشح، فيدخل هواء من داخل غطاء المحرك. — *من وصف IM القسم 7 بكلماتنا؛ تحقق من آلية فتح الباب في طائرات 172S الحالية.*
- [ ] 172N/P الأقدم محركها بكاربوريتر ولها إجراءات تسخين الكاربوريتر في POH الخاص بها. — *كل ادعاء عن 172N/P needs_review حسب دليل الأسلوب؛ تحقق من POH الطرازين.*
- [ ] الخانق ذراع أسود بحلقة احتكاك، والخليط ذراع أحمر من نوع التحكم الدقيق (Vernier): زر القفل للحركة الكبيرة السريعة، والتعديل الدقيق في الإفقار بتدوير المقبض؛ وسحب الخليط كاملاً هو الطريقة العادية لإيقاف المحرك. — *من الملحق D (throttle وmixture) ووصف IM القسم 7 بكلماتنا؛ تحقق من الألوان والأشكال وطريقة عمل زر القفل والتدوير في الطائرة الفعلية وPOH.*
### P020 — نظام الوقود (draft)
- [ ] كميات الوقود: {{fact:fuel.per_tank}} لكل خزان منها {{fact:fuel.usable_per_tank}} قابلة للاستعمال، والمجموع {{fact:fuel.total}}، والقابل للاستعمال {{fact:fuel.usable}}، وغير القابل {{fact:fuel.unusable}}، والتعبئة المخفضة {{fact:fuel.reduced_usable_per_tank}} لكل خزان. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية ولطائرتك بعينها.*
- [ ] ترتيب مسار الوقود: المنتقي، ثم الخزان الاحتياطي، ثم المضخة الإضافية، ثم صمام القطع، ثم المصفاة، ثم مضخة المحرك ووحدة الوقود والهواء وصمام التوزيع والفوهات؛ وخط التهوية تحت الجناح الأيسر بصمام عدم رجوع. — *من وصف IM القسم 7 والمخطط fuel_system_172s بكلماتنا؛ تحقق من الترتيب ومن تفاصيل التهوية في الطائرة الحالية.*
- [ ] الإقلاع والهبوط على BOTH، والخزان الواحد في الطيران المستوي فقط، وتجنب الانزلاق الطويل مع وقود قليل، واختيار خزان واحد عند الوقوف على أرض مائلة. — *ملخّص بكلماتنا لحدود وملاحظات IM القسمين 2 و7 بلا أرقام؛ تحقق من النص الحالي في POH (ومنه حد كمية الوقود في ملاحظة الانزلاق).*
- [ ] درجة الوقود المعتمدة تشمل 100LL الأزرق، ووقود الطائرات النفاثة شفاف أو مائل إلى الصفرة. — *درجات الوقود غير موجودة في content/facts؛ تحقق من الدرجات المعتمدة في IM القسم 2 أو POH، ومن نشرة SSL28.*
- [ ] ضبط مجمّع الوقود على {{fact:fuel.totalizer_preset_full}} بعد التعبئة الكاملة و{{fact:fuel.totalizer_preset_reduced}} بعد التعبئة حتى العلامة. — *القيمتان من CAP172S؛ تحقق من طريقة الضبط في دليل الطيار لنظام G1000 NXi-style.*
- [ ] تفرض لوائح FAA حداً أدنى لاحتياطي الوقود للطيران بالرؤية. — *تحقق في eCFR من 14 CFR 91.151(a)؛ القيم لم تُكتب في الدرس، وأنظمة سلطة الطيران المدني العراقية قد تختلف.*
- [ ] يذكر AFH أن سوء إدارة الوقود من الأسباب المتكررة لتوقف المحركات. — *منسوبة إلى AFH الفصل 18؛ تحقق من الصياغة وموضعها.*
- [ ] نفاد الوقود وانقطاعه وتلوّثه (الماء والرواسب) ثلاث فئات منفصلة. — *تصنيف FAA/NTSB كما ذكره تدقيق الدفعة 12؛ تحقق من التعريفات وموضعها في AFH الفصل 18 أو PHAK الفصل 7.*
### P021 — حدود نظام الزيت (draft)
- [ ] كميات الزيت وحدوده: سعة الحوض {{fact:oil.sump}} والكلية {{fact:oil.total}} وأدنى كمية للتشغيل {{fact:oil.min_operate}}، والضغط {{fact:oil.press_min}} و{{fact:oil.press_normal}} و{{fact:oil.press_max}}، والحرارة {{fact:oil.temp_max_f}}. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية (needs_review_seed: مطابقة حدود IM 2004 لطائرات NXi).*
- [ ] مسار الزيت: مصفاة الشفط ثم المضخة، ومرور الزيت بالمرشح كامل التدفق وبالمبرّد مع صمام تجاوز حراري، وصمام لتنظيم الضغط. — *وصف عام من PHAK الفصل 7 وكتالوج القطع بكلماتنا؛ لم يُتحقق من ترتيب المرشح والمبرّد في IO-360-L2A ولا من آلية صمام التجاوز.*
- [ ] الوصول إلى مقياس الزيت من باب صغير في غطاء المحرك، ويقترح IM مستوى أقل من الحد الأعلى للرحلات القصيرة لتقليل خروج الزيت من أنبوب التنفس. — *من وصف IM القسمين 7 و8 بكلماتنا والأرقام محذوفة عمداً؛ تحقق من موضع الباب ومن النص الحالي في POH.*
- [ ] الضغط القريب من الحد الأدنى قد يظهر في الدوران البطيء مع زيت ساخن، والضغط المرتفع مع زيت بارد بعد التشغيل. — *تفسير عام لا يذكره IM نصاً؛ تحقق من ملاحظات حدود الضغط في القسم 2 من POH الحالي.*
- [ ] منطق القراءات غير الطبيعية: انخفاض الضغط مع حرارة طبيعية قد يعني عطل المؤشر أو صمام الضغط، وانخفاضه مع ارتفاع الحرارة يرجّح فقد الزيت وقرب توقف المحرك. — *ملخّص بكلماتنا لمنطق الإجراءات الموسّعة في أدلة طائرات 172؛ طابقه مع القسم 3 من POH الحالي قبل النشر.*
- [ ] أسباب ارتفاع حرارة الزيت كما يذكرها PHAK وعلاجها بسرعة أعلى وقدرة أقل وخليط أغنى. — *منسوبة إلى PHAK الفصل 7؛ تحقق من الصياغة وموضعها في الطبعة FAA-H-8083-25C.*
- [ ] حماية الأسطح المعدنية من الصدأ وظيفة للزيت يذكرها كتيّب المحركات لفنيي الصيانة (PP)، لا PHAK. — *PHAK الفصل 7 لا يذكر الحماية من الصدأ ضمن وظائف الزيت (تقرير التدقيق batch-13)؛ نُقلت إلى PP، ورقم الفصل (Chapter 6, Lubrication and Cooling Systems) من الذاكرة: تحقق منه في FAA-H-8083-32B.*
### P022 — نظام الإشعال وفحص المغانيط (draft)
- [ ] صار نظام إشعال إلكتروني مزدوج قياسياً في طائرات Skyhawk الجديدة منذ {{fact:eis.skyhawk_standard_year}}، ثم في بقية طائرات Cessna المكبسية الجديدة منذ {{fact:eis.standard_year}}، وقد يختلف فيه مصدر الطاقة وشكل المفتاح وطريقة الفحص. — *الحقيقة eis.standard_year بحالة prior_research (AVWEB-EIS)؛ وتفاصيل النظام في 172 (مصدر الطاقة، المفتاح، فحص ما قبل الإقلاع) لم يُتحقق منها في TXTEIS ولا في POH طائرة مسلَّمة.*
- [ ] منطق فحص المغانيط وتفسير نتائجه: الهبوط الصغير المتقارب طبيعي؛ غياب الهبوط في موقع واحد قد يعني سلكاً أرضياً مقطوعاً للمغناطيس الآخر أو خللاً في التوقيت، وغيابه على R وL معاً يعني أن المفتاح لا يطفئ أياً منهما (سلكان مقطوعان أو عطل في المفتاح) أو أن التوقيت متقدم؛ والهبوط الكبير قد يعني شمعة متسخة، وقد يسمح POH بمحاولة تنظيفها. — *ملخّص بكلماتنا من PHAK الفصل 7 وAFH الفصل 2 وIM القسم 4 (التوقيت المتقدم سبباً لغياب الهبوط)؛ الدورات والحدود محذوفة عمداً. طابق الخطوات وطريقة التنظيف مع قائمة POH الحالية.*
- [ ] تشخيص خشونة المحرك في الطيران بتبديل المفتاح بين L وR، وتجربة قدرة أخرى وخليط أغنى، ثم الطيران على المغناطيس السليم إلى أقرب مطار. — *ملخّص بكلماتنا لمنطق الإجراءات الموسّعة في IM القسم 3؛ تحقق من النص الحالي في POH.*
- [ ] تحذير PHAK: إن انقطع السلك الأرضي فقد يدور المحرك ويشتغل إن حُرّكت المروحة والمفتاح على OFF. — *منسوب إلى PHAK الفصل 7؛ تحقق من الصياغة وموضعها في الطبعة FAA-H-8083-25C.*
- [ ] مفتاح الإشعال في اللوحة السفلى على يسار الطيار، يُدار بمفتاح معدني، ويعود بنابض من START إلى BOTH. — *من IM القسم 7 ومن ملف القمرة؛ شكل المفتاح ومواقعه في الطائرات ذات الإشعال الإلكتروني needs_review حسب حزمة الكاتب.*
### P023 — النظام الكهربائي (draft)
- [ ] قيم النظام الكهربائي: {{fact:elec.system}} والمولد {{fact:elec.alternator}} والبطارية {{fact:elec.battery}} وتنبيه الجهد المنخفض تحت {{fact:elec.low_volts}}. — *من IM إصدار 2004 للوحة التناظرية؛ عتبة تنبيه LOW VOLTS في طائرات NXi ومطابقة القيم الأخرى لـPOH الحالي لم يُتحقق منها.*
- [ ] بنية النواقل في 172S NXi: ناقل رئيسي وناقل أساسي وناقلا إلكترونيات، والناقل الأساسي يغذي شاشة الطيران الرئيسية. — *من ملف القمرة وCAP172S؛ لم تُطابَق مع مخطط النظام الكهربائي في POH طائرة NXi، والتوزيع يختلف حسب التجهيز.*
- [ ] وحدة تحكم المولد تنظم الجهد وتفصل المولد عند الجهد الزائد. — *وصف عام لوظيفة وحدة التحكم من PHAK الفصل 7 وكتالوج القطع؛ تحقق من سلوكها في 172S من IM القسم 7.*
- [ ] منطق تعطل المولد: فحص القواطع والمفتاح، وإطفاء نصف ALT ثم تشغيله مرة واحدة، ثم تخفيف الأحمال والهبوط في أقرب مطار مناسب؛ وعدم دفع القاطع الذي فصل مرتين. — *ملخّص بكلماتنا لمنطق قوائم POH؛ طابقه مع إجراء LOW VOLTS وسياسة إعادة القواطع في القسم 3 من POH طائرة NXi.*
- [ ] بطارية GI 275 الداخلية تكفيه {{fact:elec.gi275_batt_min}} على الأقل في الطائرات المسلَّمة بعد {{fact:cockpit.gi275_after}}. — *حزمة الكاتب: وظائف GI 275 وحجمه في تركيب 172 needs_review؛ المؤكد فقط استبداله للأجهزة الميكانيكية وبطاريته.*
- [ ] يذكر PHAK أن المولد المتناوب يعطي تياراً كافياً حتى في الدورات المنخفضة بخلاف مولّد التيار المستمر. — *منسوب إلى PHAK الفصل 7؛ تحقق من الصياغة وموضعها في الطبعة FAA-H-8083-25C.*
### P024 — نظام البيتو والضغط الساكن (draft)
- [ ] مواقع المكونات في 172S: أنبوب بيتو تحت الجناح الأيسر وفيه فتحة تصريف، وفتحة الضغط الساكن على الجانب الأيسر من مقدمة الجسم، ومقبض المصدر البديل في اللوحة السفلى. — *من IM القسم 7 وملف القمرة بكلماتنا؛ تحقق من موضع الفتحة الساكنة ووجود فتحة التصريف في أنبوب 172S الحالي.*
- [ ] الأجهزة الاحتياطية تتصل عادةً بمصادر البيتو والضغط الساكن نفسها، فقد تخطئ مع الشاشة عند الانسداد. — *استنتاج عام؛ لم يُتحقق من توصيل الأجهزة الاحتياطية وGI 275 في POH طائرة NXi.*
- [ ] قاطع تسخين البيتو {{fact:cb.pitot_heat}}، وفحص التسخين قبل الطيران بتشغيله لفترة قصيرة والإحساس بحرارة الأنبوب. — *القيمة من IM إصدار 2004؛ تحقق منها ومن خطوة الفحص في قائمة POH الحالية.*
- [ ] آثار الانسداد: بيتو مع تصريف مفتوح تنخفض السرعة حتى الصفر؛ بيتو وتصريف معاً يتصرف المؤشر كمقياس ارتفاع؛ الفتحة الساكنة يتجمد الارتفاع ويبقى مؤشر السرعة العمودية على الصفر وتخطئ السرعة. — *ملخّص بكلماتنا من PHAK الفصل 8؛ تحقق من الصياغة في الطبعة FAA-H-8083-25C.*
- [ ] قد لا تُظهر الشاشة الإلكترونية علامة X حمراء عند الانسداد لأن الحاسوب يحسب من ضغوط خاطئة. — *سلوك عام لحواسيب بيانات الهواء؛ تحقق من CRG ومن ملحق POH.*
- [ ] المصدر البديل يعطي ارتفاعاً وسرعة أعلى قليلاً، ويحدد POH ضبط التهوية والنوافذ، وجداول التصحيح في القسم 5؛ و172S غير معتمدة للطيران في التجمد المعروف. — *من PHAK الفصل 8 وIM القسمين 2 و5 بكلماتنا؛ تحقق من النص الحالي في POH.*
### P025 — منبه الانهيار والقلابات (draft)
- [ ] منبه الانهيار في 172S هوائي: فتحة في الحافة الأمامية للجناح الأيسر متصلة بصفّارة، ويُفحص بوضع منديل على الفتحة وسحب الهواء بلطف. — *من وصف IM القسمين 4 و7 بكلماتنا؛ تحقق من النص الحالي في POH. نوع المنبه في 172N/P لم يُذكر في الدرس (فروق 172N/P needs_review).*
- [ ] يبدأ صفير المنبه قبل الانهيار بهامش صغير من السرعة يذكره IM. — *القيمة في IM القسم 7 غير موجودة في content/facts فحُذفت؛ تحقق منها قبل إضافتها كحقيقة.*
- [ ] مواضع القلابات وحدودها وسرعات الاقتراب وتسلسل إعادة المحاولة ({{fact:flaps.settings}}، {{fact:speed.vfe_10}}، {{fact:speed.vfe_10_30}}، {{fact:speed.approach_noflap}}، {{fact:speed.approach_flaps30}}، {{fact:speed.balked_landing}})، وقاطع القلابات {{fact:cb.flaps}}. — *من IM إصدار 2004؛ مطابقة سرعات وحدود IM 2004 لـPOH طائرات NXi الحالية needs_review.*
- [ ] في 172S تميل المقدمة عادة إلى الارتفاع حين تُبسط القلابات. — *معرفة تدريبية عامة؛ تحقق منها في AFH أو POH قبل النشر.*
- [ ] المواضع الأولى للقلابات تضيف رفعاً أكثر مما تضيف مقاومة، والأخيرة تضيف مقاومة كثيرة (PHAK). — *إعادة صياغة من PHAK؛ تحقق من الفصل (الكتالوج يقترح PHAK الفصل 7، والقلابات في الفصل 6 حسب ظننا) ومن الصياغة.*
- [ ] ترتيب التعافي من الانهيار: خفض زاوية الهجوم، ثم تسوية الجناحين، ثم القدرة، ثم العودة إلى المسار. — *من AFH الفصل 5 بكلماتنا؛ تحقق من الصياغة الحالية في الطبعة FAA-H-8083-3C.*
### P026 — العجلات والمكابح والتوجيه (draft)
- [ ] حدود التوجيه {{fact:steer.bungee_deg}} و{{fact:steer.diff_brake_deg}}، ومقاسات الإطارات وضغوطها، وضغط دعامة الأنف، ونوع السائل الهيدروليكي. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH ودليل الصيانة الحاليين لطائرات 172S.*
- [ ] تمدد دعامة الأنف في الطيران يعيد العجلة إلى الوسط فلا تديرها الدواسات، ويعود التوجيه حين تنضغط بعد الملامسة. — *وصف عام من IM القسم 7 بكلماتنا؛ تحقق من آلية التمركز وعودة التوجيه في 172S الحالية.*
- [ ] المكابح تعمل من مقعدي الطيار والمساعد، وطريقة تثبيت فرامل الوقوف بالضغط على أعلى الدواستين ثم سحب المقبض وإدارته، وعدم الاعتماد عليها حين تُترك الطائرة طويلاً. — *من IM القسمين 4 و7 وملف القمرة بكلماتنا؛ تحقق من النص الحالي في POH.*
- [ ] حدود الانعطاف عند السحب بقضيب السحب معلّمة على دعامة الأنف، وتجاوزها يتلف أجزاء التوجيه. — *من IM القسم 8 بكلماتنا والقيمة محذوفة؛ تحقق من النص الحالي.*
- [ ] مزايا جهاز الهبوط الثلاثي كما يذكرها PHAK، والتدرج بسرعة إنسان يمشي مسرعاً كما يقترح AFH. — *إعادة صياغة من PHAK الفصل 7 وAFH الفصل 2؛ تحقق من الصياغة وموضعها.*
- [ ] وجود مخمد الاهتزاز ومكانه في العجلة الأمامية. — *القطعة shimmy_damper معلّمة verify في كتالوج القطع (الملحق C).*
### P027 — تدفئة المقصورة وأول أكسيد الكربون (draft)
- [ ] مسار هواء التدفئة: مدخل في مقدمة غطاء المحرك، وأنبوب مرن إلى صمام عند الجدار الناري، ومخارج قرب الأرضية وعند أسفل الزجاج الأمامي، وفتحات هواء خارجي قابلة للتوجيه في السقف. — *Written from general knowledge of the 172S cabin heating, ventilating and defrosting system; compare with IM Section 7 and the POH of the aircraft (outlet locations can differ).*
- [ ] PHAK الفصل 7 يؤكد أهمية فحص أنظمة التدفئة المعتمدة على العادم بانتظام وفائدة كاشف أول أكسيد الكربون. — *Attribution from memory of the PHAK heating-system section; verify the wording and chapter in FAA-H-8083-25C.*
- [ ] قائمة حريق المحرك في الجو تطلب إغلاق مقبضي التدفئة والهواء. — *From memory of the 172S emergency checklist (IM Section 3), which may keep the overhead vents open; check the current POH of the aircraft before publishing.*
- [ ] بعض الطائرات تحمل كاشف أول أكسيد الكربون مركّباً يظهر تنبيهه في القمرة. — *Equipment varies; whether 172S NXi aircraft carry a factory CO detector or annunciation has not been verified.*
- [ ] التفاصيل الطبية: ارتباط أول أكسيد الكربون بالهيموغلوبين أقوى من الأكسجين، واشتداد أثره مع الارتفاع، وبطء تخلص الجسم منه، ووجوده في دم المدخنين. — *Summarized from memory of PHAK Chapter 17 and AIM Chapter 8; check the text and the AIM paragraph number in the current editions.*
- [ ] يمكن فتح النافذة حتى سرعة {{fact:speed.windows_open_max}}. — *Value from IM 2004 (training only); its match with the POH of current NXi aircraft is unverified (needs_review_seed).*
### P028 — أجهزة الضغط: السرعة والارتفاع والصعود (draft)
- [ ] ألوان مؤشر السرعة وقيم سرعة المناورة وحد القلابات في الموضع الأول كما في دليل المعلومات IM 2004. — *Matching of IM 2004 speeds and limits to the POH of current NXi aircraft is unverified (needs_review_seed).*
- [ ] لوائح FAA تنظم ضبط مقياس الارتفاع في 14 CFR 91.121. — *تحقق في eCFR: رقم الفقرة من الذاكرة. وارتفاع الانتقال وإجراءات الضبط في العراق تحددها السلطة المحلية.*
- [ ] الأجهزة الاحتياطية (الميكانيكية وGI 275) تأخذ ضغطها من أنبوب بيتو وفتحة الضغط الساكن أيضاً. — *General pitot-static design; whether the standby instruments share the same pitot and static lines as the air data computer in the 172S NXi installation is not verified (check the POH system description).*
### P029 — الموقف والاتجاه: AHRS والجهاز الاحتياطي (draft)
- [ ] نظام AHRS يستعين ببيانات أخرى مثل السرعة الجوية من حاسوب بيانات الهواء ليصحح أخطاءه. — *General description of G1000-style AHRS aiding; the exact aiding sources (air data, GPS) in the 172S NXi installation are not verified in CRG.*
- [ ] عند التشغيل تظهر علامات X حمراء حتى يكتمل بدء النظام، ولا يبدأ التدرج قبل اختفائها إلا إذا سمح POH. — *Initialization time and whether in-motion alignment is allowed differ by AHRS unit and software; check CRG and the POH G1000 NXi supplement.*
- [ ] طائرات NXi قبل GI 275 تحمل ثلاثة أجهزة احتياطية تقليدية: سرعة وموقف وارتفاع. — *From appendix D and CAP172S; the power source of the standby attitude indicator (vacuum or electric) and the instrument positions are not verified.*
- [ ] وظائف GI 275 المعروضة وحجمه في تركيب 172 تختلف حسب التركيب. — *Author pack: GI 275 functions and size in the 172 installation are needs_review; only the replacement of the mechanical standbys, removal of the vacuum system and the battery endurance are confirmed.*
- [ ] أرقام فصول IFH (الفصل 5) وPHAK (الفصل 17) للمواضيع المذكورة. — *Chapter locations from memory; verify in FAA-H-8083-15B and FAA-H-8083-25C.*
- [ ] في 172S التناظرية مضختا فاكيوم يحركهما المحرك، وتكفي إحداهما عادة لإبقاء الضغط طبيعياً إن تعطلت الأخرى، وتنبيه الفاكيوم يظهر بصيغة L VAC أو VAC R. — *Two pumps from IM 2004 (BRIEF facts_seed) and the L VAC / VAC R annunciator in cockpit.json; the manifold with check valves that lets one pump keep normal suction is not verified. Check IM Section 7.*
### P030 — جولة في شاشة الطيران الرئيسية (draft)
- [ ] وحدة شاشة الطيران الرئيسية من طراز GDU 1050. — *الحقيقة cockpit.pfd_unit بحالة needs_review: التوزيع الدقيق لوحدات PFD/MFD قيد التحقق في CRG.*
- [ ] ألوان شريط السرعة وعلامة أفضل انزلاق تطابق أقواس وسرعات دليل المعلومات IM 2004. — *مطابقة سرعات وحدود IM 2004 لـPOH طائرات NXi الحالية غير متحقق منها (needs_review_seed).*
- [ ] تفاصيل التخطيط الثانوية: ترددات NAV/COM أعلى الشاشة، وحرارة الهواء والمرسل المجيب والوقت في الزوايا السفلية، وTAS تحت شريط السرعة، والعلامات المرجعية عبر TMR/REF، ومؤشر معدل الانعطاف فوق البوصلة، والمقبض الكبير لـBARO والصغير لـCRS، وأسماء المفاتيح الوظيفية. — *وُصفت من المعرفة العامة بنمط G1000 NXi دون إعادة فتح CRG في هذه الجلسة؛ قد تختلف حسب إصدار البرنامج والتجهيزات.*
- [ ] عند تعطل إحدى الشاشتين تنتقل الأخرى تلقائياً عادةً إلى الوضع الاحتياطي. — *سلوك عام لنظام G1000؛ تحقق من CRG وملحق POH للطائرة.*
- [ ] أرقام فصول IFH المذكورة في المصادر (الفصل 5، والفصل 6 القسم الثاني). — *من الذاكرة؛ تحقق من طبعة FAA-H-8083-15B ومن الرابط قبل النشر.*
### P031 — الشاشة متعددة الوظائف وعرض المحرك (draft)
- [ ] وحدة الشاشة متعددة الوظائف من طراز {{fact:cockpit.mfd_unit}}. — *Fact cockpit.mfd_unit is needs_review: the PFD/MFD unit split in the 172 is not verified.*
- [ ] أسماء مجموعات الصفحات وموضع مؤشرها، ومفتاح المحرك وصفحتا الإفقار والنظام، والضغط المطوّل على CLR. — *Written from general G1000-style knowledge without reopening CRG/NXI-PG; names and positions can differ with the software version of the 172 NXi.*
- [ ] حدود الدورات وضغط الزيت وحرارته كما في دليل المعلومات IM 2004. — *Matching of IM 2004 limits to the POH of current NXi aircraft is unverified (needs_review_seed).*
- [ ] موقع الشاشة متعددة الوظائف في IFH الفصل 5. — *Chapter location from memory; verify in FAA-H-8083-15B.*
### P032 — لوحة الصوت والراديو والمرسل المجيب (draft)
- [ ] لوحة الصوت من طراز GMA 1347. — *الحقيقة cockpit.audio_panel من NXi Pilot's Guide Rev A وSMM 2022؛ الطائرات الأحدث قد تحمل GMA 1360 (needs_review_seed).*
- [ ] شكل لوحة الصوت يختلف في الطائرات المسلَّمة من نحو 2018. — *الحقيقة audio.newer_style_approx تقريبية في CAP172S، ولم يُحدَّد ما الذي تغيّر بالضبط ولا الطراز الجديد.*
- [ ] تفاصيل التشغيل: الإرسال على جهاز واحد، والاستماع لعدة أجهزة، وسماعة المقصورة، ومربع الضبط الملوّن، ونقل المربع بضغط الحلقة الصغيرة، والضغط المطوّل على مفتاح التبديل لتردد الطوارئ في الجهاز الأول، وإيقاف كاتم الضجيج بضغط مقبض الصوت، وسماع رمز المحطة بضغط NAV VOL. — *مكتوبة بكلماتنا من المعرفة العامة بنمط G1000 NXi ومن أوصاف نقاط القمرة؛ طابقها مع CRG وNXi Pilot's Guide لإصدار البرنامج المركّب.*
- [ ] أوضاع المرسل المجيب (STBY وON وALT ووضع أرضي تلقائي في بعض التجهيزات) ومفاتيح XPDR وCODE وIDENT، وارتباطه بـADS-B في طائرات كثيرة. — *طراز المرسل المجيب وقدرة ADS-B تختلف حسب التجهيز؛ تحقق من CRG وPOH الطائرة.*
- [ ] تطلب AIM تشغيل المرسل المجيب بوضع يرسل الارتفاع قبل التحرك على أرض المطار ما لم تطلب المراقبة غير ذلك. — *من الذاكرة (AIM 4-1-20)؛ تحقق من النص الحالي، ومن تعليمات سلطة الطيران المدني العراقية.*
- [ ] الرموز الخاصة (الطيران بالرؤية دون رمز، والطوارئ، وفقد الاتصال، والتدخل غير المشروع) لم تُكتب بأرقامها. — *الأرقام غير موجودة في content/facts؛ أضفها حقائق بمصدر AIM (الفصل 4 القسم 1 والفصل 6) قبل عرضها في الدرس.*
- [ ] ملخص إجراء فقد الاتصال: رمز فقد الاتصال، والبقاء في الظروف الجوية للطيران بالرؤية، والهبوط حين يكون ذلك عملياً (As soon as practicable)، ومراقبة إشارات الضوء. — *ملخص من الذاكرة لـAIM الفصل 6 القسم 4 وفقرة إشارات الضوء في الفصل 4؛ تحقق من النص الحالي ومن تعليمات السلطة المحلية.*
- [ ] في نمط G1000 NXi يتوقف الإرسال وحده بعد مدة من بقاء مفتاح الإرسال مضغوطاً، وتظهر رسالة تنبيه ويومض مفتاح الميكروفون في لوحة الصوت. — *من الذاكرة (NXi Pilot's Guide / CRG، «stuck microphone»)؛ المدة بالثواني غير مضافة كحقيقة (batch-14).*
### P033 — تخطيط الرحلة والتوجه المباشر (draft)
- [ ] تسلسل إدخال الخطة: FPL، ثم المقبض الصغير في FMS لإظهار المؤشر، والمقبض الصغير للحرف والكبير للخانة، وENT للتأكيد، وCLR مع التأكيد للحذف. — *مكتوب بكلماتنا من المعرفة العامة بنمط G1000 NXi ومن أوصاف نقاط القمرة؛ طابقه مع CRG وNXi Pilot's Guide لإصدار البرنامج المركّب.*
- [ ] التوجه المباشر: المعرّف المقترح، وENT مرتين للتفعيل، وبقاء النقاط بعد النقطة المختارة إذا كانت من الخطة، والتوجه من قائمة Nearest. — *سلوك عام لنمط G1000 NXi لم يُطابَق مع CRG في هذه الجلسة؛ سلوك النظام بعد التوجه إلى نقطة خارج الخطة لم يُذكر عمداً.*
- [ ] عرض صفحة قاعدة البيانات عند التشغيل ومراجعة تواريخها قبل ENT. — *من قائمة CAPCL ووصف نقطة القمرة ent؛ متطلبات صلاحية القاعدة للطيران بالرؤية والأجهزة تختلف، فارجع إلى AIM والسلطة المحلية.*
- [ ] أرقام الفصول: PHAK الفصل 16 للملاحة، وIFH الفصل 9 لأنظمة الملاحة، وAIM الفصل 1 القسم 1 لـGPS. — *من الذاكرة؛ تحقق من طبعتي FAA-H-8083-25C وFAA-H-8083-15B ومن AIM الحالي.*
- [ ] الطيار الآلي في نمط NAV يتبع مصدر الملاحة المختار على مؤشر انحراف المسار. — *سلوك عام لنمط GFC 700؛ تحقق من CRG وملحق الطيار الآلي في POH.*
### P034 — الطيار الآلي ونظام الحماية ESP (draft)
- [ ] نظام ESP متاح في 172S منذ 2019 أو 2020. — *الحقيقة esp.introduced بحالة needs_review في CAP172S؛ السنة الدقيقة وهل هو قياسي أم اختياري لم يُتحقق منهما.*
- [ ] سلوك ESP: يعمل والطيار الآلي مفصول، ويضع قوة خفيفة يمكن التغلب عليها نحو حدود معقولة للميلان ووضع المقدمة والسرعة، وحماية السرعة المنخفضة تدفع المقدمة إلى الأسفل، ويمكن إيقافه من الإعدادات. — *الحد esp.low_speed_protection من CAP172S، أما بقية الوصف فعامة لنمط ESP في G1000 ولم تُطابَق مع CRG وملحق POH لطائرة 172؛ لم تُذكر حدود الميلان والسرعة العالية بأرقامها.*
- [ ] مفاتيح AP وFD وHDG وNAV وAPR وALT وVS وFLC وVNV وNOSE UP وNOSE DN على إطار الشاشة متعددة الوظائف. — *مواقع مفاتيح GFC 700 على الإطار needs_review حسب الملحق D ووصف نقطة القمرة afcs_keys.*
- [ ] الطيار الآلي في 172 يحرّك الجنيحين ودفة الارتفاع مع تريم آلي، ولا تحكم آلي بالقدرة. — *عدد المحاور والمحركات في تركيب 172 لم يُتحقق منه في CRG أو POH (غياب مخمّد الانعراج مثلاً).*
- [ ] تشغيل الطيار الآلي دون نمط يبدأ بنمطين أساسيين يثبّتان وضع المقدمة والميلان تقريباً، والأخضر للنشط والأبيض للمسلّح، وALTS لالتقاط الارتفاع المختار. — *سلوك عام لنمط GFC 700 مكتوب من المعرفة العامة؛ طابقه مع CRG.*
- [ ] وظائف أزرار عجلة التحكم (الفصل مع نغمة، وإيقاف التريم بالضغط المستمر، وCWS) وسلوك زر GA مع الطيار الآلي في 172. — *وصف نقطتي القمرة ap_trim_disconnect وga_button يحمل needs_review؛ لم يُطابَق مع POH طائرة NXi.*
- [ ] أرقام الفصول: PHAK الفصل 2 لإدارة الأتمتة، وIFH الفصل 5 لمرشد الطيران والطيار الآلي. — *من الذاكرة؛ تحقق من طبعتي FAA-H-8083-25C وFAA-H-8083-15B.*
### P035 — عروض تجنب المخاطر (draft)
- [ ] معاني ألوان التضاريس (الأحمر عند ارتفاع الطائرة أو فوقه أو قريباً منه، والأصفر أدنى بقليل) ووجود TAWS أو الرؤية الاصطناعية في 172S بنمط NXi. — *حدود الألوان الرقمية لم تُذكر عمداً، وTAWS والرؤية الاصطناعية قد تكون اختيارية؛ طابق مع CRG وملحقات POH.*
- [ ] رموز الحركة الجوية (عادي وممتلئ وأصفر للتنبيه)، وفرق الارتفاع بمئات الأقدام مع الإشارة والسهم، والتنبيه الصوتي. — *وصف عام لنمط G1000 من المعرفة العامة؛ يعتمد على مستقبل ADS-B المركّب؛ تحقق من CRG.*
- [ ] مصادر البيانات: مستقبل ADS-B إن كان مركّباً، وTIS-B وFIS-B الأرضيتان، وخدمة اشتراك بالأقمار الصناعية للطقس حسب التجهيز. — *التجهيز يختلف من طائرة لأخرى ولم يُتحقق من التجهيز القياسي لطائرة 172S NXi.*
- [ ] TIS-B وFIS-B قد لا تتوفران خارج الولايات المتحدة. — *حكم عام؛ تحقق مما تقدمه سلطة الطيران المدني العراقية وسلطات المنطقة.*
- [ ] تقول AIM إن معلومات الحركة لا تعفي من الرؤية والتجنب، وتوصي بالابتعاد عن العواصف الرعدية بمسافة كبيرة، وتشرح تأخر صورة الرادار عبر وصلة البيانات. — *من الذاكرة؛ أرقام الفقرات والمسافات الموصى بها لم تُذكر عمداً؛ تحقق من AIM الفصل 4 القسم 5 والفصل 7 القسم 1.*
- [ ] IFH الفصل 5 يشرح أنظمة التضاريس والحركة المتقدمة. — *رقم الفصل من الذاكرة؛ تحقق من طبعة FAA-H-8083-15B.*
### P036 — التشغيل غير الطبيعي والتنبيهات (draft)
- [ ] مستويات التنبيه وألوانها وأصواتها (تحذير أحمر بصوت متكرر، وتنبيه احترازي أصفر بنغمة واحدة، وإشعار محايد) وموضع مربع التنبيهات قرب شريط الارتفاع ونافذة التنبيهات والمفتاح الوظيفي الذي يومض. — *وصف عام لنمط G1000 من المعرفة العامة؛ طابقه مع CRG.*
- [ ] أمثلة التنبيهات في 172S: تحذير الجهد المنخفض تحت {{fact:elec.low_volts}}، وتحذير ضغط الزيت تحت {{fact:oil.press_min}}، وتنبيهات انخفاض الوقود والبطارية الاحتياطية وانخفاض الفاكيوم. — *حدّا elec.low_volts وoil.press_min من IM 2004 للوحة التناظرية ولم يُطابَقا مع قائمة تنبيهات POH طائرة NXi؛ نصوص التنبيهات ومستوياتها قيد التحقق.*
- [ ] ربط علامة X بمصادرها: حاسوب بيانات الهواء للسرعة والارتفاع والسرعة العمودية وحرارة الهواء، وAHRS للموقف والاتجاه مع احتمال فصل الطيار الآلي، ووحدة بيانات المحرك لشريط المحرك، ورسائل الملاحة لفقد GPS. — *سلوك عام لنمط G1000 من المعرفة العامة ومن PHAK الفصل 8؛ فصل الطيار الآلي عند فقد AHRS لم يُطابَق مع CRG.*
- [ ] الانتقال التلقائي إلى الوضع الاحتياطي عند تعطل شاشة، وفقد بعض الصفحات فيه. — *سلوك عام لنمط G1000؛ تحقق من CRG وملحق POH.*
- [ ] يستعمل المدربون والفاحصون دليلاً إرشادياً لنمط NXi في اختبار فهم الأعطال، وتعلن الشركة الصانعة تحديثات للوحة والأنظمة. — *مصدرا DPE-NXi وTXT26 مذكوران في الكتالوج ولم يُقرأ محتواهما في هذه الجلسة، ورابطاهما prior_research؛ لم يُنسب إليهما أي تفصيل.*
- [ ] IFH الفصل 11 يتناول أعطال الشاشات الإلكترونية في عمليات الطوارئ. — *رقم الفصل من الذاكرة؛ تحقق من طبعة FAA-H-8083-15B.*
### P037 — حدود الوزن والفئات (draft)
- [ ] سرعة المناورة {{fact:speed.va_1900}} عند {{fact:weight.va_table_low}}. — *الحقيقة weight.va_table_low بحالة needs_review (الوزن المقابل في جدول سرعة المناورة في IM Section 2).*
- [ ] الأوزان ومعاملات الحمل وحدود الأمتعة والسرعات في الدرس. — *من IM 2004 للتدريب؛ مطابقتها لـPOH طائرات NXi الحالية لم يُتحقق منها (needs_review_seed).*
- [ ] الوزن الفارغ الأساسي يشمل الوقود غير القابل للاستعمال والزيت والسوائل حسب طريقة التسجيل. — *PHAK الفصل 10 يفرّق بين طرق التسجيل القديمة والحديثة في شمول الزيت؛ تحقق من سجل الوزن والاتزان للطائرة ومن IM Section 6.*
- [ ] اعتُمدت 172S في الفئتين العادية والمنفعة، وشروط فئة المنفعة كما ذُكرت. — *من IM Section 2 والحقيقة weight.utility_takeoff؛ أساس الاعتماد (CAR 3 أو Part 23) لم يُذكر عمداً؛ تحقق من مدى مركز الثقل لفئة المنفعة في POH وفي TCDS 3A12 (لم يُذكر رقمه عمداً).*
### P038 — حساب الوزن والاتزان (draft)
- [ ] نقطة الإسناد في 172S عند الجدار الناري، فبعض البنود أمامها لها أذرع سالبة. — *نقطة الإسناد من قيم TCDS 3A12 التي تبدأ needs_review؛ تحقق من IM Section 6 ومن TCDS (لم يُذكر أي ذراع بالأرقام).*
- [ ] شكل مخطط التحميل (خط لكل بند والعزم المختصر) والغلاف بمنطقة خاصة لفئة المنفعة في دليل 172S. — *وصف عام لمخططات Cessna وPHAK الفصل 10؛ طابقه مع IM Section 6 وPOH طائرة NXi.*
- [ ] يُحوَّل الوقود إلى وزن بالكثافة القياسية في الدليل. — *قيمة وزن الغالون غير موجودة في content/facts؛ أضفها حقيقة بمصدر PHAK الفصل 10 أو IM قبل أي مثال رقمي.*
### P039 — تأثيرات موقع مركز الثقل (draft)
- [ ] تحميل المقاعد الخلفية والأمتعة قبل الأمامية قد يُنزل ذيل 172 إلى الأرض. — *نصيحة عامة للطائرات ذات العجلة الأمامية؛ لم تُطابَق مع IM أو POH لطائرة 172S.*
- [ ] حد المنطقة 2 وقيم الحدود الأخرى من IM 2004. — *مطابقة حدود IM 2004 لـPOH طائرات NXi الحالية لم يُتحقق منها (needs_review_seed).*
- [ ] إرشاد اختلاف الوقود بين الخزانين: البقاء على BOTH واتباع POH عند استعمال خزان واحد. — *ملخص عام؛ إجراء موازنة الوقود في POH طائرة NXi لم يُراجَع في هذه الجلسة.*
### P040 — الارتفاع الكثافي (draft)
- [ ] جداول أداء 172S في القسم 5 تُدخل بالارتفاع الضغطي والحرارة. — *من المعرفة العامة بجداول Cessna؛ طابقه مع IM Section 5 وPOH طائرة NXi.*
- [ ] يطلب دليل 172S عند الإقلاع من مطار مرتفع ضبط الخليط لأعلى دورات بالخانق كاملاً قبل الإقلاع. — *ملخص بكلماتنا لإجراء IM Section 4؛ حد ارتفاع المطار الذي يبدأ عنده الإجراء لم يُذكر لأنه غير موجود في content/facts.*
- [ ] قيم الجو القياسي (الضغط والحرارة ومعدل نقصهما) لم تُذكر بالأرقام. — *غير موجودة في content/facts؛ أضفها حقائق بمصدر PHAK الفصل 4 قبل أي مثال رقمي.*
- [ ] سرعتا الصعود عند سطح البحر وفي الارتفاع الأعلى من IM 2004. — *مطابقة سرعات IM 2004 لـPOH طائرات NXi الحالية لم يُتحقق منها (needs_review_seed).*
### P041 — أداء الإقلاع (draft)
- [ ] شروط جدول الإقلاع في دليل 172S: القلابات على {{fact:flaps.setting_10}} للإقلاع القصير، وكامل القدرة قبل تحرير الفرامل، ومدرج معبّد مستوٍ جاف بلا ريح، وملاحظات تصحيح للريح والعشب. — *ملخص بكلماتنا من الذاكرة لجدول IM Section 5؛ نسب التصحيح وسرعة الإقلاع لم تُذكر لأنها غير موجودة في content/facts.*
- [ ] مراجعة الدورات بكامل الخانق ضمن المدى الثابت قبل تحرير الفرامل في الإقلاع القصير. — *المدى engine.static_rpm من IM لفحص المحرك ثابتاً؛ ربطه بخطوة الإقلاع القصير اجتهاد تعليمي، فطابقه مع قائمة IM Section 4.*
- [ ] تسلسل الإقلاع القصير: الصعود بسرعة تجاوز العائق ثم التسارع إلى سرعة أفضل معدل صعود ورفع القلابات تدريجياً. — *ملخص لإجراء IM Section 4 وAFH؛ سرعة رفع القلابات غير موجودة في content/facts، وكل السرعات من IM 2004 وتطابقها مع POH طائرات NXi غير متحقق (needs_review_seed).*
- [ ] رقم فصل AFH للإقلاع (الفصل 6 في FAA-H-8083-3C). — *من الذاكرة؛ تحقق من فهرس الطبعة 3C.*
- [ ] سرعة تجاوز العائق في جدول الإقلاع القصير تنخفض مع الوزن؛ القيمة المستعملة هنا للوزن الأقصى. — *IM Section 5 فيه جداول لعدة أوزان؛ السرعات لكل وزن غير مضافة كحقائق، ويُقترح أن تذكر ملاحظة speed.short_takeoff_50ft الوزن (batch-14).*
### P042 — أداء الهبوط (draft)
- [ ] شروط جدول الهبوط القصير في دليل 172S: القلابات {{fact:flaps.setting_30}}، وإغلاق القدرة، وفرملة قوية، ومدرج معبّد مستوٍ جاف بلا ريح، مع ملاحظات تصحيح للريح الأمامية والخلفية والعشب الجاف، ولا تصحيح للمدرج المبتل. — *ملخص بكلماتنا من الذاكرة لجدول IM Section 5؛ نسب التصحيح وقيم الجدول لم تُذكر لأنها غير موجودة في content/facts. طابق الشروط والملاحظات مع IM وPOH الطائرة.*
- [ ] سرعات الاقتراب والهبوط القصير والهبوط المرفوض المذكورة في الدرس. — *كل السرعات من IM 2004؛ تطابقها مع POH طائرات NXi الحالية غير متحقق (needs_review_seed).*
- [ ] أسلوب الفرملة بعد الملامسة: رفع القلابات إن سمح الإجراء، وشد عجلة التحكم إلى الخلف، وفرملة متصاعدة دون قفل العجلات. — *ملخص عام من AFH Chapter 9 وIM Section 4 بكلماتنا؛ طابقه مع إجراء الهبوط القصير في POH الطائرة.*
- [ ] تعريف الانزلاق المائي وأثر المدرج المبتل والعشب على الفرملة. — *شرح عام من PHAK Chapter 11 من الذاكرة بلا أرقام؛ تحقق من موضع الشرح في الطبعة 25C.*
- [ ] ملاحظات جدول الهبوط القصير في دليل 172S تشمل أيضاً افتراض أسلوب الهبوط القصير في القسم 4، وتصحيحاً للهبوط بالقلابات مرفوعة. — *من ذاكرة المدقق (batch-15)؛ تحقق من IM Section 5، ولا تُذكر أرقام التصحيح قبل إضافتها كحقائق.*
### P043 — الصعود والطيران المستوي وتخطيط الوقود (draft)
- [ ] احتياطي الوقود للطيران بالرؤية {{fact:reg.vfr_reserve_day}} نهاراً و{{fact:reg.vfr_reserve_night}} ليلاً بسرعة الطيران المستوي العادية بعد الوصول إلى أول نقطة هبوط مقصودة (14 CFR 91.151). — *تحقق في eCFR: الحقيقتان مقترحتان في content/facts.d/P043.json بحالة needs_review ومن الذاكرة. والأنظمة العراقية قد تختلف.*
- [ ] بنية جدول الزمن والوقود والمسافة للصعود (مبني على الحرارة القياسية ويُدخل بالارتفاع الضغطي، والقيم من مستوى البحر، وطرح قيم المطار، وملاحظة بدل التشغيل والدرج والإقلاع، وتصحيح الحرارة غير القياسية بملاحظة تحت الجدول). — *ملخص بكلماتنا من الذاكرة لجدول IM Section 5 وشرح PHAK Chapter 11؛ طابقه مع الجدول في POH الطائرة.*
- [ ] جدول أداء الطيران المستوي يعطي نسبة القدرة والسرعة الحقيقية وتدفق الوقود، وأرقامه تفترض الإفقار حسب توصية الدليل. — *من الذاكرة لجدول IM Section 5؛ تحقق من شروط الجدول (الإفقار، وأغطية العجلات وغيرها) في POH الطائرة.*
- [ ] سرعات الصعود VX وVY والصعود العادي المذكورة في الدرس. — *كل السرعات من IM 2004؛ تطابقها مع POH طائرات NXi الحالية غير متحقق (needs_review_seed).*
- [ ] مجمّع الوقود يحسب المصروف من تدفق الوقود ويطرحه من القيمة التي يدخلها الطيار، ولا يقيس الخزانات. — *وصف عام لمجمّع الوقود في واجهة G1000 NXi-style من CAP172S والذاكرة؛ طابقه مع NXI-PG.*
### P044 — قدرة الرياح المستعرضة (draft)
- [ ] زيادة سرعة الاقتراب بنصف الفرق بين الهبّة والريح الثابتة. — *ممارسة تدريبية شائعة؛ تحقق من نص AFH Chapter 9 الدقيق ومن توصية POH الطائرة.*
- [ ] استعمال قلابات أقل في الريح المستعرضة القوية حسب توصية دليل الطائرة. — *من الذاكرة لملاحظة IM Section 4 عن الهبوط بريح مستعرضة؛ طابقها مع POH الطائرة.*
- [ ] اتجاه الريح في تقارير الطقس المكتوبة بالنسبة إلى الشمال الحقيقي، وفي الإذاعات الصوتية للمطار بالنسبة إلى الشمال المغناطيسي. — *من الذاكرة (AIM وAWH)؛ تحقق، والأنظمة المحلية قد تختلف.*
- [ ] أوضاع عجلة التحكم أثناء الدرج في الريح، وفصل AFH الذي يشرحها. — *ملخص من AFH من الذاكرة؛ تحقق من رقم الفصل في الطبعة 3C.*
### P045 — الغلاف الجوي والضغط (draft)
- [ ] قيم الجو القياسي عند مستوى البحر: {{fact:isa.sl_temp_c}} و{{fact:isa.sl_press_inhg}} و{{fact:isa.sl_press_hpa}}. — *حقائق مقترحة في content/facts.d/P045.json بحالة needs_review؛ من الذاكرة، تحقق من PHAK (الفصل 4 أو 12).*
- [ ] معدلا انخفاض الضغط والحرارة مع الارتفاع في الطبقات المنخفضة: {{fact:isa.press_lapse}} و{{fact:isa.temp_lapse}}. — *قيم تقريبية مقترحة في content/facts.d/P045.json بحالة needs_review؛ تحقق من PHAK.*
- [ ] تركيب الهواء التقريبي (نحو أربعة أخماس نيتروجين ونحو خمس أكسجين)، وتغير سمك التروبوسفير مع خط العرض والفصول. — *معلومات عامة من الذاكرة لـPHAK Chapter 12؛ تحقق من الصياغة في الطبعة 25C.*
- [ ] العراق يستعمل وحدة الهكتوباسكال وتسمية QNH في ضبط مقياس الارتفاع. — *ممارسة ICAO العامة من الذاكرة؛ تحقق من AIP العراق وأنظمة سلطة الطيران المدني العراقية.*
- [ ] أرقام فصول AWH التي تشرح الضغط وقياس الارتفاع. — *لم يُتحقق من ترقيم فصول FAA-H-8083-28.*
- [ ] ضغط مستوى البحر الذي تُرسم منه خطوط الضغط المتساوي يختلف عن ضغط ضبط مقياس الارتفاع المحسوب على افتراض الجو القياسي، وقد يختلفان بعدة هكتوباسكال في المحطات المرتفعة. — *من AWH (فصل الضغط وقياس الارتفاع) بحسب المدقق؛ رقم الفصل لم يُتحقق منه (batch-15).*
### P046 — الرياح والكتل الهوائية والجبهات (draft)
- [ ] رياح الشمال في العراق ودول الخليج رياح شمالية غربية قد تشتد في الصيف وتحمل الغبار فتنقص الرؤية. — *معلومة إقليمية من الذاكرة لا تغطيها PHAK؛ تحقق من AWH أو من مصدر أرصاد عراقي أو إقليمي.*
- [ ] تعرض شاشة الطيران الرئيسية في واجهة G1000 NXi-style الريح المحسوبة عند اختيارها من المفاتيح الوظيفية. — *من الذاكرة لدليل NXi؛ تحقق من اسم الخيار وموضعه في NXI-PG، ومن أن الحساب يحتاج سرعة جوية وإشارة GPS صالحتين.*
- [ ] علامات عبور الجبهة: تغير اتجاه الريح والحرارة ونقطة الندى واتجاه الضغط ونوع الغيوم والهطول. — *ملخص من الذاكرة لـPHAK Chapter 12؛ تحقق من القائمة في الطبعة 25C.*
- [ ] أرقام فصول AWH التي تشرح الرياح والكتل الهوائية والجبهات. — *لم يُتحقق من ترقيم فصول FAA-H-8083-28.*
### P047 — الغيوم والضباب والرؤية (draft)
- [ ] تصنيف الغيوم إلى منخفضة ومتوسطة وعالية وذات نمو رأسي، ومعاني الأسماء ركامية وطبقية وسمحاقية ونيمبوس. — *ملخص من الذاكرة لـPHAK Chapter 12؛ والمصطلحات العربية للغيوم اقتراح حتى تُطابَق مع المعجم الموحد.*
- [ ] أنواع الضباب (الإشعاعي، والانتقالي، والمنحدرات، والبخار، والهطول) وظروف تكوّن كل منها. — *من الذاكرة لـPHAK Chapter 12؛ تحقق من القائمة والتعاريف في الطبعة 25C.*
- [ ] العواصف الترابية والرملية في العراق والمنطقة تنزل الرؤية بسرعة وتغطي مساحات واسعة. — *معلومة إقليمية عامة لا تغطيها PHAK؛ تحقق من AWH أو مصدر أرصاد إقليمي.*
- [ ] إجراء الخروج من دخول الغيوم غير المقصود: مؤشر الموقف، وتثبيت الجناحين، واستدارة عكسية بميلان خفيف، وطلب مساعدة المراقبة. — *ملخص عام من AFH وAIM من الذاكرة؛ تحقق من الفقرة في AIM Chapter 7 ومن الفصل المناسب في AFH، والتدريب عليه مع مدرّب.*
### P048 — العواصف الرعدية والاضطرابات (draft)
- [ ] الابتعاد عن العاصفة الشديدة مسافة لا تقل عن {{fact:wx.ts_avoid_distance}}. — *حقيقة مقترحة في content/facts.d/P048.json بحالة needs_review؛ من الذاكرة لتوصيات AIM Chapter 7، تحقق من الفقرة ونصها.*
- [ ] سرعة المناورة وحدود السرعة (القوس الأصفر وVNO) المذكورة في الدرس. — *كل السرعات من IM 2004؛ تطابقها مع POH طائرات NXi الحالية غير متحقق (needs_review_seed).*
- [ ] تعاريف درجات الاضطراب (خفيف، متوسط، شديد، بالغ الشدة) كما وصفت في الدرس. — *ملخص من الذاكرة لجدول شدة الاضطراب في AIM Chapter 7؛ تحقق من الصياغة.*
- [ ] أرقام فصول AWH عن العواصف والاضطراب. — *لم يُتحقق من ترقيم فصول FAA-H-8083-28.*
### P049 — التجمد وجليد المكربن (draft)
- [ ] حدود التشغيل في دليل 172S تمنع الطيران في ظروف تجمد معروفة. — *من الذاكرة لـIM Section 2 (Kinds of Operations Limits)؛ طابقه مع POH الطائرة الفعلية.*
- [ ] باب الهواء البديل في صندوق الهواء يفتح تلقائياً بفرق الضغط إذا انسد مرشح الهواء، فيأخذ المحرك هواء من داخل غطاء المحرك مع نقص في القدرة بنحو {{fact:induction.alt_air_power_loss}}. — *وصف من الذاكرة لـIM Section 7؛ تحقق من آلية الفتح ومن نص الدليل.*
- [ ] الطرازات 172N و172P تعمل بمحرك O-320 بمكربن وفيها ذراع تسخين المكربن، وجليد المكربن قد يتكون في هواء صافٍ رطب في أيام غير باردة، ويكثر مع القدرة المنخفضة. — *كل ادعاء عن 172N/P بحالة needs_review حسب قواعد المشروع؛ تحقق من POH الطراز ومن PHAK Chapter 7 وSSL14.*
- [ ] عند تشغيل تسخين المكربن مع وجود جليد تنخفض الدورات أولاً ثم ترتفع، والتسخين يُغني الخليط وينقص القدرة. — *من الذاكرة لـPHAK Chapter 7؛ تحقق من النص، وطريقة الاستعمال الدقيقة من POH الطراز 172N/P.*
- [ ] تصرفات الخروج من الجليد: الاقتراب بسرعة أعلى وإبقاء القلابات مرفوعة خشية فقد فاعلية دفة الارتفاع مع جليد على المثبت الأفقي. — *إرشاد عام من الذاكرة (AWH وAFH ومواد FAA عن جليد الذيل)؛ تحقق، وارجع لقائمة POH.*
- [ ] رقم فصل PHAK الذي يشرح الجليد على الهيكل والمطر المتجمد، وفصل AWH للجليد. — *لم يُتحقق من موضع الموضوع في PHAK 25C ولا من ترقيم فصول FAA-H-8083-28.*
### P050 — تقارير METAR و TAF (draft)
- [ ] ترتيب مجموعات METAR وTAF ومعاني الرموز (VRB، G، SM، P، علامات الشدة، FEW/SCT/BKN/OVC، VV، M، A، RMK، FM، TEMPO، PROB، BECMG) كما وردت في الدرس. — *من الذاكرة لـPHAK Chapter 13 وAWH؛ تحقق من الصياغة ومن الجداول في AWH قبل النشر.*
- [ ] اتجاه الريح في METAR وTAF بالنسبة إلى الشمال الحقيقي. — *من الذاكرة؛ تحقق في AWH وAIM.*
- [ ] الصيغة في العراق ودول ICAO: الرؤية بالأمتار بأربعة أرقام، والضغط بالهكتوباسكال بعد Q، وCAVOK وNOSIG. — *ممارسة ICAO العامة من الذاكرة (ICAO Annex 3 ليس في sources.json)؛ تحقق من AIP العراق.*
- [ ] عرض تقارير الطقس المنقولة عبر وصلة البيانات على الشاشة متعددة الوظائف. — *يتطلب جهاز استقبال بيانات طقس (مثل FIS-B عبر ADS-B In أو خدمة أخرى) غير مؤكد في كل طائرة؛ تحقق من NXI-PG وتجهيز الطائرة.*
- [ ] أرقام فصول AWH وفقرات AIM التي تشرح METAR وTAF. — *لم يُتحقق من ترقيم فصول FAA-H-8083-28 ولا فقرات AIM Chapter 7.*
### P051 — منتجات الطقس (draft)
- [ ] خرائط GFA حلت محل نشرة التنبؤ المنطقي المكتوبة لمعظم الولايات المتحدة، وتعرض السقف والرؤية والغيوم والطقس والجليد والاضطراب والرياح في الأعلى. — *من الذاكرة لـPHAK Chapter 13 وAWH؛ تحقق من الوضع الحالي للمنتج ومحتواه.*
- [ ] أنواع AIRMET (سييرا وتانغو وزولو) والظواهر التي يغطيها كل منها، ووجود النسخة الرسومية G-AIRMET، وأن AIRMET يصدر بانتظام. — *من الذاكرة؛ تحقق في PHAK Chapter 13 وAIM، ومن أي تغيير حديث في إصدار AIRMET النصي والرسومي.*
- [ ] ظواهر SIGMET غير الحملي وSIGMET الحملي، وأن SIGMET الحملي يعني ضمناً اضطراباً شديداً وجليداً وقص رياح. — *من الذاكرة لـAIM Chapter 7 وPHAK Chapter 13؛ تحقق من القائمة والنص.*
- [ ] منتجات SIGMET وAIRMET في العراق ومعظم الدول تتبع تعاريف ICAO مع اختلاف في التفاصيل. — *ممارسة ICAO العامة من الذاكرة (ICAO Annex 3 ليس في sources.json)؛ تحقق من AIP العراق ومن مكتب الأرصاد الجوية المحلي.*
- [ ] رموز تقرير الطيار (UA وUUA وOV وTM وFL وTP وSK وTA وTB وIC وRM) ومعانيها. — *من الذاكرة لـAIM Chapter 7 وAWH؛ تحقق من جدول رموز PIREP.*
- [ ] عرض طبقات الطقس المنقولة عبر وصلة البيانات على الشاشة متعددة الوظائف. — *يتطلب جهاز استقبال بيانات طقس غير مؤكد في كل طائرة؛ تحقق من NXI-PG وتجهيز الطائرة.*
### P052 — قرار الإقلاع والحدود الشخصية (draft)
- [ ] الرؤية الدنيا {{fact:vfr.vis_basic}} في معظم المجال الخاضع للمراقبة، ولا طيران بالرؤية تحت سقف أقل من {{fact:vfr.ceiling_surface_area}} داخل المنطقة السطحية إلا بتصريح الطيران بالرؤية الخاص. — *تحقق في eCFR: 14 CFR 91.155 من الذاكرة؛ الحقيقتان مقترحتان في content/facts.d/P008.json بحالة needs_review. والأنظمة العراقية قد تختلف.*
- [ ] احتياطي الوقود {{fact:reg.vfr_reserve_day}} نهاراً و{{fact:reg.vfr_reserve_night}} ليلاً للطيران بالرؤية. — *تحقق في eCFR: 14 CFR 91.151 من الذاكرة؛ الحقيقتان مقترحتان في content/facts.d/P043.json بحالة needs_review.*
- [ ] عناصر قائمة PAVE وقائمة IMSAFE كما وردت، ومنها أن الحرف الأخير في IMSAFE يشمل الحالة العاطفية والأكل. — *من الذاكرة لـPHAK Chapter 2 وRMH؛ بعض الطبعات تجعل الحرف E للحالة العاطفية وأخرى للأكل. تحقق من نص الطبعة الحالية.*
- [ ] تقدير الخطر باحتماله وشدة نتيجته، ودورة: لاحظ، ثم قيّم، ثم تصرّف، ثم راجع (نموذج 3P في PHAK). — *ملخص بكلماتنا من الذاكرة لـPHAK Chapter 2 وRMH؛ تحقق من أسماء الخطوات ومن مصفوفة تقييم المخاطر في RMH.*
- [ ] الطيران بالرؤية إلى ظروف لا تسمح بها من أخطر أسباب الحوادث القاتلة في الطيران العام. — *معلومة عامة من الذاكرة؛ لا مصدر إحصائي (NTSB أو FAA) في sources.json. أضف مرجعاً قبل النشر.*
- [ ] أقصى رياح مستعرضة مُثبتة {{fact:wind.max_demo_xwind}}. — *من IM 2004؛ مطابقتها لـPOH طائرات NXi الحالية غير متحقق منها (needs_review_seed).*
- [ ] مهمة ACS I.C تتوقع قرار إقلاع أو إلغاء مبنياً على معلومات الطقس المتاحة. — *من الذاكرة لنص ACS-6C؛ تحقق من صياغة عناصر المهمة.*
### P053 — قراءة الخريطة الجوية القطاعية (draft)
- [ ] مقياس الخريطة القطاعية {{fact:chart.sectional_scale}}، واستبدال طبعاتها كل {{fact:chart.sectional_cycle_days}} تقريباً. — *الحقيقتان مقترحتان في content/facts.d/P053.json بحالة needs_review ومن الذاكرة؛ تحقق في Chart User's Guide وجدول نشر خرائط FAA.*
- [ ] الحدان الأدنيان الشائعان للفئة E {{fact:airspace.class_e_floor_common}}، والظل الأرجواني للأدنى منهما والأزرق للأعلى. — *الحقيقة مقترحة في content/facts.d/P006.json بحالة needs_review؛ ودلالة الظلين من الذاكرة لـCUG. تحقق.*
- [ ] رقم أقصى ارتفاع: الرقم الكبير بالآلاف والصغير بالمئات فوق متوسط مستوى سطح البحر، ويمثل أعلى تضاريس أو عائق معروف في المربع مع هامش. — *من الذاكرة لـCUG؛ قيمة الهامش لم تُكتب عمداً. تحقق من التعريف الحالي.*
- [ ] رموز المطارات (الأزرق لمطار فيه برج والأرجواني لمطار بلا برج، والنجمة للمنارة الدوارة، وحرف C في دائرة للتردد المشترك، وحرف L للإنارة، وطول أطول مدرج بمئات الأقدام) ورمز العائق برقميه. — *من الذاكرة لمفتاح رموز الخريطة القطاعية وCUG؛ تحقق من الطبعة الحالية.*
- [ ] رسوم المجال الجوي: الفئة B خطوط زرقاء متصلة، والفئة C أرجوانية متصلة، والفئة D زرقاء متقطعة مع حدها الأعلى في مربع، والفئة E السطحية أرجوانية متقطعة، والمناطق المحظورة والمقيدة والتحذيرية بحدود زرقاء مخططة، والعسكرية والتنبيه أرجوانية مخططة. — *من الذاكرة لـCUG وPHAK Chapter 15؛ تحقق من الطبعة الحالية للرموز.*
- [ ] وردة بوصلة VOR موجهة إلى الشمال المغناطيسي، والطرق الجوية فيكتور زرقاء فاتحة، وخطوط تساوي الاختلاف المغناطيسي أرجوانية متقطعة. — *من الذاكرة لـCUG؛ تحقق.*
- [ ] خرائط ICAO للطيران بالرؤية في دول أخرى تستعمل رموزاً قريبة وقد تكتب الارتفاعات بالأمتار، والمرجع في العراق AIP العراق. — *لا مصدر لـICAO Annex 4 ولا لـAIP العراق في sources.json؛ تحقق.*
### P054 — الملاحة بالمعالم والحساب الميت (draft)
- [ ] التشويش على إشارات الأقمار الصناعية يُبلَّغ عنه كثيراً في أجزاء من منطقتنا. — *معلومة عامة من الذاكرة؛ لا مصدر في sources.json (نوتام أو نشرة سلامة). أضف مرجعاً قبل النشر.*
- [ ] مهمة ACS VI.A تطلب الطيران بالمعالم والحساب الميت والوصول إلى نقاط المراجعة في أوقاتها المقدرة. — *من الذاكرة لـACS-6C؛ تحقق من صياغة عناصر المهمة وحدود الدقة فيها.*
- [ ] ترتيب التصحيحات: المسار الحقيقي ثم زاوية تصحيح الريح ثم الاختلاف (الشرقي يُطرح والغربي يُضاف) ثم انحراف البوصلة، وتعريف المسار المغناطيسي. — *ملخص بكلماتنا من الذاكرة لـPHAK Chapter 16 وChapter 8؛ طابقه مع الطبعة 25C.*
- [ ] بدء التوقيت فوق نقطة مغادرة معروفة بعد الاستقرار على الاتجاه، لا لحظة الإقلاع. — *ممارسة تدريبية شائعة من الذاكرة؛ تحقق من موضعها في PHAK Chapter 16.*
- [ ] إعادة ضبط مؤشر الاتجاه على البوصلة نحو كل {{fact:phak.hi_realign}} في اللوحة التقليدية، والاتجاه في لوحة NXi-style من نظام AHRS ومقياسه المغناطيسي. — *الحقيقة verified من PHAK Chapter 8؛ وصف مصدر الاتجاه في NXi-style من الدرس P029 والذاكرة، تحقق من CRG.*
### P055 — مثلث الرياح والحاسبة E6B (draft)
- [ ] الارتفاع الضغطي هو ما يقرؤه مقياس الارتفاع لو ضُبط على {{fact:isa.sl_press_inhg}}. — *الحقيقة isa.sl_press_inhg مقترحة في content/facts.d/P045.json بحالة needs_review؛ تحقق في PHAK.*
- [ ] خطوات وجه الريح في E6B بطريقة نقطة الريح فوق المركز، وقراءة السرعة الأرضية تحت المركز وزاوية التصحيح من بُعد النقطة عن الخط الأوسط. — *من الذاكرة لتعليمات الحاسبات الميكانيكية الشائعة؛ توجد طرق أخرى (نقطة الريح تحت المركز) وتختلف الحاسبات. طابقها مع PHAK Chapter 16 ودليل الحاسبة.*
- [ ] تنبؤ الرياح في الأعلى يعطي الاتجاه بالنسبة إلى الشمال الحقيقي، والريح التي يذيعها البرج أو النشرة الصوتية للمطار مغناطيسية. — *من الذاكرة لـAWH وAIM؛ تحقق، والممارسة في العراق قد تختلف.*
- [ ] نظام NXi-style يحسب الريح الفعلية ويعرضها على شاشة الطيران الرئيسية من خيارات العرض، ويعرض المسار الأرضي والسرعة الأرضية. — *وصف عام من الذاكرة ومن الدرس P046؛ تحقق من CRG وNXi Pilot's Guide لاسم الخيار وشروط عرض الريح.*
- [ ] وجه الحساب في E6B يحل الزمن والسرعة والمسافة والوقود والتحويلات، ويحسب السرعة الحقيقية والارتفاع الكثافي. — *وصف عام من الذاكرة لـPHAK Chapter 16؛ تحقق.*
### P056 — الملاحة بجهاز VOR (draft)
- [ ] نطاق ترددات محطات VOR {{fact:nav.vor_freq_band}}، والانحراف الكامل للإبرة يقابل نحو {{fact:nav.vor_cdi_full_scale}}. — *الحقيقتان مقترحتان في content/facts.d/P056.json بحالة needs_review ومن الذاكرة؛ تحقق في AIM 1-1-3 وPHAK Chapter 16 وIFH Chapter 9.*
- [ ] بعض الدول تقلص شبكة محطات VOR، والمحطات تحت الصيانة قد تبث بلا رمز أو برمز اختبار. — *من الذاكرة لـAIM Chapter 1 (برنامج الشبكة الدنيا وتعريف المحطات)؛ تحقق من الفقرات الحالية.*
- [ ] في لوحة NXi-style: ترددات الملاحة أعلى الـPFD، والتعريف بضغط مقبض الصوت، والإبرة الخضراء لجهاز الملاحة، والضغط على حلقة المسار يضبطه مباشرة إلى المحطة. — *من أوصاف نقاط القمرة في content/c172/cockpit.json والمعرفة العامة؛ طابقها مع CRG وNXi Pilot's Guide لإصدار البرنامج المركّب.*
- [ ] هوائي الملاحة يُركَّب عادة أعلى الزعنفة في 172. — *من الذاكرة؛ موقع الهوائي يختلف حسب التجهيز. تحقق من الطائرة أو كتالوج القطع دون نشر أرقام القطع.*
- [ ] لوائح FAA تطلب فحصاً دورياً لدقة جهاز VOR قبل الطيران بالأجهزة، بطرق منها محطة اختبار أرضية أو نقطة فحص في المطار، ولا تطلبه للطيران بالرؤية. — *تحقق في eCFR: 14 CFR 91.171 من الذاكرة؛ المدة والتفاوتات لم تُكتب عمداً.*
- [ ] التشويش على إشارات الأقمار الصناعية يُبلَّغ عنه في المنطقة. — *معلومة عامة؛ لا مصدر في sources.json. أضف مرجعاً قبل النشر.*
### P057 — الملاحة بـGPS على G1000 (draft)
- [ ] يحتاج جهاز الاستقبال إلى {{fact:gps.min_sats_3d}} أقمار على الأقل لتحديد الموقع في ثلاثة أبعاد مع الوقت. — *الحقيقة مقترحة في content/facts.d/P057.json بحالة needs_review ومن الذاكرة؛ تحقق في PHAK Chapter 16 وAIM.*
- [ ] الانحراف الكامل للإبرة الأرجوانية نحو {{fact:nav.gps_cdi_enroute}} بين المطارات ونحو {{fact:nav.gps_cdi_terminal}} قرب المطارات، وأصغر في الاقتراب، مع كتابة اسم المرحلة قرب المؤشر. — *الحقيقتان مقترحتان في content/facts.d/P057.json بحالة needs_review؛ تحقق في IFH Chapter 9 وAIM وCRG لأسماء المراحل في النظام المركّب.*
- [ ] وصف RAIM وWAAS، وقدرة الجهاز المركّب على استعمال التعزيز، والتنبيه عند فقد سلامة الإشارة. — *من الذاكرة لـAIM Chapter 1؛ قدرة الجهاز المركّب في 172S وتوفر التعزيز في العراق غير متحقق منهما. تحقق من POH وCRG.*
- [ ] نمط OBS يوقف الانتقال التلقائي ويسمح باختيار مسار إلى النقطة النشطة أو منها، مع إشارة تعليق على الشاشة؛ وقائمة Nearest تعرض الاتجاه والمسافة وطول المدرج. — *سلوك عام لنمط G1000 NXi من الذاكرة؛ طابقه مع CRG وNXi Pilot's Guide.*
- [ ] حوادث التشويش والانتحال يُبلَّغ عنها كثيراً في الشرق الأوسط، والانتحال قد لا يظهر معه تنبيه وقد يؤثر في أنظمة أخرى. — *معلومة عامة من الذاكرة؛ لا مصدر في sources.json (نشرات سلامة أو نوتام). أضف مرجعاً قبل النشر.*
### P058 — تخطيط الرحلة وتقديم خطة الطيران (draft)
- [ ] حسب 91.103 يطّلع قائد الطائرة قبل الرحلة على كل المعلومات المتاحة، ومنها الطقس والوقود والبدائل والتأخيرات المعروفة وأطوال المدارج وبيانات الإقلاع والهبوط. — *تحقق في eCFR: 14 CFR 91.103 من الذاكرة (من قائمة الفقرات التي تُراجع قبل الاستشهاد).*
- [ ] قاعدة ارتفاعات الطيران المستوي بالرؤية: فوق {{fact:vfr.cruise_alt_min_agl}} وتحت الفئة A، آلاف فردية زائد {{fact:vfr.cruise_alt_offset}} للمسار المغناطيسي في النصف الشرقي، وزوجية زائده في النصف الغربي. — *تحقق في eCFR: 14 CFR 91.159 من الذاكرة؛ الحقيقتان مقترحتان في content/facts.d/P058.json بحالة needs_review. والأنظمة العراقية قد تختلف.*
- [ ] احتياطي الوقود {{fact:reg.vfr_reserve_day}} نهاراً و{{fact:reg.vfr_reserve_night}} ليلاً. — *تحقق في eCFR: 14 CFR 91.151 من الذاكرة؛ الحقيقتان مقترحتان في content/facts.d/P043.json بحالة needs_review.*
- [ ] يبدأ البحث إن لم تُغلق خطة الطيران خلال {{fact:flightplan.sar_after_eta}} بعد الوقت المقدر للوصول، أولاً بالاتصالات ثم بالبحث على المسار. — *الحقيقة مقترحة في content/facts.d/P058.json بحالة needs_review ومن الذاكرة لـAIM؛ تحقق من الفقرات الحالية.*
- [ ] محتوى خطة الطيران بالرؤية، وتقديمها بالهاتف أو عبر الإنترنت، وتفعيلها بعد الإقلاع بالاتصال بمحطة خدمات الطيران. — *من الذاكرة لـAIM Chapter 5 وPHAK Chapter 16؛ صيغة النموذج (المحلية الأمريكية أو صيغة ICAO) وطرق التقديم تغيّرت في السنوات الأخيرة. تحقق من الوضع الحالي.*
- [ ] الوزن الأقصى {{fact:weight.max_takeoff_landing}} والوقود القابل للاستعمال {{fact:fuel.usable}}. — *من IM 2004؛ مطابقتها لـPOH طائرات NXi الحالية غير متحقق منها (needs_review_seed).*
- [ ] في العراق قد تكون خطة الطيران إلزامية لرحلات معينة وتُقدَّم بالصيغة الدولية إلى مكتب خدمات الحركة الجوية. — *لا مصدر لـAIP العراق في sources.json؛ تحقق من تعليمات سلطة الطيران المدني العراقية.*
### P059 — التحويل إلى مطار بديل (draft)
- [ ] شرط الاحتياطي لبدء الرحلة (91.151(a)): {{fact:reg.vfr_reserve_day}} نهاراً و{{fact:reg.vfr_reserve_night}} ليلاً. — *تحقق في eCFR: 14 CFR 91.151(a) من الذاكرة؛ الحقيقة مقترحة في content/facts.d/P043.json بحالة needs_review. والأنظمة العراقية قد تختلف.*
- [ ] وردة البوصلة المطبوعة حول محطات VOR على الخريطة القطاعية موجهة إلى الشمال المغناطيسي. — *من الذاكرة لـAeronautical Chart User's Guide؛ تحقق من الصياغة الحالية.*
- [ ] صفحة المطارات الأقرب تُفتح من المفاتيح البرمجية أو صفحات الخريطة وتعرض الاتجاه والمسافة وأحياناً المدارج والترددات. — *من الذاكرة لـCRG؛ أسماء المفاتيح ومكانها في NXi قد تختلف حسب نسخة البرنامج. تحقق في CRG/NXI-PG.*
- [ ] يجب تعديل خطة الطيران المفعّلة أو إبلاغ محطة خدمات الطيران عند تغيير الوجهة. — *من الذاكرة لـAIM Chapter 5؛ تحقق من الفقرة وطريقة التعديل الحالية، ومن متطلبات AIP العراق.*
- [ ] عناصر مهمة التحويل في ACS: اختيار البديل، والاستدارة الفورية، وتقدير الزمن والوقود، والإبلاغ. — *ملخص من الذاكرة لـACS Area VI Task C؛ طابق صياغة عناصر المعرفة والمهارة في النسخة الحالية.*
### P060 — إجراءات الضياع (draft)
- [ ] تردد الطوارئ {{fact:com.emergency_vhf}} تراقبه محطات المراقبة الجوية وكثير من الطائرات. — *الحقيقة مقترحة في content/facts.d/P060.json بحالة needs_review ومن الذاكرة لـAIM Chapter 6؛ تحقق من الفقرة.*
- [ ] إن صار الوضع طارئاً ولم تكن على رمز مخصص فاختر {{fact:xpdr.emergency_code}}؛ وإن كنت على رمز مخصص فابقَ عليه إلا إذا طُلب غير ذلك. — *الحقيقة مقترحة في content/facts.d/P060.json بحالة needs_review؛ تحقق من صياغة AIM الحالية لتشغيل المرسل المجيب في الطوارئ.*
- [ ] قاعدة Cs الخمس: اصعد، اتصل، اعترف، اتبع، وفّر. — *وسيلة تذكير شائعة في التدريب؛ عناصرها وترتيبها تختلف بين المصادر (بعضها يضيف Circle). تحقق مما يذكره PHAK Chapter 16 أو ACS.*
- [ ] عناصر مهمة إجراءات الضياع في ACS: اختيار أفضل تصرف، والحفاظ على الاتجاه والارتفاع، وطلب المساعدة، ومعرفة متى يُهبط احترازياً. — *ملخص من الذاكرة لـACS Area VI Task D؛ طابق النسخة الحالية.*
- [ ] الهبوط الاحترازي في حقل مناسب، مع فحصه بتمريرة منخفضة قبل الهبوط. — *رقم فصل AFH من الذاكرة (Chapter 18 في 8083-3C)؛ تحقق. وارتفاع التمريرة وطريقتها حسب المدرب والقواعد المحلية للطيران المنخفض.*
- [ ] إفقار الخليط وتخفيض القدرة لإطالة التحمّل. — *الإعدادات بالأرقام في جداول أداء POH للطائرة المحددة؛ لم تُذكر أرقام هنا عمداً.*
### P061 — خدمات الرادار ومتابعة الرحلة (draft)
- [ ] الخدمة الرادارية الأساسية للطيران بالرؤية تشمل تنبيهات الحركة وتنبيهات السلامة وتوجيهاً محدوداً، وكلها حسب انشغال المراقب، ولا تشمل الفصل إلا في مجالات معينة. — *من الذاكرة لـAIM Chapter 4 (Radar Traffic Information Service؛ Basic Radar Service)؛ تحقق من الفقرات والصياغة الحالية، ومن الخدمات في الفئتين B وC.*
- [ ] موقع الساعة في تنبيه الحركة يُحسب من المسار الأرضي لا من مقدمة الطائرة. — *من الذاكرة لـAIM Chapter 4؛ تحقق من الفقرة.*
- [ ] رمز الطيران بالرؤية {{fact:xpdr.vfr_code}} عند انتهاء الخدمة، مع إبقاء نمط تبليغ الارتفاع. — *الحقيقة مقترحة في content/facts.d/P061.json بحالة needs_review؛ والرمز قد يختلف في العراق ودول ICAO الأخرى.*
- [ ] يُطلب مرسل مجيب يبلّغ الارتفاع داخل {{fact:airspace.mode_c_veil}} حول المطار الرئيسي للفئة B وفي مجالات أخرى (91.215)، ومتطلبات ADS-B Out في 91.225. — *تحقق في eCFR: 14 CFR 91.215 و91.225 من الذاكرة؛ الحقيقة مقترحة في content/facts.d/P006.json بحالة needs_review.*
- [ ] اللائحة 91.3 تجعل قائد الطائرة المسؤول المباشر والسلطة النهائية في تشغيلها. — *تحقق في eCFR: 14 CFR 91.3 من الذاكرة.*
- [ ] عبارات الرد على تنبيه الحركة: الحركة في مرمى البصر، أو البحث، أو عدم الرؤية بعد مرورها. — *الصياغة الإنجليزية المعتمدة في Pilot/Controller Glossary وAIM Chapter 4؛ تحقق منها ومن العبارات المعتمدة في العراق.*
### P062 — علامات المطار ولوحاته وإنارته (draft)
- [ ] إنارة يشغّلها الطيار: {{fact:pcl.clicks_high}} و{{fact:pcl.clicks_medium}} و{{fact:pcl.clicks_low}} ضغطات خلال {{fact:pcl.click_window}}، وتبقى مضاءة {{fact:pcl.on_duration}} من آخر تشغيل. — *الحقائق مقترحة في content/facts.d/P062.json بحالة needs_review، من الذاكرة لـAIM Chapter 2؛ تحقق من الجدول والفقرة. والتردد والنظام يختلفان حسب المطار (دليل المطارات).*
- [ ] علامة موقع الانتظار: أربعة خطوط صفراء، المتصلان من جهة الممر والمتقطعان من جهة المدرج، والطائرة لا تُعد خارج المدرج حتى تتجاوز الخطين المتقطعين كلها. — *من الذاكرة لـAIM Chapter 2, Section 3 وChapter 4, Section 3 (exiting the runway)؛ تحقق من الصياغة الحالية.*
- [ ] الجزء الذي قبل العتبة المزاحة يصلح للدرج والإقلاع ولإكمال الدرج بعد الهبوط من الاتجاه المعاكس لا للملامسة؛ والأسهم الصفراء على شكل V منطقة لا تصلح للدرج ولا للإقلاع ولا للهبوط؛ وعلامة X تعني الإغلاق. — *من الذاكرة لـAIM Chapter 2, Section 3 وPHAK Chapter 14؛ تحقق من الفقرات. لون علامة X لم يُذكر عمداً.*
- [ ] ألوان اللوحات الستة ومعانيها، وأن لوحة حد المدرج من لوحات الموقع، وأن لوحة المسافة المتبقية تبيّن الآلاف من الأقدام. — *من الذاكرة لـAIM Chapter 2, Section 3 (airport signs)؛ تحقق من التصنيف والألوان.*
- [ ] ألوان الإنارة: حافة المدرج بيضاء وجزؤها الأخير أصفر في مدرجات الاقتراب الآلي، والعتبة خضراء والنهاية حمراء، وREIL ومضات بيضاء متزامنة، وحافة الممر زرقاء ومنتصفه أخضر، وأضواء صفراء وامضة عند موقع الانتظار. — *من الذاكرة لـAIM Chapter 2, Section 1 وPHAK Chapter 14؛ تحقق من الفقرات.*
- [ ] المنارة تومض بالأبيض والأخضر في المطار المدني البري المضاء، وتشغيلها نهاراً في مجال خاضع للمراقبة قد يعني طقساً دون الحد الأساسي لكنه ليس دليلاً ملزماً. — *من الذاكرة لـAIM Chapter 2, Section 1 (airport beacons)؛ تحقق من الصياغة.*
- [ ] قراءة VASI وPAPI (أربعة أضواء عادة)، وأن المؤشر يضمن الابتعاد عن العوائق ضمن مجاله المنشور فقط، وأن البقاء على المسار أو فوقه مطلوب حتى يلزم النزول. — *من الذاكرة لـAIM Chapter 2, Section 1 و14 CFR 91.129؛ تحقق في AIM وeCFR. في نموذج FAA الشرط اللائحي مرتبط بمطارات الفئة D وما فوقها.*
- [ ] معايير ICAO قريبة من معايير FAA في ألوان العلامات واللوحات والإنارة. — *تعميم؛ لم يُقارن بالملحق 14 لـICAO ولا بـAIP العراق.*
### P063 — دائرة المطار (draft)
- [ ] ارتفاع الدائرة المعتاد {{fact:pattern.altitude_typical}} ما لم يُنشر غيره. — *الحقيقة مقترحة في content/facts.d/P063.json بحالة needs_review؛ التوصية أصلها AC 90-66 (غير موجود في sources.json) ويذكرها PHAK وAIM. تحقق.*
- [ ] الدخول بزاوية {{fact:pattern.entry_angle}} إلى منتصف الضلع الموازي، والانعطاف إلى المستعرض بعد نهاية المدرج ضمن {{fact:pattern.crosswind_turn_within}} من ارتفاع الدائرة، والخروج مستقيماً أو بزاوية {{fact:pattern.exit_angle}} بعد بلوغ ارتفاعها. — *الحقائق مقترحة في content/facts.d/P063.json؛ من الذاكرة لشكل الدائرة القياسية في AIM Chapter 4, Section 3. تحقق من الفقرة والشكل.*
- [ ] من يصل من الجهة الأخرى يعبر فوق المطار بارتفاع أعلى من الدائرة بوضوح، ثم ينزل بعيداً عنها ويرجع ليدخل بالزاوية الموصى بها. — *توصية AC 90-66 كما نتذكرها (مع هامش ارتفاع محدد لم نذكره)؛ AC 90-66 غير موجود في sources.json. تحقق.*
- [ ] بُعد الضلع الموازي عن المدرج نحو {{fact:pattern.downwind_offset}}. — *الحقيقة مقترحة في content/facts.d/P063.json؛ من الذاكرة لـAFH Chapter 8، والمصدر يذكر الميل دون تحديد نوعه. تحقق.*
- [ ] تعريف ضلع المغادرة والضلع العكسي (يوازي المدرج باتجاه الهبوط إلى جانبه). — *المصطلحات في AIM Chapter 4, Section 3 وAFH Chapter 8 تغيّرت بين الإصدارات؛ تحقق من التعريفات الحالية والترجمة العربية في المعجم الموحد.*
- [ ] مؤشرات الدائرة المقسّمة بشكل L تبيّن اتجاه الانعطاف من الأساسي إلى النهائي، وكيس الريح يشير إلى الجهة التي تهب نحوها الريح. — *من الذاكرة لـPHAK Chapter 14 وAIM Chapter 4, Section 3؛ تحقق من الأشكال.*
- [ ] تسلسل الإجراء في 172S: إنزال القلابات {{fact:flaps.setting_10}} عند محاذاة نقطة الملامسة، والقلابات الكاملة على سرعة {{fact:speed.approach_flaps30}} في النهائي، والصعود قرب {{fact:speed.vy_sl}}. — *تقنية شائعة في AFH ومدارس التدريب، والسرعات من IM 2004 للتدريب فقط؛ تحقق من POH طائرات NXi وإجراء المدرسة.*
- [ ] صيغة الإعلان على التردد المشترك: اسم المطار في البداية والنهاية، ونداء الطائرة، والموقع والارتفاع، والنية. — *من الذاكرة لـAIM Chapter 4, Section 1 (CTAF self-announce)؛ تحقق من الصيغة.*
### P064 — العبارات اللاسلكية والمراقبة الجوية (draft)
- [ ] Roger تعني الاستلام فقط، وWilco فهمت وسأنفذ، وStandby انتظر وليست موافقة، وContact تعني الانتقال والنداء، وMonitor الاستماع دون نداء. — *من الذاكرة لـPilot/Controller Glossary في AIM؛ تحقق من التعريفات الحالية.*
- [ ] نطق التسعة Niner، والأرقام رقماً رقماً في الترددات والاتجاهات والرموز، والارتفاعات بالآلاف والمئات، والاتجاه بثلاثة أرقام، والوقت بتوقيت UTC، والنداء المختصر فقط بعد أن يستعمله المراقب. — *من الذاكرة لـAIM Chapter 4, Section 2؛ تحقق من الفقرات.*
- [ ] ما يجب إعادة قراءته: تعيين المدرج، وتعليمات الانتظار قبل المدرج، وتصاريح الدخول إلى المدرج أو عبوره أو الإقلاع أو الهبوط، والارتفاعات والاتجاهات والترددات والرموز. — *من الذاكرة لـAIM Chapter 4 (readback of clearances and hold short instructions)؛ تحقق من القائمة الحالية.*
- [ ] اللائحة 91.123 تلزم قائد الطائرة باتباع التصريح الذي قبله، ويطلب التوضيح إن لم يفهمه. — *تحقق في eCFR: 14 CFR 91.123 من الذاكرة.*
- [ ] دخول الفئتين C وD يتطلب اتصالاً ثنائياً قائماً، ويُعد قائماً حين يرد المراقب بنداء الطائرة ولو قال انتظر، والفئة B تتطلب تصريحاً صريحاً. — *تحقق في eCFR: 14 CFR 91.129 و91.130 و91.131، وفي AIM Chapter 3, Section 2؛ من الذاكرة.*
- [ ] يونيكوم محطة غير حكومية تعطي معلومات ولا تعطي تصاريح. — *من الذاكرة لـAIM Chapter 4, Section 1؛ تحقق.*
- [ ] عبارات ICAO قريبة من FAA مع فروق، ويتطلب ICAO إتقاناً معتمداً للإنجليزية في الاتصالات الدولية. — *تعميم؛ لم يُقارن بـICAO Doc 9432 ولا بـAIP العراق.*
### P065 — إشارات المصباح الضوئي وفقدان الاتصال (draft)
- [ ] رمز فقد الاتصال {{fact:xpdr.lost_comm_code}}. — *الحقيقة مقترحة في content/facts.d/P065.json بحالة needs_review؛ من الذاكرة لـAIM Chapter 6, Section 4، وقد يختلف في العراق.*
- [ ] جدول إشارات المصباح الضوئي (أخضر ثابت، أخضر وامض، أحمر ثابت، أحمر وامض، أبيض وامض، أحمر وأخضر بالتناوب) ومعانيها في الجو وعلى الأرض. — *مترجم من الذاكرة لـAIM Chapter 4, Section 3 (جدول إشارات المصباح) و14 CFR 91.125؛ تحقق من النص الحالي ومن رقم الفقرة.*
- [ ] تأكيد الاستلام: في الجو بهز الجناحين نهاراً وبإطفاء أضواء الهبوط أو الموقع وإشعالها ليلاً؛ وعلى الأرض بتحريك الجنيحين أو دفة الاتجاه نهاراً وبالأضواء ليلاً. — *من الذاكرة لـAIM Chapter 4؛ تحقق من الفقرة والصياغة.*
- [ ] إجراء الوصول بلا اتصال: البقاء خارج المنطقة السطحية للمجال أو فوقها حتى معرفة اتجاه الحركة، ثم دخول الدائرة ومراقبة البرج، مع اختلاف الخطوات حسب تعطل المرسل أو المستقبل أو كليهما، والاتصال هاتفياً بعد الهبوط، والترتيب الهاتفي المسبق قبل الإقلاع بلا راديو. — *من الذاكرة لـAIM Chapter 4, Section 2؛ تحقق من الفقرة والخطوات.*
- [ ] في نموذج FAA يجوز الهبوط في مطار الفئة D مع تعطل الراديو في طيران بالرؤية إذا كان الطقس عند الحد الأساسي أو أعلى، وبقي الاتصال البصري مع البرج، وصدر تصريح الهبوط (الأخضر الثابت). — *تحقق في eCFR: 14 CFR 91.129(d) من الذاكرة.*
- [ ] حسب 91.185(b)، وهي للرحلات الآلية (IFR): إن فُقد الاتصال في ظروف الرؤية أو وُصل إليها بعده فالقاعدة الاستمرار بالرؤية والهبوط حين يكون ذلك عملياً؛ ولرحلة الرؤية هي نصيحة لا قاعدة. — *تحقق في eCFR: 14 CFR 91.185(b) وAIM Chapter 6, Section 4. النص يخص رحلات IFR التي تفقد الاتصال ويُطبَّق منطقه على رحلات VFR في AIM؛ وتفسير «عملياً» بأنه ليس بالضرورة أقرب مطار مأخوذ من ملاحظة تدقيق سابقة.*
- [ ] إشارات ICAO الضوئية قريبة من إشارات FAA. — *تعميم؛ لم يُقارن بالملحق الثاني لـICAO ولا بـAIP العراق.*
### P066 — تجنب التوغل على المدرج (draft)
- [ ] تعريف التوغل على المدرج وتصنيفه حسب السبب (خطأ طيار، خطأ مراقبة، خطأ مركبة أو شخص)، وأن أخطاء الطيارين نصيب كبير منه. — *من الذاكرة لـPHAK Chapter 14 وتعريف FAA/ICAO؛ تحقق من الصياغة ومن عبارة النصيب الكبير.*
- [ ] في نموذج FAA الحالي لا يسمح تصريح الدرج إلى مدرج بعبور أي مدرج آخر ولا بدخول مدرج الإقلاع، وكل عبور يحتاج تعليمات صريحة. — *تغيير إجرائي في FAA (نحو 2010) من الذاكرة؛ تحقق في AIM Chapter 4, Section 3.*
- [ ] في المطار ذي البرج لا يجوز التحرك على ممر أو مدرج أو الإقلاع أو الهبوط دون تصريح مناسب. — *تحقق في eCFR: 14 CFR 91.129(i) من الذاكرة.*
- [ ] خط التوقف (أضواء حمراء في الأرض) لا يُعبر مضاءً حتى مع تصريح، والأضواء الصفراء الوامضة عند خط الانتظار تنبيه لقرب المدرج. — *من الذاكرة لـAIM Chapter 2؛ تحقق من الفقرات.*
- [ ] توصيات استعمال الأضواء: أضواء الموقع والمنارة أثناء الدرج، وكل الأضواء الخارجية عند العبور، وأضواء الهبوط عند تصريح الإقلاع أو بدء الإقلاع في مطار بلا برج. — *من الذاكرة لـAIM Chapter 4, Section 3 (use of aircraft lights)؛ تحقق من النص الحالي ومن الأضواء المطلوبة عند الاصطفاف.*
- [ ] بعد الهبوط: لا تتوقف قبل تجاوز علامة الانتظار، ولا تنعطف إلى مدرج آخر، ولا تستدر على المدرج، ولا تنتقل إلى تردد الأرض وأنت عليه دون تعليمات. — *من الذاكرة لـAIM Chapter 4, Section 3 (exiting the runway after landing)؛ تحقق من الفقرة.*
### P067 — الاضطراب الناتج عن الأجنحة (draft)
- [ ] الفاصل {{fact:wake.low_approach_interval}} بعد اقتراب منخفض أو اقتراب ضائع أو لمس وإقلاع لطائرة كبيرة. — *الحقيقة مقترحة في content/facts.d/P067.json بحالة needs_review؛ من الذاكرة لـAIM (vortex avoidance procedures). تحقق.*
- [ ] الدوامات تبدأ عند رفع الأنف للإقلاع وتنتهي حين تلمس العجلة الأمامية الأرض، وتكون أقوى حين تكون الطائرة ثقيلة ونظيفة وبطيئة. — *من الذاكرة لـAIM Chapter 7 (vortex generation and strength) وPHAK Chapter 14؛ تحقق.*
- [ ] الطائرة التي جناحها أقصر من مجال دوران الدوامة تجد صعوبة أكبر في مقاومة الميلان المستحث. — *من الذاكرة لـAIM Chapter 7 (induced roll)؛ تحقق من الصياغة.*
- [ ] سلوك الدوامات: تنزل تحت المسار ثم يبطؤ نزولها وتضعف، وتتحرك جانبياً قرب الأرض، والريح الجانبية الخفيفة قد تبقي إحداها فوق منطقة الملامسة، والريح الخلفية الخفيفة المائلة تتطلب أقصى الحذر. — *من الذاكرة لـAIM Chapter 7 (vortex behavior)؛ أُسقطت القيم الرقمية عمداً. تحقق.*
- [ ] إجراءات التجنب الست كما وردت في الدرس. — *مترجمة ومكيّفة من الذاكرة لـAIM (vortex avoidance procedures)؛ تحقق من القائمة الحالية، وأُسقطت حالة المدرج الموازي القريب لأنها تحتاج مسافة محددة.*
- [ ] قبول معلومات الحركة أو تعليمات المتابعة أو الاقتراب البصري يعني أن الطيار يتحمل مسؤولية فاصل الاضطراب. — *من الذاكرة لـAIM Chapter 7 (pilot responsibility)؛ تحقق من الصياغة.*
- [ ] رقم القسم في AIM للاضطراب الناتج عن الأجنحة (Chapter 7, Section 4). — *ترتيب أقسام الفصل 7 تغيّر بين الإصدارات؛ تحقق من الإصدار الحالي.*
### P068 — تجنب الاصطدام وطرق المسح البصري (draft)
- [ ] كل حركة عين في المسح لا تتجاوز {{fact:scan.eye_movement_max}}، والتوقف عند كل قطاع {{fact:scan.dwell_min}} على الأقل. — *الحقيقتان مقترحتان في content/facts.d/P068.json بحالة needs_review؛ من الذاكرة لـAIM Chapter 8, Section 1. تحقق.*
- [ ] أغلب حوادث التصادم في الجو وقعت في طقس جيد ورؤية ممتازة وقرب المطارات. — *تعميم من الذاكرة لـPHAK Chapter 14 وAIM Chapter 8؛ تحقق من الصياغة في المصدر.*
- [ ] طريقتا المسح (من الجانب إلى الجانب، ومن الأمام إلى الجانب)، وقِصر النظر في الفراغ وعلاجه بالتركيز على شيء بعيد، وأن طائرة التصادم تبدو ثابتة ثم تكبر. — *من الذاكرة لـPHAK Chapter 14 وAIM Chapter 8, Section 1؛ تحقق من الفقرات.*
- [ ] في الطائرة ذات الجناح العالي يُرفع الجناح الذي في جهة الانعطاف لحظة قبل الانعطاف، ومنعطفات الاستطلاع قبل المناورات، وخفض الأنف أو الانعطاف الخفيف في الصعود. — *من الذاكرة لـAFH Chapter 1 وPHAK Chapter 14؛ تحقق.*
- [ ] عرض الحركة على الشاشة متعددة الوظائف لا يُظهر كل الطائرات وقد يتأخر، ووجوده يعتمد على تجهيز الطائرة. — *مبدأ عام لـADS-B In وTIS-B؛ تجهيز 172S NXi بعرض الحركة غير مؤكد ويعتمد على الطائرة (CRG). تحقق.*
- [ ] مبدأ الرؤية والتجنب في الظروف الجوية للرؤية. — *تحقق في eCFR: 14 CFR 91.113(b) من الذاكرة.*
### P069 — الفحص الخارجي قبل الطيران (draft)
- [ ] لا يُشغَّل المحرك بأقل من {{fact:oil.min_operate}}، وللرحلات الطويلة يُملأ نحو {{fact:oil.sump}}. — *الحد الأدنى حقيقة متحقق منها من IM؛ توصية التعبئة إلى سعة الحوض للرحلات الطويلة من الذاكرة لـIM Section 4. تحقق من POH الطائرة.*
- [ ] إن بقي مفتاح البطارية الاحتياطية على ARM عند إطفاء المفتاح الرئيسي تبقى شاشة الطيران الرئيسية تعمل على البطارية الاحتياطية فتستنزفها. — *من ملاحظة تدقيق سابقة ومن وصف STBY BATT في content/c172/cockpit.json؛ ترتيب المفتاحين في قائمة الفحص قبل الطيران لطائرات NXi غير متحقق منه (CAPCL وPOH).*
- [ ] بنود الفحص في كل منطقة وترتيب الدورة (المقصورة ثم الذيل فالجناح الأيمن فالمقدمة فالجناح الأيسر)، وإنزال القلابات بالمفتاح الرئيسي قبل الخروج إن طلبت القائمة ذلك. — *ملخص بكلماتنا من AFH Chapter 2 ومن الذاكرة لـIM Section 4 دون نسخ؛ يُطابق مع POH الطائرة وسنة صنعها.*
- [ ] مواقع الفتحات في 172S: الضغط الساكن على الجانب الأيسر من المقدمة، وأنبوب بيتو وخط تهوية الوقود تحت الجناح الأيسر، وفتحة منبه الانهيار في الحافة الأمامية للجناح الأيسر. — *متسقة مع الدروس P020 وP024 وP025، ومن الذاكرة لـIM Section 7؛ تحقق.*
- [ ] في نموذج FAA قائد الطائرة مسؤول عن تقرير أن الطائرة في حالة تسمح بالطيران الآمن. — *تحقق في eCFR: 14 CFR 91.7(b) و91.103 من الذاكرة.*
- [ ] انقطاع سلك تأريض المغناطيس قد يجعل المحرك قابلاً للتشغيل والمفتاح على OFF. — *من الذاكرة لـPHAK Chapter 7 وAFH Chapter 2؛ ينطبق على المغانيط، وطائرات الإشعال الإلكتروني المزدوج (من 2026 حسب بحث سابق) قد تختلف. تحقق.*
### P070 — فحص الوقود وأخذ العينات (draft)
- [ ] درجة الوقود الأشهر 100LL ولونها أزرق، ووقود النفاثات شفاف أو مائل إلى الصفرة ورائحته كالكيروسين. — *ألوان درجات الوقود غير موجودة في content/facts؛ تُطابق مع IM Section 2/8 وPHAK Chapter 7 وSSL28، ومع درجات الوقود الجديدة بلا رصاص المعتمدة بتعديلات.*
- [ ] نقاط التصريف تحت الخزانين وفي المواضع الأخرى كالمصفاة، وعددها ومواضعها يختلفان حسب سنة الصنع. — *متسق مع P020 وبطاقة fuel_sampler_drain؛ يُطابق مع IM Section 4 وPOH الطائرة.*
- [ ] ترك الوقود يستقر بعد التزود قبل أخذ العينة، وتحريك الجناحين وخفض الذيل لإيصال الماء المحبوس إلى نقاط التصريف. — *ممارسات من SSL28 وإرشادات أخرى من الذاكرة، بلا مدة محددة؛ تحقق واتبع POH.*
- [ ] العينة التي بلا لون قد تكون ماء كلها أو وقود نفاثات. — *مبدأ شائع في إرشادات أخذ العينات (SSL28 وAFH)؛ تحقق من الصياغة.*
- [ ] إجراءات التزود: سلك التأريض قبل فتح الغطاء، ولا تدخين، والمفاتيح مطفأة، وعدم الملء حتى الحافة في الحر، وملء الخزانات بعد آخر رحلة لتقليل التكثف. — *من الذاكرة لـPHAK Chapter 7 وAFH Chapter 2 وIM Section 8؛ تحقق من الصياغة في المصادر.*
- [ ] التخلص من العينة حسب تعليمات المطار والمشغل لا على أرض الساحة. — *ممارسة تختلف بين المشغلين والمطارات؛ لم تُربط بنص منشور.*
### P071 — إدارة حجرة القيادة وقوائم الفحص (draft)
- [ ] في نموذج FAA يتأكد قائد الطائرة أن كل راكب عرف كيف يربط حزام المقعد وحزام الكتف ويفكهما، وأُبلغ بربطهما في الدرج والإقلاع والهبوط. — *تحقق في eCFR: 14 CFR 91.107(a) من الذاكرة، وكذلك 91.105 لبقاء الطاقم في مقاعدهم بأحزمتهم.*
- [ ] التسليم المؤكد لأدوات التحكم بثلاث عبارات مع تأكيد بصري. — *من الذاكرة لـAFH Chapter 1؛ تحقق من الصياغة.*
- [ ] طرق استعمال القائمة: اقرأ ونفّذ على الأرض، والحركة المنظمة ثم المراجعة بالقائمة في الجو، والرجوع إلى آخر بند مؤكد بعد المقاطعة، وعناصر الذاكرة ثم القائمة في الطوارئ. — *من الذاكرة لـAFH Chapters 1–2 وPHAK Chapter 2؛ تحقق من الفقرات. إجراءات المدرسة قد تختلف.*
- [ ] عناصر مهمة ACS لإدارة حجرة القيادة: تثبيت الأشياء، وإحاطة الركاب، واستعمال القوائم المناسبة، وإدارة الأتمتة. — *ملخص من الذاكرة لـACS Area II, Task B (FAA-S-ACS-6C)؛ تحقق من العناصر الحالية.*
- [ ] المقعد الذي ينزلق للخلف في الإقلاع خطر معروف في طائرات 172، ويُتأكد من قفله في سكته. — *متسق مع الدرس P018 ومصدر CASA-SEAT؛ تحقق.*
### P072 — تشغيل المحرك بحقن الوقود (draft)
- [ ] التحضير للمحرك البارد في 172S: تشغيل المضخة الإضافية، وتقديم الخليط لحظات حتى يظهر تدفق الوقود، ثم قطع الخليط وإطفاء المضخة؛ والمحرك الساخن لا يحتاج إلى تحضير في الغالب. — *ملخص بكلماتنا لقائمة IM Section 4 وCAPCL من الذاكرة؛ طابق الخطوات ومدة التقديم وإجراء التشغيل الساخن مع POH الطائرة (ومنها طائرات NXi).*
- [ ] تشغيل المحرك المغمور: المضخة مطفأة، والخليط على قطع الخمول، والخانق مفتوح كثيراً، ثم الخليط إلى الغني والخانق للخلف فور الاشتغال. — *منطق شائع ومذكور في ملاحظة IM Section 4 من الذاكرة؛ تحقق من الصياغة ومقدار فتح الخانق في POH.*
- [ ] حدود مدة إدارة بادئ التشغيل وفترة التبريد، والمدة التي يجب أن يرتفع خلالها ضغط الزيت بعد الاشتغال، والحاجة إلى التسخين المسبق في البرد. — *ذُكرت بلا أرقام لأنها غير موجودة في content/facts؛ تحقق منها في IM Section 4 وPOH الطائرة.*
- [ ] تنبيه LOW VOLTS يظهر حين ينخفض الجهد تحت {{fact:elec.low_volts}}. — *القيمة من IM 2004 (تنبيه VOLTS في اللوحة التناظرية)؛ طابق اسم التنبيه وعتبته مع POH طائرات NXi.*
- [ ] طرازات 172N/P تعمل بمحرك بكاربوريتر ومضخة تحضير يدوية، وإجراءات التشغيل فيها مختلفة. — *كل ادعاء عن 172N/P needs_review حسب دليل الأسلوب؛ تحقق من POH الطرازين.*
- [ ] صار الإشعال الإلكتروني المزدوج قياسياً في طائرات Skyhawk الجديدة منذ {{fact:eis.skyhawk_standard_year}}، وقد يختلف فيها مفتاح التشغيل وخطواته. — *سنة Skyhawk (eis.skyhawk_standard_year) مقترحة needs_review من TXTEIS؛ شكل المفتاح مع الإشعال الإلكتروني needs_review في حزمة الكاتب.*
- [ ] مكان مفتاح مضخة الوقود الإضافية في صف المفاتيح في لوحة NXi. — *نقطة القمرة electrical_switches تذكر أن وجوده في الصف نفسه قيد التحقق (يظهر في لوحات NAV III).*
- [ ] تيار بادئ التشغيل يسبب تذبذب الجهد، ولذلك تُشغَّل الإلكترونيات بعد استقرار المحرك. — *منطق القائمة كما في وصف نقطة القمرة avionics_switch؛ تحقق من شرح IM Section 7 أو PHAK Chapter 7.*
- [ ] يشرح AFH التشغيل بتدوير المروحة باليد ويشترط التدريب وشخصاً مؤهلاً على أدوات التحكم. — *من الذاكرة لـAFH Chapter 2 (FAA-H-8083-3C)؛ تحقق من الفقرة.*
### P073 — الدرج على الأرض (draft)
- [ ] الإرشاد الشائع في التدريب سرعة درج تقارب مشي إنسان مسرع. — *يرد في AOPA Flight Training ودليل مدربي هيئة نيوزيلندا حسب البحث (batch-18)، ولم يوجد في نص AFH Chapter 2؛ تحقق قبل نسبته إلى AFH.*
- [ ] أوضاع عجلة التحكم في الدرج: نحو الريح ودفة الارتفاع قرب الوسط في الريح الأمامية الجانبية، وبعيداً عن الريح ومدفوعة للأمام في الخلفية الجانبية، لطائرة بعجلة أمامية. — *ملخص من الذاكرة لشكل AFH Chapter 2 عن الدرج في الريح؛ تحقق من الشكل والفصل في الطبعة 3C.*
- [ ] فحص أجهزة الطيران في منعطفات الدرج: تغير الاتجاه في مؤشر الوضع الأفقي والبوصلة، وحركة مؤشر الانزلاق إلى خارج المنعطف، وثبات مؤشر الموقف. — *ممارسة تدريبية شائعة؛ تحقق من ورودها في AFH Chapter 2 أو قائمة POH، ومن سلوك مؤشر الانزلاق في شاشات NXi.*
- [ ] عناصر مهمة ACS للدرج: اختبار الفرامل، والتحكم بالاتجاه والسرعة دون قدرة أو فرملة زائدة، وأوضاع أدوات التحكم للريح، والالتزام بالعلامات والتعليمات. — *ملخص من الذاكرة لـACS Area II, Task D (FAA-S-ACS-6C)؛ تحقق من العناصر الحالية.*
- [ ] لا عبور لعلامة الانتظار دون إذن صريح في المطار المراقب، والنظر في الاتجاهين وإعلان النية في المطار غير المراقب. — *نموذج FAA (AIM وPHAK Chapter 14)؛ أنظمة سلطة الطيران المحلية مثل سلطة الطيران المدني العراقية قد تختلف.*
### P074 — فحص ما قبل الإقلاع (draft)
- [ ] دورات فحص المغانيط {{fact:runup.rpm}}، وأقصى هبوط لكل مغناطيس {{fact:runup.mag_drop_max}}، وأقصى فرق بين الهبوطين {{fact:runup.mag_diff_max}}. — *الحقائق مقترحة في content/facts.d/E071.json بحالة needs_review من الذاكرة؛ تحقق في IM Section 4 وPOH الطائرة.*
- [ ] القلابات للإقلاع في 172S من صفر حتى {{fact:flaps.setting_10}} حسب POH ونوع الإقلاع. — *من الذاكرة لـIM Section 4 (الإقلاع العادي والقصير)؛ تحقق من مطابقته لـPOH طائرات NXi.*
- [ ] تسلسل قائمة ما قبل الإقلاع بكلماتنا: المقاعد والأبواب، وأدوات التحكم، والأجهزة، والوقود والخليط، والموازنة، ثم التشغيل الأرضي، والخمول، والترددات، والطيار الآلي، والقلابات، والأضواء. — *ملخص من الذاكرة لقائمة IM Section 4؛ قد يختلف الترتيب والبنود في POH طائرات NXi وفي قائمة المدرسة.*
- [ ] إمكان محاولة تنظيف الشمعة المتسخة حسب POH ثم إعادة الفحص. — *من الدرس P022 وIM من الذاكرة؛ تحقق من الإجراء في POH.*
- [ ] عناصر مهمة ACS لفحص ما قبل الإقلاع: معرفة سبب كل بند، والمكان المناسب، وتقسيم الانتباه، والتأكد من المحرك والتهيئة، وخطر تغيير المدرج المفاجئ. — *ملخص من الذاكرة لـACS Area II, Task F (FAA-S-ACS-6C)؛ تحقق من العناصر الحالية.*
### P075 — ما بعد الهبوط والإيقاف والتأمين (draft)
- [ ] يوصي AIM بالاستماع إلى تردد الطوارئ {{fact:com.emergency_vhf}} قبل إيقاف المحرك أو إطفاء الإلكترونيات، للتأكد أن جهاز ELT لم يعمل بالخطأ. — *الحقيقة com.emergency_vhf مقترحة في facts.d/P060.json بحالة needs_review؛ والتوصية من الذاكرة لـAIM Chapter 6, Section 2؛ تحقق من الفقرة.*
- [ ] حد انعطاف العجلة الأمامية عند السحب بمركبة في IM {{fact:tow.nose_turn_limit}} لكل جهة، وتطبيقه على السحب باليد اجتهاد. — *الحقيقة مقترحة في facts.d/E023.json بحالة needs_review من الذاكرة؛ تحقق في IM Section 8.*
- [ ] تسلسل الإيقاف بكلماتنا: فرامل الوقوف، والخانق إلى الخمول، وإطفاء المعدات والإلكترونيات، ثم الخليط إلى القطع، ثم الإشعال على OFF، ثم المفتاح الرئيسي والبطارية الاحتياطية. — *ملخص من الذاكرة لقائمة IM Section 4 وCAPCL؛ طابقه مع POH طائرات NXi (ومنها دورات الخمول قبل الإيقاف).*
- [ ] بنود ما بعد الهبوط: القلابات للأعلى، والأضواء، وتسخين البيتو، والمرسل المجيب حسب تعليمات المطار. — *ملخص من الذاكرة؛ تحقق من قائمة IM Section 4. ووضع المرسل المجيب على الأرض يتبع AIM وتعليمات السلطة المحلية.*
- [ ] الطائرة خارج المدرج حين تتجاوز كلها علامة الانتظار، ولا يُغيَّر التردد إلى المراقبة الأرضية قبل الخروج ما لم يُطلب. — *نموذج FAA (AIM Chapter 4, Section 3 وPHAK Chapter 14) من الذاكرة؛ أنظمة سلطة الطيران المحلية مثل سلطة الطيران المدني العراقية قد تختلف.*
- [ ] الإيقاف بقطع الخليط لا يترك في الأسطوانات وقوداً غير محترق يجعل تحريك المروحة أخطر. — *شرح تعليمي شائع؛ تحقق من صياغته في AFH Chapter 2 أو PHAK Chapter 7.*
- [ ] عناصر مهمة ACS لما بعد الهبوط: تجنب التوغل، والوقوف في مكان مناسب، والقائمة، والفحص بعد الطيران وتسجيل العيوب، والتأمين. — *ملخص من الذاكرة لـACS Area XII, Task A (FAA-S-ACS-6C)؛ تحقق من العناصر الحالية.*
- [ ] تُختم قائمة تأمين الطائرة في POH بوضع منتقي الوقود على خزان واحد (LEFT أو RIGHT) حتى لا ينتقل الوقود بين الخزانين. — *من تقرير التدقيق batch-18 كما يعرف قائمة 172S؛ تحقق في IM Section 4 وPOH طائرة NXi.*
### P076 — الإقلاع والصعود العادي (draft)
- [ ] رفع الأنف في الإقلاع العادي عند {{fact:speed.rotate_normal}}، والصعود بعد الإقلاع بسرعة {{fact:speed.takeoff_climb}}. — *الحقيقتان مقترحتان في content/facts.d/P076.json بحالة needs_review من الذاكرة لقائمة IM Section 4؛ تحقق منهما ومن POH طائرات NXi.*
- [ ] القلابات للإقلاع العادي في 172S من صفر حتى {{fact:flaps.setting_10}}، ولا يُعتمد الإقلاع بأكثر من ذلك. — *من الذاكرة لملاحظة إعدادات القلابات في IM Section 4؛ تحقق من النص ومن POH طائرات NXi.*
- [ ] فحص الدورات بكامل الخانق في بداية درج الإقلاع ومقارنتها بالمدى الثابت {{fact:engine.static_rpm}}. — *المدى من IM للتشغيل الثابت؛ ربطه بفحص درج الإقلاع اجتهاد تعليمي كما في الدرس P041، فطابقه مع IM Section 4 (فحص القدرة في الإقلاع).*
- [ ] سرعات الصعود وسرعة الصعود في الطريق وسرعتا عطل المحرك بعد الإقلاع مأخوذة من IM إصدار 2004. — *مطابقة سرعات IM 2004 لـPOH طائرات NXi الحالية قيد التحقق (needs_review_seed).*
- [ ] رقم فصل AFH للطوارئ (الفصل 18 في FAA-H-8083-3C). — *من الذاكرة؛ تحقق من فهرس الطبعة 3C.*
### P077 — الاقتراب والهبوط العادي (draft)
- [ ] إضافة نصف فرق العصف إلى سرعة الاقتراب العادية في الريح العاصفة — *منسوبة إلى AFH؛ تحقق من النص وموضعه في FAA-H-8083-3C الفصل 9*
- [ ] سرعات الاقتراب وحدود سرعة إنزال القلّابات وسرعة إعادة المحاولة مأخوذة من IM إصدار 2004 — *تحقق من مطابقتها لـPOH طائرات 172S الحالية بنظام G1000 NXi*
- [ ] إعادة المحاولة: القدرة الكاملة، ثم القلّابات إلى {{fact:flaps.setting_20}} والصعود بسرعة {{fact:speed.balked_landing}}، ثم إلى {{fact:flaps.setting_10}} حتى تجاوز العوائق، ثم سحبها كاملة بعد بلوغ ارتفاع آمن وسرعة كافية — *ملخّص بكلماتنا لإجراء الهبوط المرفوض في IM القسم 4؛ يُطابَق مع قائمة POH الحالية (ومنها السرعة المطلوبة قبل السحب الكامل) ومع الدرس P084*
- [ ] طرازات 172N/P تعمل بمحرك بكاربوريتر، وقد تطلب قائمة ما قبل الهبوط فيها تسخين الكاربوريتر — *كل ادعاء عن 172N/P needs_review حسب دليل الأسلوب؛ تحقق من POH الطرازين قبل النشر. (طراز محرك 172S مكتوب باسمه، وهذا مسموح)*
### P078 — الإقلاع والهبوط مع رياح مستعرضة (draft)
- [ ] يذكر IM أن الإقلاع في ريح مستعرضة قوية يكون بأقل قلابات يسمح بها طول المدرج، مع تسارع إلى سرعة أعلى قليلاً من المعتاد ثم مغادرة الأرض بحزم، ثم انعطاف متناسق نحو الريح. — *ملخص بكلماتنا من الذاكرة للإجراءات الموسعة في IM Section 4؛ تحقق من النص ومن POH طائرات NXi.*
- [ ] يذكر IM أن طريقة الجناح المنخفض تعطي أفضل تحكم، وأن الهبوط في ريح قوية يكون بأقل قلابات يكفيها طول المدرج، وأن اهتزازاً خفيفاً في دفة الارتفاع قد يُحس مع دواسة كاملة والقلابات فوق {{fact:flaps.setting_20}} دون أثر على التحكم. — *من الذاكرة للإجراءات الموسعة في IM Section 4 (الهبوط بريح مستعرضة)؛ تحقق من النص.*
- [ ] زيادة سرعة الاقتراب بجزء من فرق الهبّات كما يشرح AFH. — *AFH Chapter 9 يذكر نصف فرق الهبّات حسب الدرسين P044 وP077؛ تحقق من النص في الطبعة 3C.*
- [ ] عناصر الريح المستعرضة مدمجة في مهمتي ACS للإقلاع والهبوط العاديين (Area IV, Tasks A and B). — *من الذاكرة لـFAA-S-ACS-6C؛ الكتالوج لا يذكر ACS لهذا الدرس، فبقي الحقل acs فارغاً. تحقق من العناصر.*
### P079 — الإقلاع من أرض لينة (draft)
- [ ] يذكر IM للإقلاع من أرض لينة أو وعرة قلابات {{fact:flaps.setting_10}} ومغادرة الأرض مبكراً بوضع ذيل منخفض قليلاً، ثم التسوية للتسارع إن لم يكن أمام الطائرة عائق. — *من الذاكرة للإجراءات الموسعة في IM Section 4؛ تحقق من النص ومن POH طائرات NXi.*
- [ ] جدول أداء الإقلاع في POH فيه تصحيح للعشب الجاف ولا يغطي الطين أو الرمل أو الثلج. — *متسق مع الدرس P041 وتقرير batch-15؛ تحقق من ملاحظات جدول IM Section 5.*
- [ ] عناصر مهمة ACS للإقلاع من أرض لينة: الدرج دون توقف، والقدرة أثناء الحركة، ونقل الوزن إلى الجناحين، ومغادرة الأرض بأقل سرعة، والتسارع في التأثير الأرضي إلى VX أو VY. — *ملخص من الذاكرة لـACS Area IV, Task C (FAA-S-ACS-6C)؛ تحقق من العناصر الحالية.*
- [ ] الطين المتراكم في أغطية العجلات يعيق دورانها، فتُتفقد بعد الأرض الموحلة. — *ممارسة تشغيلية شائعة؛ تحقق من ذكرها في AFH أو IM.*
### P080 — الهبوط على أرض لينة (draft)
- [ ] يذكر AFH أن القلابات تساعد على الملامسة بأقل سرعة فيُفضَّل استعمالها حين يكون ذلك عملياً، وأن سحبها أثناء الدرج بعد الهبوط على أرض لينة لا يُنصح به عادة. — *من الذاكرة لـAFH Chapter 9 (soft-field approach and landing)؛ تحقق من النص في الطبعة 3C.*
- [ ] يذكر AFH أن قليلاً من القدرة أثناء التسوية والملامسة يجعل النزول الأخير أنعم ويساعد على إبقاء الأنف مرتفعاً. — *من الذاكرة لـAFH Chapter 9؛ تحقق من الصياغة.*
- [ ] جدول الهبوط في POH لا يغطي الطين والرمل والثلج. — *متسق مع تقرير batch-15 (ملاحظات الجدول للريح والعشب الجاف فقط)؛ تحقق من ملاحظات جدول IM Section 5.*
- [ ] عناصر مهمة ACS للهبوط على أرض لينة: اقتراب مستقر، وملامسة هادئة بلا انجراف على خط المنتصف، وأدوات التحكم في وضعها وسرعة كافية للدرج على الأرض اللينة. — *ملخص من الذاكرة لـACS Area IV, Task D (FAA-S-ACS-6C)؛ تحقق من العناصر الحالية.*
- [ ] سرعات الاقتراب في 172S مأخوذة من IM إصدار 2004. — *مطابقة سرعات IM 2004 لـPOH طائرات NXi الحالية قيد التحقق (needs_review_seed).*
### P081 — الإقلاع من مدرج قصير (draft)
- [ ] سحب القلابات ببطء بعد {{fact:speed.flap_retract_short_to}} في الإقلاع القصير. — *الحقيقة مقترحة في content/facts.d/P081.json بحالة needs_review من الذاكرة لقائمة IM Section 4؛ تحقق منها ومن POH طائرات NXi.*
- [ ] سرعة تجاوز العائق {{fact:speed.short_takeoff_50ft}} قيمة الوزن الأقصى {{fact:weight.max_takeoff_landing}}، وجداول الأوزان الأخف تذكر سرعات أدنى. — *حسب ملاحظة الحقيقة وتقرير batch-14؛ السرعات لكل وزن غير مضافة كحقائق، فتحقق منها في IM Section 5.*
- [ ] يذكر IM للإقلاع القصير قلابات {{fact:flaps.setting_10}} ووضع ذيل منخفض قليلاً، والصعود بسرعة تجاوز العائق حتى تجاوز كل العوائق. — *ملخص بكلماتنا من الذاكرة لقائمة IM Section 4؛ تحقق من النص ومن POH طائرات NXi.*
- [ ] فحص الدورات بكامل الخانق قبل تحرير الفرامل ومقارنتها بالمدى الثابت {{fact:engine.static_rpm}}. — *المدى من IM للتشغيل الثابت؛ ربطه بخطوة الإقلاع القصير اجتهاد تعليمي كما في الدرس P041، فطابقه مع IM Section 4.*
- [ ] عناصر مهمة ACS للإقلاع القصير: استعمال المدرج كله، والتأكد من القدرة، ورفع الأنف عند السرعة الموصى بها، والصعود بسرعة تجاوز العائق ضمن التفاوت حتى تجاوزه. — *ملخص من الذاكرة لـACS Area IV, Task E (FAA-S-ACS-6C)؛ التفاوت بالأرقام لم يُذكر لأنه غير موجود في content/facts.*
### P082 — الهبوط على مدرج قصير (draft)
- [ ] تسلسل الهبوط القصير في IM بكلماتنا: الاقتراب {{fact:speed.approach_noflap}} قبل القلابات الكاملة، ثم القلابات {{fact:flaps.setting_30}} وسرعة {{fact:speed.short_approach}} حتى التسوية، وتقليل القدرة إلى الخمول بعد تجاوز العائق، وملامسة على العجلتين الرئيسيتين، وفرملة قوية، وسحب القلابات بعد الملامسة. — *ملخص من الذاكرة لقائمة IM Section 4؛ تحقق من الترتيب والنص ومن POH طائرات NXi.*
- [ ] جدول مسافة الهبوط في IM لوزن واحد هو {{fact:weight.max_takeoff_landing}}، بقلابات كاملة وقدرة مسحوبة وفرملة قصوى على مدرج معبّد جاف، مع ملاحظات للريح والعشب ولا تصحيح للمدرج المبتل. — *متسق مع الدرس P042 وتقرير batch-15؛ تحقق من ملاحظات IM Section 5.*
- [ ] إعادة المحاولة: القدرة الكاملة، ثم القلابات إلى {{fact:flaps.setting_20}} والصعود بسرعة {{fact:speed.balked_landing}}، ثم إلى {{fact:flaps.setting_10}} حتى تجاوز العوائق، ثم سحبها كاملة بعد ارتفاع آمن وسرعة كافية. — *متسق مع الدرس P077 (بعد تدقيقه)؛ يُطابَق مع قائمة الهبوط المرفوض في IM Section 4 ومع الدرس P084.*
- [ ] زيادة سرعة الاقتراب بجزء من فرق الهبّات كما يشرح AFH. — *AFH Chapter 9 يذكر نصف فرق الهبّات حسب الدرسين P044 وP077؛ تحقق من النص في الطبعة 3C.*
- [ ] عناصر مهمة ACS للهبوط القصير: السرعة والتهيئة الموصى بهما، واقتراب مستقر، وملامسة على النقطة المحددة أو بعدها بمسافة قصيرة، وفرملة للتوقف في أقصر مسافة آمنة. — *ملخص من الذاكرة لـACS Area IV, Task F (FAA-S-ACS-6C)؛ مسافة التفاوت لم تُذكر لأنها غير موجودة في content/facts.*
### P083 — الانزلاق الأمامي للهبوط (draft)
- [ ] يذكر IM في شرح الهبوط العادي توصية بتجنب الانزلاق الحاد مع قلابات أكثر من {{fact:flaps.setting_20}} بسبب ميل طفيف لاهتزاز دفة الارتفاع مع بعض تركيبات السرعة وزاوية الانزلاق وموقع مركز الثقل، وهي ليست حداً في قسم الحدود. — *من الذاكرة لنص IM Section 4 (Normal Landing)؛ لم يُتحقق من النص ولا من وجود لوحة تحذير أو حد في Section 2 لطائرات 172S الحالية (NXi). تحقق في IM وPOH قبل النشر.*
- [ ] يحذّر IM من إطالة الطيران غير المتناسق (انزلاق أو انحراف) حين يكون الوقود قليلاً في الخزان المستعمل، لأن مخرج الخزان قد ينكشف. — *من الذاكرة لملاحظة في IM Section 7 (Fuel System) أو Section 2؛ لم تُذكر كمية الوقود ولا المدة لأنهما غير موجودتين في content/facts. تحقق من النص وموضعه.*
- [ ] مؤشر السرعة في بعض الطائرات قد يخطئ كثيراً أثناء الانزلاق بسبب موقع أنبوب بيتو وفتحة الضغط الساكن. — *منسوبة إلى AFH الفصل 9؛ مقدار الخطأ في 172S غير معروف لنا، فلم يُذكر. تحقق من الصياغة في FAA-H-8083-3C.*
- [ ] عناصر مهمة ACS للانزلاق الأمامي: اختيار نقطة الملامسة، والتهيئة الصحيحة، والدخول والخروج بسلاسة، وربط جهة الانزلاق بالريح المستعرضة والانتقال إلى الانزلاق الجانبي، والملامسة بالسرعة والوضع المناسبين بلا انجراف وعلى خط المنتصف. — *ملخص من الذاكرة لـACS Area IV, Task M (FAA-S-ACS-6C)؛ مسافة التفاوت عن النقطة المحددة لم تُذكر لأنها غير موجودة في content/facts.*
- [ ] الانزلاق مفيد خاصة في الطائرات التي لا قلابات فيها، والخروج منه بتسوية الجناحين وتحرير الدواسة معاً وبنعومة، والتحرير المفاجئ يدير الأنف بسرعة وقد يزيد السرعة. — *إعادة صياغة من AFH الفصل 9 بكلماتنا؛ تحقق من النص في الطبعة 3C.*
### P084 — إعادة المحاولة / الهبوط المرفوض (draft)
- [ ] الهبوط المرفوض في IM بكلماتنا: القدرة الكاملة، ثم القلابات إلى {{fact:flaps.setting_20}} والصعود بسرعة {{fact:speed.balked_landing}}، ثم إلى {{fact:flaps.setting_10}} مع سرعة آمنة حتى تجاوز العوائق، ثم سحبها كاملة بحذر بعد ارتفاع آمن وسرعة كافية والتسارع إلى سرعة الصعود العادية. — *ملخص من الذاكرة لقائمة IM Section 4 وشرحها الموسع، متسق مع P077 وP082؛ السرعة المطلوبة قبل السحب الكامل لم تُذكر لأنها غير موجودة في content/facts. طابقه مع POH طائرات NXi.*
- [ ] ترتيب AFH لإعادة المحاولة: القدرة ثم الوضع ثم التهيئة، والقرار المبكر أفضل، والابتعاد إلى جانب المدرج بعد استقرار الصعود لرؤية الحركة. — *من الذاكرة لـAFH الفصل 9 (FAA-H-8083-3C)؛ تحقق من الصياغة.*
- [ ] زر GA يضع مرشد الطيران في نمط إعادة المحاولة ولا يضيف القدرة. — *وصف نقطة القمرة ga_button يحمل needs_review عن فصل الطيار الآلي؛ لم يُطابَق سلوك الزر مع POH وملحق الطيار الآلي لطائرة 172 NXi.*
- [ ] عناصر مهمة ACS لإعادة المحاولة: قرار في وقته، وقدرة الإقلاع فوراً، ووضع الصعود بسرعة أفضل زاوية أو أفضل معدل، وسحب القلابات في وقته، والحفاظ على المسار، والالتزام بالمراقبة، واستعمال قائمة الفحص. — *ملخص من الذاكرة لـACS Area IV, Task N (FAA-S-ACS-6C)؛ تفاوت السرعة لم يُذكر لأنه غير موجود في content/facts.*
- [ ] سرعتا أفضل معدل وأفضل زاوية صعود {{fact:speed.vy_sl}} و{{fact:speed.vx_sl}} عند مستوى البحر بعد سحب القلابات. — *من IM إصدار 2004 وللتدريب فقط؛ طابقها مع POH طائرات NXi الحالية.*
### P085 — الاقتراب المستقر وإدارة الطاقة (draft)
- [ ] تقسيم AFH للمسؤوليات: الخانق يتحكم في مجموع الطاقة، ودفة الارتفاع توزعها بين السرعة والارتفاع. — *من الذاكرة لـAFH الفصل 4 (FAA-H-8083-3C)؛ تحقق من الصياغة والموضع.*
- [ ] حالات الطاقة الأربع في الاقتراب وتصحيح كل منها (عالٍ وسريع، منخفض وبطيء، عالٍ وبطيء، منخفض وسريع). — *عرض تعليمي بكلماتنا مستوحى من AFH الفصلين 4 و9؛ لم يُطابَق مع جدول أو شكل محدد في الطبعة 3C.*
- [ ] شرح منطقة الأمر المعكوس منسوب إلى AFH الفصل 4 وPHAK الفصل 11. — *موضع الشرح في طبعتي AFH 3C وPHAK 25C من الذاكرة؛ تحقق من الفصلين.*
- [ ] معايير الاقتراب المستقر كما وردت في الدرس، والبوابة يحددها المدرب دون رقم. — *ملخص بكلماتنا لـAFH الفصل 9؛ لم يُذكر ارتفاع للبوابة لأنه غير موجود في content/facts ويختلف بين المدارس.*
- [ ] سهم الاتجاه على شريط السرعة يبيّن السرعة المتوقعة بعد ثوانٍ قليلة. — *وصف عام من PHAK الفصل 8 ووصف نقطة القمرة airspeed_tape؛ المدة الدقيقة في G1000 NXi لم تُذكر وتحتاج مطابقة مع CRG.*
### P086 — الطيران المستقيم والانعطاف والصعود والهبوط (draft)
- [ ] يعتمد AFH التدريب المتكامل (المراجع الخارجية أساساً والأجهزة للتدقيق)، وترتيب الموازنة: الوضع، ثم استقرار السرعة، ثم الموازنة. — *من الذاكرة لـAFH الفصل 3 (FAA-H-8083-3C)؛ تحقق من الصياغة.*
- [ ] فئات الميلان الثلاث (خفيف ومتوسط وحاد) وسلوك الطائرة في كل منها. — *من AFH الفصل 3؛ الحدود العددية للفئات لم تُذكر لأنها غير موجودة في content/facts. تحقق من النص.*
- [ ] بدء الخروج من الانعطاف قبل الاتجاه المطلوب بمقدار يقارب نصف زاوية الميلان. — *قاعدة تقريبية تدريبية منسوبة إلى AFH من الذاكرة؛ تحقق من وجودها وصياغتها في الفصل 3.*
- [ ] السرعات {{fact:speed.vy_sl}} و{{fact:speed.vx_sl}} و{{fact:speed.climb_normal}} و{{fact:speed.best_glide}} والقوس الأصفر {{fact:speed.arc_yellow}}. — *من IM إصدار 2004 وللتدريب فقط؛ طابقها مع POH طائرات NXi الحالية.*
### P087 — الانعطافات الحادة (draft)
- [ ] معايير ACS للانعطاف الحاد: ميلان {{fact:acs.steep_turn_bank}} تقريباً بتفاوت {{fact:acs.steep_turn_bank_tol}}، والارتفاع {{fact:acs.altitude_tol}}، والسرعة {{fact:acs.airspeed_tol}}، والخروج على اتجاه الدخول {{fact:acs.heading_tol}}، وسرعة الدخول سرعة المصنّع أو ما لا يتجاوز سرعة المناورة، ودورة في كل جهة. — *حقائق مقترحة بحالة needs_review في content/facts.d/P087.json، من الذاكرة لـFAA-S-ACS-6C Area V, Task A؛ تحقق منها ومن أدنى ارتفاع للمناورة (لم يُذكر رقم).*
- [ ] معامل الحمل نحو {{fact:phak.lf_bank_45}} عند الميلان {{fact:acs.steep_turn_bank}}. — *قيمة محسوبة (1 ÷ جيب تمام الميلان) مقترحة بحالة needs_review؛ تحقق من الجدول في PHAK الفصل 5.*
- [ ] سرعة المناورة {{fact:speed.va_1900}} عند {{fact:weight.va_table_low}}. — *الحقيقة weight.va_table_low بحالة needs_review (من الدرس P015)؛ تحقق من جدول IM Section 2.*
- [ ] تصحيح فقد الارتفاع في AFH: تقليل الميلان أولاً ثم رفع الأنف ثم إعادة الميلان، واختلاف صورة الأنف بين الجهتين بسبب موضع المقعد، والخروج قبل الاتجاه بنحو نصف زاوية الميلان. — *من الذاكرة لـAFH الفصل 10 (FAA-H-8083-3C)؛ تحقق من الصياغة.*
- [ ] نظام ESP قد يضع قوة خفيفة على المقود نحو تقليل الميلان في الميلان الحاد. — *وصف عام لنظام ESP (انظر P034)؛ زاوية بدء عمله في 172 لم تُطابَق مع CRG وملحق POH ولم تُذكر.*
### P088 — مناورات المرجع الأرضي (draft)
- [ ] معايير ACS لمناورات المرجع الأرضي: يختار الفاحص مناورة على الأقل، والدخول على ارتفاع {{fact:acs.ground_ref_alt_agl}}، والارتفاع {{fact:acs.altitude_tol}}، والسرعة {{fact:acs.airspeed_tol}}. — *حقائق مقترحة بحالة needs_review في content/facts.d/P087.json وP088.json، من الذاكرة لـFAA-S-ACS-6C Area V, Task B؛ تحقق منها.*
- [ ] يوصي AFH بالدخول في الانعطافات والريح خلفك، وباختيار بُعد يجعل أشد ميلان معتدلاً. — *من الذاكرة لـAFH الفصل 7؛ الحد الأعلى العددي للميلان لم يُذكر لأنه غير موجود في content/facts. تحقق من النص في FAA-H-8083-3C.*
- [ ] الإحالة إلى الارتفاعات الدنيا الآمنة في 14 CFR 91.119 دون أرقام. — *تحقق في eCFR؛ وأنظمة سلطة الطيران المحلية (مثل سلطة الطيران المدني العراقية) قد تختلف.*
### P089 — الطيران البطيء (draft)
- [ ] معايير ACS للطيران البطيء: الدخول على ارتفاع تكتمل عنده المناورة فوق {{fact:acs.slow_stall_min_agl}}، والارتفاع {{fact:acs.altitude_tol}}، والاتجاه {{fact:acs.heading_tol}}، والسرعة {{fact:acs.slow_flight_speed_tol}}، والميلان المحدد {{fact:acs.slow_stall_bank_tol}}، ودون إنذار انهيار. — *حقائق مقترحة بحالة needs_review في content/facts.d/P087.json وP089.json، من الذاكرة لـFAA-S-ACS-6C Area VII, Task A؛ تحقق منها.*
- [ ] في الطيران البطيء تُصحح الارتفاع أساساً بالقدرة، والسرعة أساساً بوضع الأنف. — *صياغة تدريبية شائعة منسوبة إلى AFH الفصل 5 من الذاكرة؛ تحقق من النص في FAA-H-8083-3C.*
- [ ] الخروج: القدرة الكاملة، ثم الأنف بما يحفظ الارتفاع، ثم سحب القلابات على مراحل ({{fact:flaps.setting_20}} ثم {{fact:flaps.setting_10}} ثم كاملة) مع ازدياد السرعة. — *تطبيق لمنطق الهبوط المرفوض في IM Section 4، لا قائمة خاصة بالطيران البطيء في IM؛ تحقق من تسلسل المدرسة ومن AFH الفصل 5.*
- [ ] حماية السرعة المنخفضة في ESP تعمل تحت {{fact:esp.low_speed_protection}} وتدفع الأنف بلطف نحو الأسفل. — *من CAP172S ووصف P034؛ سلوك ESP في الطيران البطيء التدريبي وإمكانية إيقافه لم يُطابَقا مع ملحق POH لطائرة 172.*
- [ ] بداية القوسين الأبيض والأخضر سرعتا الانهيار بالقلابات الكاملة وبلا قلابات عند الوزن الأقصى. — *متسق مع P024 وP025؛ تعريف علامات المؤشر من IM Section 2 للتدريب فقط، وطابقه مع POH طائرات NXi.*
### P090 — الانهيار بدون قدرة (draft)
- [ ] معايير ACS للانهيار بدون قدرة: الدخول من نزول مستقر بتهيئة الاقتراب أو الهبوط، والاستعادة فوق {{fact:acs.slow_stall_min_agl}}، والاتجاه {{fact:acs.heading_tol}} أو ميلان حتى {{fact:acs.stall_max_bank}} بتفاوت {{fact:acs.slow_stall_bank_tol}}، والتعرف على العلامات ثم الاستعادة فوراً بعد اكتمال الانهيار. — *حقائق مقترحة بحالة needs_review في content/facts.d/P087.json وP089.json وP090.json، من الذاكرة لـFAA-S-ACS-6C Area VII, Task B؛ تحقق منها.*
- [ ] ترتيب الاستعادة في AFH: فصل الطيار الآلي، ثم خفض زاوية الهجوم (مع الموازنة نحو الأسفل إن لزم)، ثم تسوية الجناحين، ثم القدرة، ثم العودة إلى المسار. — *من الذاكرة لإجراء استعادة الانهيار في AFH الفصل 5 (FAA-H-8083-3C)؛ متسق مع P025. تحقق من الصياغة.*
- [ ] تقليل القلابات بعد الاستعادة إلى {{fact:flaps.setting_20}} ثم {{fact:flaps.setting_10}} ثم كاملة. — *تطبيق لمنطق الهبوط المرفوض في IM Section 4؛ لا قائمة استعادة انهيار بهذا التسلسل في IM حسب علمنا. تحقق من POH وإجراء المدرسة.*
- [ ] الدوران اللولبي المقصود غير مسموح في الفئة العادية. — *من الذاكرة لحدود المناورات في IM Section 2؛ تحقق من النص في POH طائرتك. لم يُذكر أي اعتماد لفئة أخرى عمداً.*
- [ ] في IM القسم 5 جدول لسرعات الانهيار بدون قدرة حسب القلابات والميلان وموقع مركز الثقل، وبداية القوسين الأبيض والأخضر سرعتا الانهيار عند الوزن الأقصى. — *قيم الجدول غير موجودة في content/facts فلم تُذكر؛ تحقق من وصف الجدول ومن علامات المؤشر في IM للتدريب فقط.*
### P091 — الانهيار مع القدرة (draft)
- [ ] معايير ACS للانهيار مع القدرة: تهيئة الإقلاع أو المغادرة أو تهيئة الطيران العادي (Cruise)، وقدرة لا تقل عن {{fact:acs.power_on_stall_min_power}}، والاستعادة فوق {{fact:acs.slow_stall_min_agl}}، والاتجاه {{fact:acs.heading_tol}} أو ميلان حتى {{fact:acs.stall_max_bank}} بتفاوت {{fact:acs.slow_stall_bank_tol}}، والاستعادة فوراً بعد اكتمال الانهيار. — *حقائق مقترحة بحالة needs_review في content/facts.d (P087، P089، P090، P091)، من الذاكرة لـFAA-S-ACS-6C Area VII, Task C؛ تحقق منها.*
- [ ] الإبطاء قرب سرعة الإقلاع، مثل سرعة رفع الأنف {{fact:speed.rotate_normal}}، ثم ضبط القدرة ورفع الأنف. — *الحقيقة speed.rotate_normal بحالة needs_review (من الدرس P076)؛ طريقة الدخول ملخص من الذاكرة لـAFH الفصل 5، تحقق منها ومن POH.*
- [ ] ترتيب الاستعادة: فصل الطيار الآلي، ثم خفض زاوية الهجوم، ثم تسوية الجناحين، ثم القدرة، ثم العودة إلى المسار. — *من الذاكرة لإجراء استعادة الانهيار في AFH الفصل 5 (FAA-H-8083-3C)؛ متسق مع P025 وP090. تحقق من الصياغة.*
- [ ] التيار الحلزوني من المروحة فوق الجناح قد يجعل الانهيار مع القدرة أشد مفاجأة. — *شرح عام من الذاكرة (AFH الفصل 5)؛ سلوك 172S تحديداً لم يُتحقق منه.*
- [ ] الدوران اللولبي المقصود غير مسموح في الفئة العادية. — *من الذاكرة لحدود المناورات في IM Section 2؛ تحقق من النص في POH طائرتك. لم يُذكر أي اعتماد لفئة أخرى عمداً.*
### P092 — المناورات بالأجهزة واستعادة الأوضاع غير الطبيعية (draft)
- [ ] ربط الدرس بمهام ACS في Area VIII من Task A إلى Task E (المستقيم المستوي، والصعود والنزول بسرعة ثابتة، والانعطاف إلى اتجاه، واستعادة الأوضاع غير الطبيعية). — *ترقيم المهام من الذاكرة لـFAA-S-ACS-6C؛ تحقق منه في نص ACS.*
- [ ] ترتيب الاستعادة: في المقدمة المرتفعة خفض المقدمة وزيادة القدرة معاً تقريباً ثم تسوية الجناحين؛ وفي المقدمة المنخفضة خفض القدرة ثم تسوية الجناحين ثم رفع المقدمة. — *ملخص من الذاكرة لـIFH (الفصل 7) وAFH الفصل 5؛ تحقق من الصياغة ومن تفضيل AFH لخفض زاوية الهجوم أولاً في المقدمة المرتفعة.*
- [ ] في الأوضاع الحادة تُظهر شاشة الطيران الرئيسية علامات حمراء تشير نحو الأفق، وتخفي بعض المعلومات لتبقى الصورة واضحة. — *سلوك معروف عموماً في نمط G1000؛ حدود الميلان ووضع المقدمة التي يبدأ عندها ذلك في 172S NXi لم تُطابَق مع CRG فلم تُذكر.*
- [ ] نظام الحماية ESP يضع قوة خفيفة على المقود نحو الوضع الطبيعي في الطائرات المزودة به. — *وصف عام متسق مع الدرس P034؛ سنة إدخاله (esp.introduced) وحدوده لم يُتحقق منها في CRG وملحق POH.*
- [ ] أرقام فصول IFH (الفصلان 6 و7) وموضع الدخول غير المقصود في ظروف الطيران بالأجهزة في AFH الفصل 18. — *مواضع الفصول من الذاكرة؛ تحقق في FAA-H-8083-15B وFAA-H-8083-3C.*
- [ ] حدود السرعة {{fact:speed.vne}} و{{fact:speed.vno}} ومعامل الحمل {{fact:load.normal_pos_flaps_up}}. — *من IM إصدار 2004؛ مطابقتها لـPOH طائرات NXi الحالية قيد التحقق حسب حزمة الكاتب.*
### P093 — الطيران الليلي (draft)
- [ ] تكيف العين مع الظلام يحتاج نحو {{fact:vision.dark_adaptation_min}}، والنظر جانباً بنحو {{fact:vision.off_center_deg}}. — *حقيقتان مقترحتان بحالة needs_review في content/facts.d/P093.json، من الذاكرة لـPHAK الفصل 17 وAFH الفصل 11.*
- [ ] نقص الأكسجين يضعف الرؤية الليلية من ارتفاع مقصورة يبدأ قرب {{fact:aeromed.night_vision_hypoxia_alt}}. — *حقيقة مقترحة needs_review من الذاكرة لـAIM 8-1-2؛ تحقق من الفقرة والصياغة.*
- [ ] حداثة الركاب ليلاً ({{fact:reg.pax_currency_landings}} هبوطات حتى التوقف الكامل بعد الغروب بمدة {{fact:reg.night_currency_offset}}) واحتياطي الوقود ليلاً {{fact:reg.vfr_reserve_night}}. — *حقائق needs_review من الذاكرة لـ14 CFR 61.57(b) و91.151(a)(2)؛ تحقق في eCFR. وأنظمة سلطة الطيران المدني العراقية قد تختلف.*
- [ ] في 172S منذ {{fact:cockpit.light_switch_since}} مفتاح يجمع أضواء الهبوط والتعريف والتدرج، والوميض في طرفي الجناحين، والمنارة أعلى الزعنفة. — *المفتاح من CAP172S؛ ترتيب المفاتيح وتسمياتها في NXi ومواضع الأضواء على الطائرة لم تُطابَق مع IM القسم 7 وPOH الحالي.*
- [ ] يوصي AFH بمصباحين يدويين أحدهما بضوء أبيض وأحمر مع بطاريات احتياطية، والضوء الأحمر يُخفي بعض رموز الخريطة. — *ملخص من الذاكرة لـAFH الفصل 11؛ تحقق من الصياغة.*
- [ ] إطفاء ضوء الوميض حين يعكسه الغيم أو الغبار على الطيار. — *ممارسة معروفة يسمح بها 14 CFR 91.209 للسلامة حسب الذاكرة؛ تحقق من النص في eCFR وAIM.*
- [ ] عند عطل المحرك ليلاً: الاتجاه نحو مطار والابتعاد عن المناطق المأهولة، والتخطيط للهبوط على جزء غير مضاء من أرض معروفة، واستعمال ضوء الهبوط في الاقتراب الأخير. — *ملخص من الذاكرة لفقرة طوارئ الليل في AFH الفصل 11؛ تحقق من الصياغة والترتيب، ومن إجراء POH لطائرتك.*
### P094 — عطل المحرك بعد الإقلاع (draft)
- [ ] يوصي AFH عموماً بالهبوط أمامك تقريباً مع تغييرات صغيرة في الاتجاه، ويحذر من الرجوع إلى المدرج على ارتفاع منخفض، وأسبابه: الميلان الكبير، والحاجة إلى انعطاف إضافي للاصطفاف، والريح الخلفية. — *ملخص من الذاكرة لـAFH الفصل 18 (FAA-H-8083-3C)؛ تحقق من الصياغة، ومن نص الطبعة الحالية عن الرجوع (turnback) والتدريب عليه. لم يُذكر أي ارتفاع أو زاوية بأرقامها عمداً.*
- [ ] بعض المدربين يحددون مع المتدرب، بعد تجربة على ارتفاع آمن، ارتفاعاً لا يُفكر في الرجوع تحته. — *ممارسة تدريبية معروفة؛ لم يُتحقق من ورودها بهذه الصيغة في AFH، وأي رقم لها يجب أن يأتي من التدريب على طائرتك لا من هذا الدرس.*
- [ ] سرعة الانزلاق بعد عطل المحرك بعد الإقلاع {{fact:speed.engine_fail_after_to_noflap}} والقلابات مرفوعة و{{fact:speed.engine_fail_after_to_flaps}} والقلابات نازلة. — *من IM إصدار 2004؛ مطابقتها لـPOH طائرات NXi الحالية قيد التحقق حسب حزمة الكاتب.*
- [ ] منطق التأمين: قطع الوقود بالخليط وصمام القطع، ثم الإشعال، ثم ضبط القلابات قبل فصل الكهرباء، ثم البطارية الاحتياطية والمفتاح الرئيسي حين يُضمن الهبوط، وفتح قفل الباب قبل الملامسة. — *ملخص بكلماتنا لمنطق قوائم IM القسم 3 وAFH الفصل 18، وليس نسخة من القائمة؛ طابقه مع قائمة POH طائرتك، خصوصاً في طائرات Skyhawk الأحدث ذات الإشعال الإلكتروني المزدوج (الدرس P072).*
- [ ] العطل على المدرج: الخانق إلى الخمول والفرامل وإيقاف الطائرة ثم تأمين المحرك. — *ملخص من الذاكرة لـIM القسم 3 وAFH الفصل 6؛ تحقق من الترتيب في POH.*
- [ ] التعامل مع الفقد الجزئي للقدرة: السرعة أولاً واستعمال القدرة المتاحة دون تشخيص طويل قرب الأرض. — *ملخص من الذاكرة لإرشادات AFH الفصل 18 عن الفقد الجزئي للقدرة؛ تحقق من الصياغة.*
### P095 — الاقتراب والهبوط الاضطراري (draft)
- [ ] مدى الانزلاق في هواء ساكن نحو {{fact:glide.nm_per_1000ft}}. — *حقيقة مقترحة needs_review في content/facts.d/P095.json، من الذاكرة لمخطط الانزلاق الأقصى في IM القسم 3؛ تحقق منها.*
- [ ] سرعة الاقتراب في الهبوط الاضطراري بلا قدرة {{fact:speed.emergency_landing_noflap}} والقلابات مرفوعة و{{fact:speed.emergency_landing_flaps}} والقلابات نازلة. — *حقيقتان مقترحتان needs_review من الذاكرة لقائمة IM القسم 3؛ تحقق منهما ومن POH طائرات NXi.*
- [ ] منطق إعادة التشغيل في IM: صمام قطع الوقود، ومنتقي الوقود على BOTH، ومضخة الوقود الإضافية، والخليط، ثم الإشعال، وبادئ التشغيل إن توقفت المروحة. — *ملخص بكلماتنا من الذاكرة لقائمة IM القسم 3، لا نسخة منها؛ طابق الترتيب مع POH طائرتك، خصوصاً طائرات Skyhawk الأحدث ذات الإشعال الإلكتروني المزدوج (الدرس P072).*
- [ ] تردد الطوارئ {{fact:com.emergency_vhf}} ورمز الطوارئ {{fact:xpdr.emergency_code}}. — *حقيقتان needs_review من الذاكرة لـAIM الفصل 6؛ وأنظمة السلطة المحلية قد تختلف.*
- [ ] ميزة Smart Glide في إصدار أحدث من إلكترونيات NXi في طائرات Cessna المكبسية الجديدة، تساعد على اختيار مطار في مدى الانزلاق والتوجه إليه. — *من مصدر TXT26 (prior_research، لم يُقرأ في هذه الجلسة) ومن المعرفة العامة بالميزة؛ وجودها في طائرتك وسلوكها التفصيلي حسب ملحق POH.*
- [ ] نقطة التصويب في الثلث الأول من المكان، والنقطة المفتاحية في الضلع الموازي مقابل مكان الملامسة. — *ممارسة تدريبية شائعة متسقة مع AFH الفصل 18 حسب الذاكرة؛ تحقق من الصياغة.*
### P096 — الحرائق: عند التشغيل وفي الجو والكهربائية (draft)
- [ ] سرعة الانزلاق في حريق المحرك {{fact:speed.engine_fire_glide}}، وزيادتها ضمن الحدود إن استمرت النار. — *حقيقة مقترحة needs_review في content/facts.d/P096.json، من الذاكرة لقائمة IM القسم 3؛ تحقق منها ومن POH طائرات NXi.*
- [ ] منطق حريق التشغيل: الاستمرار في التدوير، فإن اشتغل يُشغّل قليلاً ثم يُطفأ ويُفحص، وإن لم يشتغل يُقطع الوقود مع التدوير ثم الإشعال والكهرباء وتحرير الفرامل والإخلاء والإطفاء. — *ملخص بكلماتنا من الذاكرة لقائمة IM القسم 3، لا نسخة منها؛ طابقه مع POH طائرتك، خصوصاً في طائرات Skyhawk الأحدث ذات الإشعال الإلكتروني المزدوج (الدرس P072).*
- [ ] منطق حريق المحرك في الجو: الخليط إلى القطع وصمام القطع ومضخة الوقود الإضافية مطفأة، والمفتاح الرئيسي، وإغلاق التدفئة والهواء، ثم الانزلاق والهبوط الاضطراري. — *ملخص من الذاكرة لـIM القسم 3 وAFH الفصل 18؛ هل تطلب قائمة NXi إطفاء البطارية الاحتياطية في حريق المحرك لم يُتحقق منه.*
- [ ] منطق الحريق الكهربائي في NXi: إطفاء البطارية الاحتياطية والمفتاح الرئيسي، وإغلاق الفتحات، والمطفأة، ومفتاح الإلكترونيات وبقية المفاتيح عدا الإشعال، ثم التهوية بعد الانطفاء، والإعادة التدريجية إن لزمت. — *ملخص بكلماتنا من الذاكرة لقائمة POH طائرات G1000؛ طابق الترتيب مع قائمة طائرتك. وفي طائرات Skyhawk الأحدث ذات الإشعال الإلكتروني المزدوج (الدرس P072) تحقق من أثر فصل الكهرباء على الإشعال قبل تطبيق أي منطق من هذا الدرس.*
- [ ] غاز المطفأة ونواتج الاحتراق مضرة في المقصورة المغلقة، فتُفتح التهوية بعد الانطفاء. — *من الذاكرة لـAFH الفصل 18 وIM القسم 7؛ نوع المطفأة وموضعها في 172S لم يُذكرا عمداً، فتحقق منهما في POH.*
### P097 — أعطال الأنظمة: الكهرباء والمولد والإلكترونيات (draft)
- [ ] منطق عطل المولد: فحص القواطع والمفتاح، وإطفاء نصف ALT ثم تشغيله مرة واحدة، ثم إطفاؤه وتخفيف الأحمال والهبوط حين يكون عملياً. — *ملخص بكلماتنا لمنطق قوائم POH، متسق مع الدرس P023؛ طابقه مع إجراء LOW VOLTS في القسم 3 من POH طائرة NXi.*
- [ ] عتبة تنبيه الجهد المنخفض {{fact:elec.low_volts}}. — *من IM 2004 للوحة التناظرية؛ عتبة التنبيه في طائرات NXi لم تُطابَق مع POH الحالي.*
- [ ] عند ارتفاع الجهد تفصل وحدة تحكم المولد المولد لتحمي الأجهزة، وتسمية التنبيه المرافق في NXi. — *وصف عام من PHAK الفصل 7 ومن الدرس P023؛ سلوك الوحدة في 172S وتسمية التنبيه لم يُتحقق منهما في IM وCRG.*
- [ ] سلوك الشاشات في NXi: الانتقال التلقائي إلى الوضع الاحتياطي، وعلامات X عند فقد AHRS أو ADC، وفصل الطيار الآلي عند فقد AHRS. — *سلوك معروف عموماً لنمط G1000، متسق مع الدرسين P029 وP036؛ التفاصيل الدقيقة لـ172S NXi لم تُطابَق مع CRG وملحق POH.*
- [ ] يبقى المحرك يعمل بعد فقد الكهرباء في الطائرات المزودة بالمغناطيسين. — *صحيح للمغناطيس؛ أما طائرات Skyhawk الأحدث ذات الإشعال الإلكتروني المزدوج (الدرس P072) فمصدر طاقة الإشعال وسلوكه عند فقد كهرباء الطائرة لم يُتحقق منهما، فارجع إلى POH.*
- [ ] فقد الاتصال: رمز {{fact:xpdr.lost_comm_code}}، والبقاء في ظروف الرؤية، والهبوط حين يكون ذلك عملياً. — *الحقيقة needs_review من الذاكرة لـAIM الفصل 6؛ وأنظمة السلطة المحلية قد تختلف.*
### P098 — الهبوط الاضطراري السريع ومعدات النجاة (draft)
- [ ] منطق النزول السريع في AFH: القدرة إلى الخمول، وميلان نحو {{fact:afh.emergency_descent_bank}}، وأعلى سرعة يسمح بها الموقف دون تجاوز الحدود، وسرعة المناورة في الاضطراب، وسرعة أقل عند الشك في الهيكل، والسرعة العالية قد تطفئ حريق المحرك، وعدم إطالة التدريب لتبريد الأسطوانات. — *ملخص من الذاكرة لـAFH الفصل 18؛ قيمة الميلان حقيقة مقترحة needs_review في content/facts.d/P098.json. لم يُتحقق من وجود إجراء نزول سريع خاص في POH طائرة 172S.*
- [ ] حدود السرعة {{fact:speed.vne}} و{{fact:speed.va_2550}} و{{fact:speed.vfe_10}} و{{fact:speed.vfe_10_30}}. — *من IM إصدار 2004؛ مطابقتها لـPOH طائرات NXi الحالية قيد التحقق.*
- [ ] يرسل ELT على {{fact:elt.freqs_im}} حسب IM 2004، والأجهزة الحديثة على {{fact:elt.freq_406}} الذي تلتقطه الأقمار الصناعية. — *حزمة الكاتب: نوع ELT في 172S الحالية وتردد 406 needs_review؛ والقول إن الأقمار تعالج إشارة 406 وحدها من المعرفة العامة ولم يُتحقق منه في AIM.*
- [ ] تبدأ إجراءات البحث بعد نحو {{fact:flightplan.sar_after_eta}} من وقت الوصول المقدر إن لم تُغلق خطة الطيران. — *حقيقة needs_review من الدرس P058، من الذاكرة لـAIM؛ والإجراء عند السلطة المحلية قد يختلف.*
- [ ] محتوى عدة النجاة المقترح، ونصيحة البقاء قرب الطائرة بعد الهبوط. — *إرشادات عامة متسقة مع AFH وAIM حسب الذاكرة، وليست قائمة رسمية؛ تحقق منها وكيّفها مع المنطقة.*
- [ ] موضع المطفأة وجهاز ELT ومفتاحه في 172S. — *ملف القمرة يذكر موضع المفتاح حسب لوحة NAV III الأقدم؛ تحقق من مواضعها في طائرتك.*
### P099 — اتخاذ القرار الجوي وإدارة المخاطر (draft)
- [ ] ربط الدرس بمهمة ACS في Area I, Task H (Human Factors). — *من sources_hint في الكتالوج؛ عنوان المهمة ومحتوى إدارة المخاطر فيها من الذاكرة لـFAA-S-ACS-6C، تحقق منهما.*
- [ ] مستويات مصفوفة تقييم المخاطر: الاحتمال من مستبعد إلى مرجح، والشدة من مهملة إلى كارثية. — *ملخص من الذاكرة لـPHAK الفصل 2 وRMH؛ تحقق من أسماء المستويات وعددها.*
- [ ] المواقف الذهنية الخطرة الخمسة وما يقابلها، ونموذجا 3P وDECIDE. — *ترجمة وتكييف من الذاكرة لـPHAK الفصل 2 (FAA-H-8083-25C)؛ تحقق من الصياغة.*
- [ ] أرقام فصول RMH للمواضيع المذكورة. — *مصدر RMH مذكور في الكتالوج كبحث سابق (prior_research)؛ الفصول لم يُتحقق منها.*
### P100 — العوامل الطبية الجوية (draft)
- [ ] قاعدة الأكسجين: فوق {{fact:reg.o2_lower_alt}} وحتى {{fact:reg.o2_upper_alt}} يستعمله الطاقم المطلوب في ما زاد على {{fact:reg.o2_lower_minutes}}، وفوق {{fact:reg.o2_upper_alt}} طوال الوقت، وفوق {{fact:reg.o2_pax_alt}} يُزوَّد كل راكب. — *حقائق مقترحة needs_review في content/facts.d/P100.json، من الذاكرة لـ14 CFR 91.211؛ تحقق من القيم ومن أرقام الفقرات في eCFR. وأنظمة السلطة المحلية قد تختلف.*
- [ ] حسب AIM تضعف الرؤية الليلية من {{fact:aeromed.night_vision_hypoxia_alt}}، ولا تظهر الآثار المهمة الأخرى عادة تحت {{fact:aeromed.hypoxia_significant_alt}}، ويُشجَّع على الأكسجين فوق {{fact:aeromed.o2_recommend_day_alt}} نهاراً وفوق القيمة الليلية ليلاً. — *حقائق مقترحة needs_review من الذاكرة لـAIM 8-1-2؛ تحقق من الفقرة والصياغة.*
- [ ] الكحول: لا طيران خلال {{fact:reg.alcohol_hours}} من آخر مشروب ولا بتركيز {{fact:reg.alcohol_bac}} أو أكثر. — *حقيقتان needs_review من الدرس P002، من الذاكرة لـ14 CFR 91.17(a) وAIM 8-1-1؛ تحقق في eCFR.*
- [ ] أنواع نقص الأكسجين الأربعة وأعراضها، وفرط التنفس وعلاجه، وانسداد الأذن والجيوب، وخدع الأذن الداخلية. — *ترجمة وتكييف من الذاكرة لـPHAK الفصل 17 وAIM 8-1؛ تحقق من الصياغة. ولم تُذكر مدد الانتظار بعد الغوص بأرقامها عمداً.*
- [ ] 172S طائرة غير مضغوطة، فارتفاع ضغط المقصورة فيها هو ارتفاع الطائرة. — *معلومة عامة عن 172S؛ هل في طائرتك نظام أكسجين مركّب أو محمول فارجع إلى POH وقائمة المعدات.*
- [ ] ربط الدرس بمهمة ACS في Area I, Task H في المصادر. — *الكتالوج لا يذكر ACS لهذا الدرس؛ أضيف المصدر لأن العوامل الطبية من عناصر هذه المهمة حسب الذاكرة لـFAA-S-ACS-6C، فتحقق منه.*

## القطع

### accessory_housing — علبة الملحقات
- [ ] في IO-360-L2A تُثبت على علبة الملحقات المغانيط ومضخة الوقود الميكانيكية ومرشح الزيت ومخرج عداد الدورات، ومضخة الزيت في داخلها. — *من الذاكرة لتصميم لايكومنغ ومن الدرس E065؛ يُطابق مع كتالوج القطع.*
- [ ] بعض الطائرات الأقدم بنظام فاكيوم تحمل مضخة الفاكيوم على علبة الملحقات. — *من الذاكرة؛ يُطابق مع دليل الصيانة للطرازات التناظرية.*
- [ ] الحلقة المانعة المزدوجة على قاعدة المرشح سبب معروف للتسرب بعد تغيير الزيت. — *ملاحظة ورشة عامة لم تُربط بنص منشور.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### aileron — الجُنيح
- [ ] مسار كابلات الجنيح في 172: من العجلة إلى بكرات ثم إلى الجناح، وذراع زاوي في كل جناح يحرك قضيباً متصلاً بالجنيح، وكابل موازنة يربط الذراعين. — *من الذاكرة ومن الدرس E048؛ يُطابق مع رسوم دليل الصيانة (وثيقة مدفوعة).*
- [ ] مدى حركة الجنيح صعوداً ونزولاً قد يختلف بالتصميم، والقيم في صحيفة بيانات شهادة النوع. — *قيم TCDS 3A12 needs_review حسب البرومبت؛ لا قيم في البطاقة، وطريقة تقليل الانعراج المعاكس في 172 لم يُتحقق منها.*
- [ ] في الإقلاع مع ريح مستعرضة تُدار العجلة نحو الريح في البداية ويُخفف ذلك مع السرعة. — *من الذاكرة لكتيب الطيران بالطائرة (Chapter 6)؛ يُطابق النص.*
### air_box — صندوق الهواء
- [ ] صندوق الهواء في 172S بين المرشح ووحدة الوقود والهواء، ويحمل باب الهواء البديل الذي يفتح تلقائياً. — *من وصف IM Section 7 كما نتذكره وبكلماتنا؛ الموضع والشكل يُطابقان مع دليل الصيانة.*
- [ ] في طرازات 172 الأقدم ذات الكاربوريتر كان صندوق مشابه يضم صمام هواء التسخين. — *ادعاء عن 172N/P والكاربوريتر وتسخينه مدرج في needs_review_seed؛ يُطابق مع دليل تلك الطرازات.*
- [ ] كتاب محرك الطائرة يشرح مكونات نظام السحب وأهمية منع الهواء غير المرشح بعد المرشح. — *من الذاكرة لـFAA-H-8083-32B (Chapter 3)؛ يُطابق الصياغة.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### alternate_air_door — باب الهواء البديل
- [ ] الباب يمسكه نابض مغلقاً ويفتح تلقائياً بخلخلة المحرك إن انسد المرشح، ولا ذراع له في قمرة 172S. — *من وصف IM Section 7 كما نتذكره وبكلماتنا؛ يُطابق في POH الطائرة الحالية.*
- [ ] فقد القدرة نحو {{fact:induction.alt_air_power_loss}} عند كامل الخانق والباب مفتوح. — *القيمة من IM Section 7 (إصدار 2004)؛ تحقق من مطابقتها لـPOH الحالي.*
- [ ] PHAK يذكر حاجة محركات الحقن إلى مصدر هواء بديل لأن جليد الصدم قد يسد المدخل. — *من الذاكرة لـPHAK (Chapter 7)؛ يُطابق الصياغة وموضعها.*
- [ ] الباب العالق مفتوحاً يُدخل هواءً غير مرشح باستمرار، والغبار في صندوق الهواء علامة عليه. — *ملاحظة ورشة عامة من الذاكرة؛ لم تُربط بنص منشور.*
### alternator_belt — المولد المتناوب (الدينمو) والسير
- [ ] المولد في مقدمة المحرك ويديره سير من بكرة على مقدمة المحرك، ويُركّب على دعامة بذراع ضبط. — *من الذاكرة لتركيب لايكومنغ على 172؛ يُطابق مع كتالوج القطع ودليل صيانة الطائرة.*
- [ ] وحدة تحكم المولد تضبط الجهد بالتحكم بتيار ملف المجال وتفصل المولد عند الجهد الزائد. — *وصف عام من PHAK Chapter 7 وFAA-H-8083-32B (Chapter 4) كما نتذكره؛ سلوكها في 172S يُطابق مع IM Section 7.*
- [ ] يذكر PHAK أن المولد المتناوب يعطي تياراً كافياً حتى في الدورات المنخفضة. — *منسوب إلى PHAK Chapter 7 كما في الدرس P023؛ تحقق من الصياغة في FAA-H-8083-25C.*
- [ ] قد يرى الطيار السير من فتحة التبريد الأمامية في الفحص الخارجي. — *ملاحظة عملية من الذاكرة؛ تُطابق مع شكل الطائرة وقائمة الفحص الخارجي في POH.*
### alternator_control_unit — وحدة تحكم المولد
- [ ] موضع وحدة تحكم المولد في 172S: داخل وحدة توزيع الطاقة أو قربها على الجدار الناري. — *غير مؤكد من الذاكرة؛ يُطابق مع IM Section 7 ودليل الصيانة وكتالوج القطع للطراز.*
- [ ] الوحدة تضبط الجهد بتيار المجال، وتفتح قاطع ALT FIELD عند الجهد الزائد، وتشغّل تنبيه الجهد المنخفض تحت {{fact:elec.low_volts}}. — *من IM Section 7 (إصدار 2004، اللوحة التناظرية) كما نتذكره ومن PHAK Chapter 7؛ عتبة التنبيه وسلوك الوحدة في طائرات NXi يُطابقان مع POH الحالي.*
- [ ] إجراء LOW VOLTS: نصف ALT إلى OFF، ثم التأكد أن قاطع ALT FIELD مدفوع، ثم ALT إلى ON، ولا يُعاد دفع القاطع إن فُصل ثانيةً. — *من قوائم 172S NAV III ودليل تدريب جامعي كما لخّصها تقرير التدقيق parts-05 بالبحث؛ يُطابق مع القسم 3 من POH طائرة NXi.*
### aux_fuel_pump — مضخة الوقود الإضافية
- [ ] المضخة الإضافية في 172S بعد الخزان الاحتياطي وقبل صمام القطع، في الجزء الأمامي السفلي من جسم الطائرة. — *الترتيب من وصف IM Section 7 كما نتذكره ومن الدرس P020؛ الموضع الدقيق من الذاكرة ويُطابق مع دليل الصيانة.*
- [ ] لا محقن تحضير منفصل في 172S، والتحضير بالمضخة الإضافية والخليط غني لحظات ثم القطع. — *من الذاكرة لـIM Section 4/7 ومن تسلسل CAPCL في حزمة الكاتب؛ وجود محقن التحضير في 172N/P مدرج في needs_review_seed.*
- [ ] مضخة المحرك في أنظمة الحقن فيها ممر تجاوز يسمح لوقود المضخة الإضافية بالمرور حين لا تعمل. — *من الذاكرة لـFAA-H-8083-32B (Chapter 2)؛ يُطابق لنظام IO-360-L2A.*
- [ ] ترك المضخة تعمل والمحرك متوقف والخليط غني يغرق أنابيب السحب. — *من الذاكرة لملاحظة في IM Section 4؛ تُطابق الصياغة في POH الحالي.*
- [ ] استعمال المضخة الإضافية لكبت بخار الوقود في الجو الحار وبعد التشغيل الساخن. — *من ملخصات بحث لدليل 172S (parts-04)؛ تحقق في IM القسمين 4 و7.*
### baggage_compartment — حجرة الأمتعة (المنطقتان 1 و2)
- [ ] باب الأمتعة في 172S على الجانب الأيسر، وفي الحجرة نقاط ربط تُثبت بها الأمتعة بشبكة أو أحزمة. — *من الدرس P018 ومن الذاكرة؛ يُطابق مع دليل المعلومات (Section 6 وSection 7).*
- [ ] حدود الوزن لمنطقتي الأمتعة تعكس أيضاً ما تتحمله الأرضية وبنيتها، لا مركز الثقل وحده. — *استنتاج عام من الدرس E041؛ دليل المعلومات يذكر الحدود ولا يشرح أساسها.*
### battery — البطارية 24 فولت
- [ ] البطارية الرئيسية في 172S في صندوق على الجدار الناري داخل حجرة المحرك. — *الموضع من الذاكرة؛ يُطابق مع IM Section 7 ودليل الصيانة للطراز والرقم التسلسلي.*
- [ ] البطارية رصاص حمضية، مفتوحة أو مغلقة حسب التجهيز، وتتصل بالنظام عبر المفتاح الرئيسي ومرحّل البطارية. — *وصف عام من PHAK Chapter 7 كما نتذكره؛ نوع البطارية المركبة في الطائرة يُطابق مع سجلها وكتالوج القطع.*
- [ ] AC 43.13-1B الفصل 11 يتناول النظم الكهربائية ومنها البطاريات: تنظيف الأطراف ومعادلة الحمض وفحص السعة. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
- [ ] الفقرة (c) من الملحق D في Part 43 تشمل فحص البطاريات لسوء التركيب وسوء الشحن. — *من الذاكرة؛ يُطابق مع نص eCFR.*
### bellcrank — الذراع الزاوي
- [ ] في كل جناح من 172 ذراع زاوي قرب الجنيح يحرك قضيباً متصلاً به، وكابل موازنة يربط الذراعين. — *من الذاكرة ومن الدرس E048؛ يُطابق مع رسوم دليل الصيانة (وثيقة مدفوعة).*
- [ ] نظام القلابات في 172S يستعمل ذراعاً زاوياً يحركه المشغّل. — *من الذاكرة ومن الدرس E051؛ تفاصيل الربط تُطابق مع دليل المعلومات (Section 7) ودليل الصيانة.*
### brake_master_cylinder — الأسطوانة الرئيسية للمكابح
- [ ] في 172S أسطوانتان رئيسيتان مثبتتان على دواستي الطيار، ودواسات المساعد مترابطة معهما. — *من الذاكرة لدليل المعلومات (Section 7) ومن الدرس E060؛ موضع التثبيت يُطابق مع دليل الصيانة.*
- [ ] للأسطوانة الرئيسية خزان صغير وفتحة تعويض تصلها به والدواسة حرة، وطريقة فحص مستوى السائل. — *وصف عام من FAA-H-8083-31B (Chapter 13) كما نتذكره؛ تصميم أسطوانة 172S وفحص مستواها يُطابقان مع دليل الصيانة.*
- [ ] فرامل الوقوف تحفظ الضغط الذي تبنيه الأسطوانات الرئيسية، والدواستان تُضغطان قبل سحب المقبض. — *تصميم فرامل الوقوف في 172S (صمام أو قفل ميكانيكي) غير مؤكد، كما في الدرس E061؛ يُطابق مع دليل الصيانة.*
- [ ] لون السائل البترولي المعتمد أحمر. — *معرفة عامة عن سوائل مواصفة fluid.hydraulic؛ تُطابق مع المواصفة.*
- [ ] AC 43.13-1B الفصل 9 يتناول فحص المكابح وأنظمتها. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### cabin_door — باب المقصورة
- [ ] باب المقصورة في 172 بابان على الجانبين، لكل منهما مفصلات ومزلاج بمقبض داخلي وخارجي ومانع تسرب، وفي كل باب نافذة تُفتح. — *القطعة معلَّمة verify في الكتالوج؛ تفاصيل الأقفال والمفصلات تُطابق مع دليل المعلومات (Section 7) ودليل الصيانة.*
- [ ] إطار الباب في الجسم مقوّى ويقع قريباً من وصلات الجناح، والماء من المانع التالف قد يصل إلى البنية فوق البطانة. — *من الدرسين E040 وE041؛ يُطابق مع دليل الصيانة.*
- [ ] عند انفتاح الباب في الطيران يوصي AFH بأن يطير الطيار الطائرة أولاً ولا يفك حزامه، والأسلم غالباً الهبوط وإغلاقه على الأرض. — *تلخيص بكلماتنا لموضوع انفتاح الباب في AFH؛ رقم الفصل في النسخة 3C يُتحقق منه.*
### cabin_heat_air_controls — أزرار تدفئة وتهوية المقصورة
- [ ] مسار هواء التدفئة في 172S: غلاف حول كاتم العادم، وأنبوب مرن إلى صمام عند الجدار الناري، ومجمّع خلف الجدار يمزج الهواءين، ومخارج قرب الأرضية وعند قاعدة الزجاج الأمامي. — *من الدرس P027 ومن دليل المعلومات (Section 7) بكلماتنا؛ تفاصيل المجمّع والمخارج تُطابق مع الدليل.*
- [ ] قائمة حريق المحرك في POH تطلب إغلاق مقبضي التدفئة والهواء. — *من الدرس P027؛ يُطابق مع دليل المعلومات (Section 3) لطائرات NXi.*
- [ ] موقع المقبضين في الجزء السفلي من لوحة العدادات. — *الموقع الدقيق يختلف بين اللوحة الكلاسيكية ولوحة NXi؛ يُطابق مع صور القمرة ودليل المعلومات.*
### camshaft — عمود الكامات
- [ ] عمود الكامات في محركات لايكومنغ المتقابلة داخل علبة المرفق فوق عمود المرفق، مع رافعات هيدروليكية. — *من الذاكرة لتصميم لايكومنغ ومن الدرس E065؛ يُطابق لمحرك IO-360-L2A في دليل المشغل.*
- [ ] الوقوف الطويل يسبب صدأ الكامات والرافعات ثم تقشر السطح والبرادة في المرشح. — *إرشاد لايكومنغ العام عن الوقوف والتآكل من الذاكرة؛ يُذكر رقم الرسالة أو التعليمات بعد التحقق.*
- [ ] تشغيل المحرك على الأرض لمدة قصيرة قد لا يسخّن الزيت بما يكفي لطرد الماء. — *إرشاد عام من الذاكرة؛ يُطابق مع تعليمات لايكومنغ.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### connecting_rod — ذراع التوصيل
- [ ] ذراع التوصيل من فولاذ سبائكي مطروق بمقطع H أو I، وطرفها الكبير بغطاء وبراغٍ وصدفتي محمل انزلاقي. — *وصف عام من FAA-H-8083-32B (Chapter 1) كما نتذكره؛ يُطابق لمحرك IO-360-L2A في وثائق لايكومنغ.*
- [ ] في المحرك المتقابل لكل أسطوانة ذراع ومرفق خاص بها على عمود المرفق. — *من الذاكرة لتصميم المحركات المتقابلة رباعية الأسطوانات؛ يُطابق مع كتالوج القطع لمحرك IO-360-L2A.*
- [ ] البرادة نحاسية اللون قد تدل على اهتراء المحامل. — *ملاحظة ورشة عامة من الذاكرة؛ تقييم البرادة يتبع تعليمات الصانع.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### control_cable — كابل التحكم
- [ ] شد الكابل يتغير مع الحرارة لاختلاف تمدد الفولاذ والألومنيوم، ويُقارن بجدول حرارة في دليل الصيانة. — *مبدأ عام من كتاب هيكل الطائرة (Chapter 2) ومن الدرس E047؛ جدول 172 وقيمه في دليل صيانة مدفوع ولا تُنشر.*
- [ ] طرق فحص الكابل: القماش، والثني، والتآكل الاحتكاكي، والصدأ، والنهايات المكبوسة. — *ملخص من الذاكرة لـAC 43.13-1B (Chapter 7, Section 8) ومن الدرس E052؛ تُطابق الصياغة وأرقام الفقرات.*
- [ ] جسم سائب في المقصورة أو حجرة الأمتعة قد ينزلق إلى مسار كابل أو بكرة. — *ملاحظة عامة؛ مسارات الكابلات وما يحميها في 172S تُطابق مع دليل الصيانة.*
### control_lock — قفل أدوات التحكم
- [ ] وصف القفل: قضيب فولاذي مشكّل بعلم أحمر يدخل في ثقب أنبوب عجلة الطيار وثقب الإطار على اللوحة، ويقفل الجنيحين ودفة الارتفاع دون دفة الاتجاه، والعلم يتدلى أمام الطيار فيلفت نظره قبل مفاتيح التشغيل. — *من دليل المعلومات (Section 7) بكلماتنا ومن الدرس E054؛ موضع العلم بالنسبة لمفاتيح التشغيل في طائرات NXi يُتحقق منه.*
- [ ] حوادث محاولة الإقلاع والقفل مركّب. — *معلومة عامة من الدرس E054 دون تقرير حادث محدد في sources.json.*
### control_wheel — عجلة التحكم (المقود)
- [ ] خلف اللوحة آلية تحوّل دوران العجلة إلى حركة كابلات الجنيحين، ودفع الأنبوب وسحبه يحرك ذراعاً متصلاً بكابلات دفة الارتفاع. — *من الدرس E054 ومن الذاكرة؛ ذكر بحث سابق أن الآلية سلاسل وتروس مسننة، ويُطابق ذلك مع دليل الصيانة للطراز.*
- [ ] على عجلة الطيار في طائرات NXi مفتاح الإرسال ومفتاح الموازنة الكهربائية وزر فصل الطيار الآلي والموازنة. — *من الملحق D ومن الدرس P013؛ المفاتيح تختلف حسب تجهيز الطيار الآلي، وتُطابق مع دليل NXi وملحق POH.*
- [ ] لا معزز هيدروليكي في أدوات التحكم في 172S، والتحكم ميكانيكي بالكابلات. — *من الدرس E047 ومن وصف أدوات التحكم في دليل المعلومات (Section 7)؛ يُطابق النص.*
### cowling_baffling — غطاء المحرك والحواجز
- [ ] في 172S يدخل هواء التبريد من فتحتين في مقدمة الغطاء، وتوجهه الحواجز حول الأسطوانات، ويخرج من فتحة في أسفل مؤخرة الغطاء، ولا يتحكم الطيار بالتبريد. — *من وصف IM Section 7 كما نتذكره وبكلماتنا؛ يُطابق مع POH الطائرة الحالية.*
- [ ] الغطاء من نصفين علوي وسفلي، وفي أعلاه باب للوصول إلى غطاء تعبئة الزيت. — *من الذاكرة لتصميم 172S؛ يُطابق مع كتالوج القطع ودليل الصيانة.*
- [ ] المانعات المرنة يجب أن تنطوي نحو جهة الضغط العالي، والحاجز المكسور أو المانع المقلوب يسبب سخونة أسطوانة بعينها. — *من الذاكرة لـFAA-H-8083-32B (Chapter 6) وممارسة الورش؛ يُطابق الصياغة.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات والوقود والعادم والمراوح. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### crankcase — علبة المرفق
- [ ] علبة المرفق في IO-360-L2A نصفان من سبيكة ألمنيوم مصبوبة يلتقيان على خط عمودي ويُشدان بمسامير ملولبة وبراغٍ عابرة، وخلفها علبة الملحقات وفي أسفلها حوض الزيت. — *من الذاكرة ومن الدرس E065؛ يُطابق مع دليل المشغل وكتالوج القطع من لايكومنغ (حقائق فقط بكلماتنا).*
- [ ] الأنبوب المسدود لتهوية علبة المرفق قد يرفع الضغط داخلها فيدفع الزيت من موانع التسرب. — *معرفة عامة من FAA-H-8083-32B (Chapter 6) كما نتذكرها؛ يُطابق النص.*
- [ ] الشقوق تبدأ عادة قرب نقاط التثبيت وقواعد الأسطوانات. — *ملاحظة ورشة عامة لم تُربط بنص منشور.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### crankshaft — عمود المرفق
- [ ] عمود المرفق قطعة واحدة من فولاذ سبائكي مطروق، والمحامل الرئيسية انزلاقية، والزيت يصلها عبر ممرات داخل العمود والعلبة. — *وصف عام من FAA-H-8083-32B (Chapter 1) كما نتذكره ومن الدرس E065؛ يُطابق لمحرك IO-360-L2A في وثائق لايكومنغ.*
- [ ] على عمود المرفق ترس يدير عمود الكامات، وفي مقدمته مانع تسرب خلف المروحة. — *من الذاكرة لتصميم لايكومنغ؛ يُطابق مع كتالوج القطع.*
- [ ] لصانع المحرك تعليمات لفحصه بعد ارتطام المروحة، وتوجيهات صلاحية تخص بعض أعمدة المرفق. — *من الذاكرة؛ رقم النشرة وتوجيهات الصلاحية وانطباقها على الرقم التسلسلي تُطابق قبل الاستشهاد.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### cylinder_assembly — مجموعة الأسطوانة
- [ ] الأسطوانة برميل فولاذي بزعانف ورأس من سبيكة ألمنيوم فيه مقاعد وأدلة الصمامات وجلبتا الشمعتين، وتُثبت بمسامير ملولبة وصواميل. — *وصف عام من FAA-H-8083-32B (Chapter 1) كما نتذكره ومن الدرس E066؛ يُطابق لمحرك IO-360-L2A في وثائق لايكومنغ.*
- [ ] مواضع شقوق الرأس الشائعة: بين مقعدي الصمامين، وحول جلبات الشمعات، وعند فتحة العادم. — *معرفة عامة من FAA-H-8083-32B (Chapter 10) كما نتذكرها؛ معايير القبول من الصانع.*
- [ ] لا تُخفض القدرة فجأة بعد طيران بقدرة عالية لتجنب التبريد السريع للأسطوانات. — *إرشاد تشغيل عام من الذاكرة؛ يُطابق مع POH وتعليمات لايكومنغ.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات واختبار الانضغاط. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### defroster_outlets — فتحات إزالة الضباب
- [ ] فتحتا إزالة الضباب في 172S تأخذان هواءهما في أنبوبين من مجمّع هواء المقصورة خلف الجدار الناري، وعلى كل فتحة مقبض صغير يحرك صماماً منزلقاً يضبط كمية الهواء، أما حرارته فيحددها مقبضا CABIN HT وCABIN AIR. — *صُحّح بعد التدقيق (docs/factcheck/parts-01-001-020.md) حسب وصف دليل المعلومات للطرازين 172R/172S. شكل المقبضين وموضعهما بالضبط، وبقاء الترتيب نفسه في طائرات NXi الحالية، لم يُطابقا بعد مع دليل المعلومات (Section 7) وصور الطائرة.*
- [ ] 172S غير معتمدة للطيران في ظروف التجمد المعروفة، وفتحات الضباب ليست نظاماً لإزالة الجليد من الخارج. — *من فهم عام لحدود التشغيل؛ يُطابق مع دليل المعلومات (Section 2، أنواع التشغيل) لطائرات NXi.*
- [ ] عدد فتحات إزالة الضباب وموضعها على قاعدة الزجاج أمام الطيار والراكب الأمامي. — *من المجسم ومن الذاكرة؛ يُطابق مع دليل المعلومات وصور الطائرة.*
### disc_brake — مجموعة المكبح القرصي
- [ ] في 172S مكبح قرصي هيدروليكي واحد على كل عجلة رئيسية، يعمل بالأسطوانة الرئيسية في جهته، بلا مضخة. — *من الذاكرة لدليل المعلومات (Section 7) ومن الدرس E060؛ يُطابق النص الحالي.*
- [ ] نوع المكبح: قرص مثبت بالعجلة، وصفيحة تثبيت على المحور، وكالبر ينزلق على مسامير تثبيت، وبطانتان. — *من الذاكرة لـFAA-H-8083-31B (Chapter 13) والممارسة الشائعة؛ المكبح المركّب يُطابق مع دليل الصيانة وكتالوج القطع.*
- [ ] البطانات الجديدة تحتاج إجراء تهيئة يحدده صانعها. — *ممارسة صانعي البطانات من الذاكرة؛ تُطابق مع تعليمات الصانع.*
- [ ] AC 43.13-1B الفصل 9 يتناول فحص المكابح وأنظمتها. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### elevator — دفة الارتفاع (الرافع)
- [ ] دفة الارتفاع في 172 نصفان يربطهما عند الجذر أنبوب الالتواء، وله محوّلات تصله بكل نصف. — *وصف عام من الذاكرة ومن الدرسين E042 وE049؛ ترتيب أنبوب الالتواء ومحوّلاته في 172S يُطابق مع دليل الصيانة.*
- [ ] مسار كابلات الدفة تحت أرضية المقصورة وفي مخروط الذيل حتى ذراع في الدفة. — *من الذاكرة ومن الدرس E049؛ يُطابق مع رسوم دليل الصيانة (وثيقة مدفوعة).*
- [ ] لسان الموازنة على أحد نصفي الدفة، وفي طرفيها امتدادان أمام خط المفصلة فيهما أثقال موازنة. — *القطعة elevator_trim_tab معلّمة verify في الملحق C؛ موضع اللسان والأثقال يُطابق مع دليل الصيانة.*
### elevator_trim_tab — لسان موازنة دفة الارتفاع
- [ ] اللسان على أحد نصفي دفة الارتفاع (يُذكر عادة الأيمن)، ويُحرَّك بكابلات تنتهي بمشغّل لولبي وقضيب. — *القطعة معلّمة verify في الملحق C؛ جهة اللسان ونوع المشغّل يُطابقان مع دليل المعلومات (Section 7) ودليل الصيانة.*
- [ ] محرك موازنة كهربائي في طائرات NXi المزودة بطيار آلي يحرك نظام الموازنة نفسه، ويُفصل بزر على عجلة التحكم. — *من وصف الطيار الآلي في الدرسين E049 وP013؛ طريقة ربط محرك الموازنة بنظام 172 لم يُتحقق منها.*
- [ ] وضع اللسان المقابل لعلامة الإقلاع وحدود ارتخائه يحددها دليل الصيانة. — *القيم في دليل صيانة مدفوع ولا تُنشر؛ تُؤخذ من أحدث مراجعة للرقم التسلسلي.*
### elt — جهاز إرسال تحديد الموقع في الطوارئ
- [ ] نوع ELT في 172S الحالية وتردداته: IM 2004 يذكر {{fact:elt.freqs_im}}، والأجهزة الأحدث تبث على {{fact:elt.freq_406}} برسالة رقمية؛ يجب أن يطابق الكلام الجهاز المركّب فعلاً. — *نوع ELT وتردد 406 في الطائرات الحالية مدرجان في needs_review_seed؛ يُطابقان مع لوحة بيانات الجهاز وملحق POH للطائرة.*
- [ ] موقع الجهاز في مخروط الذيل خلف حجرة الأمتعة، وهوائيه على ظهر المخروط، ومفتاحه البعيد في لوحة العدادات. — *من IM Section 7 كما نتذكره ومن ملف القمرة؛ الموقع يختلف حسب الجهاز المركّب، ويُطابق مع دليل الصيانة.*
- [ ] 14 CFR 91.207 يشترط الجهاز في طائرات كثيرة مع استثناءات، ويطلب فحصاً خلال {{fact:reg.elt_inspection_months}} يشمل التركيب وتآكل البطارية وعمل المفاتيح وحساس الصدمة وإشارة الهوائي، ويحدد شروط استبدال البطارية وكتابة تاريخ انتهائها. — *الفقرات (a)(c)(d) ومدتها من الذاكرة؛ تحقق في eCFR. الحقيقة reg.elt_inspection_months بحالة needs_review.*
- [ ] AIM يحدد أوقات وطريقة اختبار الجهاز، ويطلب إبلاغ المراقبة عند التشغيل غير المقصود، والاستماع على {{fact:com.emergency_vhf}} بعد الهبوط. — *من الذاكرة لـAIM (Chapter 6, Section 2)؛ رقم الفقرة والتفاصيل تحتاج تحققاً. الحقيقة com.emergency_vhf بحالة needs_review.*
- [ ] تسجيل الأجهزة الرقمية وبيانات هويتها لدى السلطة المختصة. — *متطلب عام من الذاكرة؛ يختلف حسب الدولة (مثل سلطة الطيران المدني العراقية)، ولم يُربط بمصدر في sources.json.*
- [ ] الفقرة (i) من الملحق D في Part 43 تشمل الأجهزة الإلكترونية وهوائياتها. — *ترقيم فقرات الملحق D من الذاكرة، وقد يقع ELT تحت فقرة المتفرقات؛ يُطابق مع نص eCFR.*
### engine_fuel_pump — مضخة الوقود الميكانيكية
- [ ] مضخة الوقود في IO-360-L2A من نوع الريش، فيها صمام تنفيس وممر تجاوز، ومثبتة على علبة الملحقات. — *الوصف العام من FAA-H-8083-32B (Chapter 2) كما نتذكره؛ نوع المضخة وموضعها في IO-360-L2A يُطابقان مع كتالوج القطع.*
- [ ] حول عمود المضخة مانع تسرب له منفذ تصريف يكشف تلفه. — *من الذاكرة لتصميم مضخات الوقود المدارة بالمحرك؛ يُطابق مع دليل الصيانة.*
- [ ] عطل المضخة يظهر انخفاضاً في تدفق الوقود مع خشونة أو فقد قدرة، والمضخة الإضافية احتياطها. — *ملخّص من الذاكرة لـIM Section 3/7؛ يُطابق مع قائمة POH.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات وأنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### engine_io360 — محرك لايكومنغ IO-360-L2A
- [ ] المحرك مباشر الإدارة بلا علبة تخفيض، ومبرّد بالهواء، والوقود يُحقن قرب صمام السحب في كل أسطوانة. — *من الذاكرة ومن الدرس E063؛ يُطابق مع دليل المشغل من لايكومنغ (حقائق فقط بكلماتنا).*
- [ ] علبة الملحقات خلف المحرك تحمل المغانيط ومضخة الزيت ومرشحه. — *من الذاكرة لتصميم لايكومنغ ومن الدرس E065؛ يُطابق مع كتالوج القطع.*
- [ ] صياغة بنود الفقرة (d) من الملحق D في Part 43 كما لُخّصت هنا. — *ملخص من الذاكرة؛ يُطابق مع نص eCFR.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات والوقود والعادم والمراوح. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### engine_mount — قاعدة المحرك
- [ ] قاعدة محرك 172S هيكل أنابيب فولاذية ملحومة يُثبت على الجدار الناري، والمحرك مربوط بها عبر وسائد مطاطية. — *من الدرس E013 ومن فهم عام؛ عدد نقاط التثبيت ونوع الوسائد يُطابقان مع دليل الصيانة وكتالوج القطع.*
- [ ] الفرق غير المتساوي بين مخروط المروحة وغطاء المحرك قد يدل على وسائد هبطت أو قاعدة انحنت. — *ملاحظة ورشة عامة لم تُربط بمصدر منشور.*
### exhaust_riser — أنبوب العادم الصاعد
- [ ] في 172S ينزل أنبوب صاعد من كل أسطوانة إلى كاتم صوت في أسفل حجرة المحرك. — *ترتيب نظام العادم في IO-360-L2A على 172S من الذاكرة؛ يُطابق مع كتالوج القطع ودليل صيانة الطائرة.*
- [ ] التثبيت بشفة ومسامير ملولبة وصواميل مع حشية، ووصلة عند الكاتم تسمح بالتمدد، واستبدال الحشية عند الفك. — *وصف عام لأنظمة عادم المحركات المكبسية من الذاكرة؛ يُطابق مع دليل الصيانة.*
- [ ] علامة التسرب خطوط رمادية باهتة أو سخام أسود، ولا تُعلَّم أجزاء العادم بقلم رصاص لأن الأثر قد يسبب شقاً مع الحرارة. — *من الذاكرة لـFAA-H-8083-32B (Chapter 3)؛ يُطابق الصياغة وموضعها.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات والوقود والعادم والمراوح. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### external_power_receptacle — مقبس الطاقة الخارجية
- [ ] موضع المقبس في 172S على جانب مقدمة الطائرة قرب الجدار الناري خلف باب صغير. — *الجهة والموضع الدقيق من الذاكرة؛ يُطابق مع IM Section 7 ودليل الصيانة.*
- [ ] التيار يصل عبر مرحّل الطاقة الخارجية في وحدة توزيع الطاقة، مع حماية تمنع إغلاقه عند القطبية المعكوسة. — *وصف عام من الذاكرة لدوائر الطاقة الخارجية (FAA-H-8083-31B Chapter 9)؛ وجود حماية القطبية في 172S يُطابق مع مخطط POH.*
- [ ] إجراء التشغيل بالطاقة الخارجية وترتيب المفاتيح فيه. — *التفاصيل في IM Section 7 وملحقات POH؛ لم تُنقل هنا عمداً، ويُطابق ما ذُكر من مبادئ مع POH الحالي.*
- [ ] AC 43.13-1B الفصل 11 يتناول النظم الكهربائية. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### firewall — الجدار الناري
- [ ] مادة الجدار الناري في 172 تحديداً معدن مقاوم للنار كالفولاذ المقاوم للصدأ. — *كتاب هيكل الطائرة يذكر المواد الشائعة عموماً؛ مادة جدار 172 تُطابق مع دليل الصيانة أو كتالوج قطع الهيكل.*
- [ ] البطارية الرئيسية في 172S مركّبة على الجانب الأمامي للجدار الناري، وصمام هواء التدفئة عند الجدار. — *من الدرسين E012 وP027؛ يُطابق مع دليل المعلومات (Section 7).*
- [ ] الهبوط القاسي على العجلة الأمامية أو اصطدام المروحة بالأرض قد يضر الجدار الناري وقاعدة المحرك. — *ملاحظة ورشة عامة؛ مسار حمل العجلة الأمامية في 172 يُطابق مع دليل الصيانة.*
### flap_switch_indicator — ذراع مفتاح القلابات ومؤشر وضعها
- [ ] النظام يعمل بالاختيار المسبق بآلية متابعة ومفاتيح حد، والمؤشر يتبع موضع القلابة الفعلي لا موضع الذراع. — *من الذاكرة ومن الدرس E051؛ يُطابق مع وصف نظام القلابات في دليل المعلومات (Section 7).*
- [ ] الذراع في الجزء الأسفل من اللوحة على يمين ذراع الخليط. — *من الدرس P025 والملحق D؛ الموضع في طائرات NXi يُطابق مع صورة اللوحة في دليل المعلومات.*
- [ ] مقبض ذراع القلابات على شكل مقطع جناح صغير ليُعرف باللمس. — *من الذاكرة لتصميم مقابض القمرة؛ يُطابق مع صورة اللوحة ولم يُتحقق من متطلب تنظيمي في sources.json.*
### front_spar — العارضة الأمامية
- [ ] دعامة الجناح في 172 تتصل بالجناح عند العارضة الأمامية، والعارضة تتصل عند الجذر بوصلة في سقف المقصورة ومنها بالعارضة العابرة. — *من فهم عام لبنية أجنحة سيسنا العلوية؛ يُطابق مع دليل الصيانة أو كتالوج قطع الهيكل.*
### fuel_air_control_unit — وحدة التحكم بالوقود والهواء (الحاقن)
- [ ] حاقن IO-360-L2A من النوع الذي يوازن قوة الهواء بقوة ضغط الوقود بأغشية، كما يصفه كتاب محرك الطائرة. — *الوصف العام من FAA-H-8083-32B (Chapter 2) كما نتذكره؛ نوع الحاقن في 172S يُطابق مع دليل المعلومات وكتالوج القطع، دون نسخ نص صانع النظام.*
- [ ] الوحدة في أسفل المحرك على مدخل مجمّع السحب وأمامها صندوق الهواء. — *من الذاكرة لتركيب 172S ومن بطاقة intake_pipe؛ يُطابق مع دليل الصيانة.*
- [ ] محرك الحقن أقل تعرضاً لجليد التبخر، لكن جليد الصدم قد يسد مدخل الهواء أو المرشح. — *من الذاكرة لـPHAK (Chapter 7)؛ يُطابق الصياغة.*
- [ ] في الوحدة مصفاة لدخول الوقود تُنظف دورياً. — *من الذاكرة لأنظمة الحقن الشائعة؛ وجودها وفترتها يُطابقان مع دليل الصيانة.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات وأنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### fuel_distribution_valve — صمام توزيع الوقود (المشعب)
- [ ] مهام صمام التوزيع الثلاث (إبقاء الوقود تحت ضغط، وتقسيمه، وقطع الخطوط عند القطع) وعمل الغشاء والصمام بالنابض. — *ملخّص بكلماتنا من الذاكرة لـFAA-H-8083-32B (Chapter 2)؛ يُطابق الصياغة ونوع الصمام في IO-360-L2A.*
- [ ] الصمام فوق المحرك بين صفي الأسطوانات، وخطوط الفوهات من الفولاذ المقاوم للصدأ. — *من الذاكرة لتركيب لايكومنغ؛ يُطابق مع كتالوج القطع.*
- [ ] الوقود المتسرب يترك أثراً جافاً ملوناً (أزرق في 100LL). — *معرفة ورشة عامة؛ ألوان درجات الوقود غير موجودة في content/facts، وتُطابق مع IM Section 8.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات وأنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### fuel_filler_cap — غطاء تعبئة الوقود المهوّى
- [ ] الخزانان في 172S يُهوّيان عبر أغطية التعبئة المهوّاة وخط التهوية تحت الجناح. — *من وصف IM Section 7 كما نتذكره وبكلماتنا؛ تفاصيل التهوية تُطابق في الطائرة الحالية.*
- [ ] المانع المتصلب أو المتشقق طريق معروف لدخول ماء المطر إلى الخزان. — *معرفة عامة من الذاكرة عن نشرات FAA للأجنحة الرطبة في طائرات سيسنا؛ النشرة المحددة ليست في sources.json.*
- [ ] الغطاء غير المقفل قد يسحب الضغط المنخفض فوق الجناح الوقود منه في الطيران. — *ملاحظة تشغيل عامة من الذاكرة؛ لم تُربط بنص منشور.*
- [ ] التعبئة حتى العلامة تعطي {{fact:fuel.reduced_usable_per_tank}} قابلة للاستعمال في كل خزان. — *من IM إصدار 2004؛ تحقق من شكل العلامة وقيمتها في POH الطائرة الحالية.*
- [ ] احتياطات التزود (الربط الكهربائي وإبعاد مصادر الشرر) في كتاب هيكل الطائرة الفصل 14 وكتاب الأساسيات الفصل 1. — *من الذاكرة لـFAA-H-8083-31B وFAA-H-8083-30B؛ يُطابق القسم.*
### fuel_injection_nozzle — فوهة حقن الوقود
- [ ] فوهات IO-360-L2A من نوع تنفيس الهواء، فيها فتحات يدخل منها هواء يحسن التذرير ويقلل أثر خلخلة السحب عند الخمول. — *الوصف العام من FAA-H-8083-32B (Chapter 2) كما نتذكره؛ نوع الفوهات في هذا المحرك يُطابق مع كتالوج القطع.*
- [ ] الفوهة الجزئية الانسداد تُفقر أسطوانتها فتتغير حرارة عادمها أو يخشن المحرك. — *معرفة تشخيص عامة من الذاكرة؛ اتجاه تغير حرارة العادم يعتمد على ضبط الخليط، ويُطابق مع منشورات صانع المحرك.*
- [ ] التنظيف بالمذيب دون إدخال سلك، وتركيب كل فوهة في موضعها. — *ممارسة عامة من الذاكرة؛ الطريقة والفترة تُطابقان مع دليل الصيانة ومنشورات صانع النظام.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات وأنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### fuel_reservoir_tank — خزان الوقود الاحتياطي الصغير
- [ ] الخزان الاحتياطي تحت أرضية المقصورة بعد المنتقي وقبل المضخة الإضافية، وصمام تصريفه تحت جسم الطائرة. — *الترتيب من وصف IM Section 7 كما نتذكره ومن الدرس P020؛ الموضع الدقيق وموضع صمام التصريف يُطابقان مع دليل الصيانة.*
- [ ] وظيفته إبقاء خط التغذية ممتلئاً لحظات حين ينكشف مخرج الخزان في الجناح. — *تفسير وظيفي عام من الذاكرة؛ يُطابق مع وصف IM Section 7 ودليل الصيانة.*
- [ ] للخزان الاحتياطي خط تهوية متصل بالخزانات. — *من الذاكرة لتصميم 172S؛ يُطابق مع مخطط نظام الوقود في IM Section 7.*
- [ ] كتاب هيكل الطائرة يذكر تصميم الأنظمة لتصريف الماء والشوائب من أخفض النقاط. — *من الذاكرة لـFAA-H-8083-31B (Chapter 14)؛ يُطابق الصياغة.*
### fuel_sampler_drain — كأس أخذ عينة الوقود وصمام التصريف
- [ ] نقاط التصريف في 172S في أسفل الخزانين وفي الخزان الاحتياطي وفي مصفاة الوقود. — *من الدرس P020 ومن الذاكرة؛ عدد نقاط التصريف ومواضعها يختلف حسب سنة الصنع، ويُطابق مع IM Section 4/8 وPOH الطائرة.*
- [ ] مصادر التلوث كما يذكرها كتاب هيكل الطائرة: التكثف، والمانعات التالفة، والوقود الملوث من المصدر، والدرجة الخطأ. — *من الذاكرة لـFAA-H-8083-31B (Chapter 14)؛ يُطابق القسم والصياغة.*
- [ ] وقود بلون لا يطابق الدرجة المعتمدة أو برائحة الكيروسين علامة على درجة خطأ. — *ألوان درجات الوقود غير موجودة في content/facts؛ تُطابق مع IM Section 2/8 ومع SSL28.*
- [ ] إعادة الوقود النظيف من العينة إلى الخزان تتبع إجراءات المشغل. — *ممارسة تختلف بين المشغلين؛ لم تُربط بنص منشور.*
- [ ] AC 43.13-1B الفصل 8 يتناول أنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
- [ ] عدد نقاط التصريف ومواقعها، ومنها نقطة صمام انتقاء الوقود. — *تغيّرت مع الأرقام التسلسلية؛ من ملخصات بحث (parts-04). تحقق في IM/POH القسم 4.*
### fuel_selector_valve — صمام انتقاء خزان الوقود
- [ ] منتقي 172S بثلاثة مواضع LEFT وRIGHT وBOTH بلا موضع إغلاق، وكان لمنتقي بعض طرازات 172 الأقدم موضع إغلاق. — *المواضع الثلاثة من اسم الكتالوج وIM Section 7؛ موضع OFF في طرازات ما قبل 1996 مدرج في needs_review_seed ويُطابق لكل طراز.*
- [ ] عدم تساوي السحب في موضع BOTH إن لم يُحفظ الجناحان مستويين، والتصحيح باختيار الخزان الأكثر وقوداً، والإقلاع والهبوط على BOTH، واختيار خزان واحد على الأرض المائلة. — *ملخّص بكلماتنا لملاحظات IM Section 2/7 كما نتذكرها؛ يُطابق النص الحالي في POH.*
- [ ] مقبض المنتقي على الأرضية بين المقعدين والصمام تحته، ويُوصل إليه من لوح في الأرضية. — *من الذاكرة لتركيب 172S؛ يُطابق مع دليل الصيانة.*
- [ ] منتقٍ متوقف بين موضعين قد يقلل تدفق الوقود. — *ملاحظة ورشة عامة من الذاكرة؛ لم تُربط بنص منشور.*
- [ ] PHAK يذكر أن سوء استعمال المنتقي قد يسبب انقطاع الوقود عن المحرك. — *من الذاكرة لـPHAK (Chapter 7)؛ يُطابق الصياغة وموضعها.*
### fuel_shutoff_valve — صمام قطع الوقود
- [ ] مقبض أحمر في المنصة: مدفوع مفتوح، ومسحوب مقطوع. — *من الدرس P020 ومن الذاكرة لـIM Section 7؛ يُطابق موضع المقبض ولونه في الطائرة الحالية.*
- [ ] الصمام بعد الخزان الاحتياطي والمضخة الإضافية وقبل المصفاة، وجسمه تحت الأرضية أو عند الجدار الناري. — *الترتيب من وصف IM Section 7 كما نتذكره؛ موضع جسم الصمام من الذاكرة ويُطابق مع دليل الصيانة.*
- [ ] مقبض مسحوب جزئياً قد يقلل التدفق فيفقد المحرك قدرته في الإقلاع. — *ملاحظة سلامة عامة من الذاكرة؛ لم تُربط بتقرير منشور.*
- [ ] كتاب محرك الطائرة يشرح في فصل الحماية من الحريق قطع الوقود عن حجرة المحرك. — *من الذاكرة لـFAA-H-8083-32B (Chapter 9)؛ يُطابق القسم.*
### fuel_strainer — مصفاة الوقود
- [ ] المصفاة في 172S بعد صمام القطع وقبل المضخة الميكانيكية، ومثبتة على الجدار الناري من جهة المحرك. — *الترتيب من وصف IM Section 7 كما نتذكره ومن الدرس P020؛ موضع التثبيت وطريقة الوصول إلى صمام التصريف من الذاكرة، ويُطابقان مع دليل الصيانة.*
- [ ] كتاب هيكل الطائرة يصف المصفاة الرئيسية في أخفض نقطة من النظام مع وعاء للترسيب وشبكة وصمام تصريف. — *من الذاكرة لـFAA-H-8083-31B (Chapter 14)؛ يُطابق الصياغة.*
- [ ] تنظيف مصافي الوقود أو استبدال عناصرها من الصيانة الوقائية في نموذج FAA. — *من الذاكرة لـ14 CFR Part 43 Appendix A (c)؛ لا مصدر لـAppendix A في sources.json؛ تحقق في eCFR، وأنظمة السلطة المحلية قد تختلف.*
- [ ] AC 43.13-1B الفصل 8 يتناول أنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### fuel_tank — خزان الوقود المدمج في الجناح
- [ ] خزانات 172S مدمجة في الجناح (جناح رطب) بين العارضتين الأمامية والخلفية في الجزء الداخلي من الجناح. — *الكتالوج يسميها Integral؛ حدود الحيز بين العارضات والأضلاع من الذاكرة، وتُطابق مع دليل الصيانة.*
- [ ] كميات الوقود: {{fact:fuel.per_tank}} لكل خزان منها {{fact:fuel.usable_per_tank}} قابلة للاستعمال، والمجموع {{fact:fuel.total}}، وغير القابل {{fact:fuel.unusable}}. — *من IM إصدار 2004؛ تحقق من مطابقتها لـPOH طائرات 172S الحالية ولطائرتك بعينها.*
- [ ] الماء قد يُحتجز خلف ضلع أو تجعّد في القشرة بعيداً عن نقطة التصريف. — *معرفة عامة عن الأجنحة الرطبة من الذاكرة؛ تُطابق مع AF Chapter 14 أو نشرات FAA عن تلوث الوقود بالماء.*
- [ ] كتاب هيكل الطائرة يشرح الخزان المدمج واحتياطات العمل داخله وإصلاح المانع. — *من الذاكرة لـFAA-H-8083-31B (Chapter 14)؛ يُطابق القسم.*
- [ ] AC 43.13-1B الفصل 8 يتناول أنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### fuel_vent_line — خط تهوية الوقود مع صمام عدم الرجوع
- [ ] في 172S يخرج خط التهوية من أسفل الجناح الأيسر قرب دعامة الجناح، ويتصل الخزانان بخط تهوية بينهما، والأغطية مهوّاة أيضاً. — *من وصف IM Section 7 كما نتذكره وبكلماتنا، ومن الدرس P020؛ يُطابق في الطائرة الحالية.*
- [ ] صمام عدم الرجوع يسمح للهواء بالدخول بسهولة ويحدّ من خروج الوقود عبر الخط. — *وصف وظيفي عام من الذاكرة؛ طريقة عمل الصمام وما إذا كان يسمح بتنفيس الضغط الزائد تُطابق مع دليل الصيانة.*
- [ ] قطرات الوقود من فتحة التهوية بخزانات ممتلئة في يوم حار غالباً من التمدد الحراري. — *ملاحظة تشغيل عامة من الذاكرة؛ لم تُربط بنص منشور.*
- [ ] AC 43.13-1B الفصل 8 يتناول أنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### fuselage — جسم الطائرة شبه الأحادي القشرة
- [ ] الأجنحة تُثبت في سقف المقصورة، والدعامتان وجهاز الهبوط الرئيسي في أسفلها، فتتركز الأحمال حول هذه النقاط. — *من فهم عام ومن الدرسين E040 وE041؛ يُطابق مع دليل الصيانة.*
- [ ] رواسب العادم على البطن والماء المتجمع تحت الأرضية من أسباب التآكل الشائعة في جسم 172. — *ملاحظة ورشة عامة من الدرس E041؛ لم تُربط بنشرة محددة.*
### g1000_displays_gi275 — شاشات G1000 NXi والجهاز الاحتياطي GI 275
- [ ] وظائف GI 275 في تركيب 172 (الموقف والسرعة والارتفاع) وموضعه في اللوحة، وأنه يحل محل الأجهزة الميكانيكية في الطائرات المسلَّمة بعد {{fact:cockpit.gi275_after}}. — *حزمة الكاتب: وظائف GI 275 وحجمه في تركيب 172 needs_review؛ المؤكد استبداله للأجهزة الميكانيكية وبطاريته (CAP172S).*
- [ ] الوحدات خلف اللوحة (حاسوب بيانات الهواء، AHRS، وحدات الراديو والملاحة، وحدة حساسات المحرك) والانتقال إلى الوضع الاحتياطي تلقائياً أو بالزر الأحمر في لوحة الصوت. — *وصف وظيفي من ملف القمرة ومن الذاكرة لدليل المرجع؛ أسماء الوحدات وتوزيعها في 172S NXi يُطابق مع CRG ودليل الصيانة.*
- [ ] الفقرة (i) من الملحق D في Part 43 تشمل الأجهزة الإلكترونية وأسلاكها وربطها وتدريعها وهوائياتها. — *ترقيم فقرات الملحق D وصياغتها من الذاكرة؛ يُطابق مع نص eCFR.*
- [ ] إعادة تحميل البرمجيات والإعدادات بعد استبدال أي وحدة، واختبار بطارية الجهاز الاحتياطي حسب صانعه. — *ممارسة عامة لأنظمة الإلكترونيات المتكاملة من الذاكرة؛ يُطابق مع GMM وتعليمات صانع GI 275.*
### horizontal_stabilizer — المثبت الأفقي
- [ ] بنية المثبت الأفقي في 172: عوارض وأضلاع وقشرة مبرشمة، يُثبت بحواجز مخروط الذيل، وتُعلَّق دفة الارتفاع على حافته الخلفية. — *وصف عام من كتاب هيكل الطائرة (Chapter 1) ومن الدرسين E041 وE042؛ يُطابق مع دليل الصيانة أو كتالوج قطع الهيكل.*
- [ ] زاوية المثبت الأفقي في 172 ثابتة، والموازنة بلسان على دفة الارتفاع. — *فهم عام لتصميم 172؛ يُطابق مع وصف نظام الموازنة في دليل المعلومات (Section 7).*
- [ ] دليل المعلومات ينهى عن استعمال الأسطح الأفقية والعمودية لتحريك الطائرة باليد، ويذكر نقاط دفع بديلة. — *من الذاكرة لقسم المناولة الأرضية في دليل المعلومات (Section 8)؛ يُطابق النص ونقاط الدفع المذكورة.*
### ignition_harness — حزمة أسلاك الإشعال
- [ ] تدريع الأسلاك يمنع تشويش الراديو، والعازل الضعيف قد يسرب الجهد إلى التدريع خصوصاً في الارتفاع، ويُختبر العزل بجهاز خاص. — *وصف عام من الذاكرة لـFAA-H-8083-32B (Chapter 4)؛ يُطابق الصياغة وموضعها.*
- [ ] نهاية السلك عند الشمعة فيها نابض تماس وعازل وصامولة تُحكم على الشمعة. — *من الذاكرة لأسلاك الإشعال المدرّعة؛ تصميم نهايات حزمة IO-360-L2A يُطابق مع كتالوج القطع.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات والوقود والعادم والمراوح. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### ignition_switch — مفتاح الإشعال
- [ ] المفتاح في اللوحة السفلى على يسار الطيار ويُدار بمفتاح معدني، وموقع START يعود بنابض إلى BOTH ويغلق دائرة مرحّل بادئ التشغيل. — *من IM Section 7 كما نتذكره ومن الدرس P022؛ مسار دائرة البادئ (عبر مرحّل) يُطابق مع مخطط POH.*
- [ ] في R يعمل المغناطيس الأيمن ويُطفأ الأيسر، وفي L العكس. — *منطق عام لمفاتيح المغانيط من PHAK Chapter 7 ومن الدرس P022؛ يُطابق الصياغة.*
- [ ] شكل المفتاح وتسمياته ومنطقه قد تختلف في الطائرات بالإشعال الإلكتروني المزدوج. — *شكل مفتاح التشغيل مع dual EIS مدرج في needs_review_seed؛ يُطابق مع POH طائرة مسلَّمة بهذا النظام.*
- [ ] الفقرة (c) من الملحق D في Part 43 تشمل الأجهزة وأدوات التحكم بالمحرك في المقصورة. — *ملخص من الذاكرة؛ يُطابق مع نص eCFR.*
### induction_air_filter — مرشح هواء السحب
- [ ] مدخل هواء السحب في مقدمة غطاء المحرك، والمرشح خلفه أمام صندوق الهواء. — *من الذاكرة لتركيب 172S؛ يُطابق مع IM Section 7 ودليل الصيانة.*
- [ ] انسداد المرشح يجعل خلخلة المحرك تفتح باب الهواء البديل تلقائياً، فيدخل هواء غير مرشح من داخل الغطاء. — *من وصف IM Section 7 كما نتذكره وبكلماتنا؛ يُطابق في POH الحالي.*
- [ ] كتاب محرك الطائرة يشرح خدمة مرشح السحب وأثر انسداده على القدرة. — *من الذاكرة لـFAA-H-8083-32B (Chapter 3)؛ يُطابق الصياغة وموضعها.*
- [ ] الغسل أو النفخ بالهواء غير مسموح إلا بإذن الدليل لنوع المرشح. — *ممارسة عامة من الذاكرة؛ نوع مرشح 172S وطريقة خدمته تُطابقان مع IM Section 8 ودليل الصيانة.*
### intake_pipe — أنبوب السحب
- [ ] مسار هواء السحب في 172S: المرشح ثم صندوق الهواء ثم وحدة التحكم بالوقود والهواء ثم مجمّع السحب في أسفل المحرك ثم أنابيب السحب. — *من الذاكرة لتصميم IO-360-L2A في 172S (مجمّع السحب مدمج بحوض الزيت حسب ما نتذكر)؛ يُطابق مع دليل الصيانة وكتالوج قطع لايكومنغ.*
- [ ] فوهات الحقن في رؤوس الأسطوانات قرب صمام السحب، فأنابيب السحب تحمل هواءً فقط. — *معرفة عامة عن نظام الحقن المستمر من FAA-H-8083-32B (Chapter 2) كما نتذكرها؛ يُطابق لمحرك IO-360-L2A.*
- [ ] الأنبوب يتصل بوصلة مرنة ومشابك من طرف، وبشفة وحشية على الأسطوانة من الطرف الآخر. — *وصف عام من الذاكرة؛ يُطابق مع كتالوج القطع.*
- [ ] تسرب هواء السحب يُفقر خليط الأسطوانة ويظهر أكثر عند القدرة المنخفضة. — *معرفة عامة من FAA-H-8083-32B (Chapter 3) كما نتذكرها؛ يُطابق النص.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات وأنظمة الوقود. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### intercylinder_baffle — حاجز التبريد بين الأسطوانات
- [ ] تبريد المحرك يقوم على فرق الضغط: ضغط أعلى فوق الأسطوانات وأقل تحتها، والهواء يخرج من فتحة أسفل الغطاء. — *ملخص من الذاكرة لـFAA-H-8083-32B (Chapter 6) وPHAK (Chapter 7)؛ يُطابق النص.*
- [ ] حاجز ما بين الأسطوانات يسد الفراغ بين أسطوانتين متجاورتين ويجبر الهواء حول الجانب السفلي من الأسطوانة. — *وصف عام من الذاكرة؛ شكل الحاجز ووسيلة تثبيته في IO-360-L2A تُطابقان مع كتالوج القطع.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### magnetos — المغناطيس (الماغنيتو) الأيسر والأيمن
- [ ] صار الإشعال الإلكتروني المزدوج قياسياً في طائرات Skyhawk الجديدة منذ {{fact:eis.skyhawk_standard_year}}، ثم في بقية طائرات Cessna المكبسية الجديدة منذ {{fact:eis.standard_year}}. — *اقترح تقرير التدقيق parts-05 (بالبحث) أن إعلان الصانع TXTEIS في 2025 جعل الإشعال الإلكتروني المزدوج قياسياً في Skyhawk، وأن خبر AVWEB-EIS في 2026 وسّعه لبقية الطائرات المكبسية؛ الحقيقتان needs_review/prior_research حتى يُفتح الإعلانان وPOH طائرة مسلَّمة.*
- [ ] المغناطيسان على علبة الملحقات واحد على كل جانب، وعلى أحدهما على الأقل وصلة دفع للتشغيل. — *من الذاكرة لتصميم لايكومنغ؛ عدد وصلات الدفع وموضعها في IO-360-L2A يُطابق مع كتالوج القطع.*
- [ ] مكونات المغناطيس (مغناطيس دائم، ملف أولي وثانوي، نقاط قطع ومكثف، موزع) ووظيفة وصلة الدفع. — *وصف عام من الذاكرة لـFAA-H-8083-32B (Chapter 4)؛ يُطابق الصياغة، وبعض المغانيط الحديثة قد تختلف.*
- [ ] سلك الإطفاء المقطوع يُبقي المغناطيس حياً والمفتاح على OFF. — *من PHAK Chapter 7 كما نتذكره ومن الدرس P022؛ يُطابق الصياغة في FAA-H-8083-25C.*
### main_gear_strut — دعامة العجلة الرئيسية الفولاذية النابضية
- [ ] الدعامة الرئيسية في 172S أنبوبية من فولاذ نابضي تخرج من أسفل الجسم تحت المقصورة، ويمتد خط المكبح على طولها. — *الكتالوج يسميها أنبوبية؛ طريقة التثبيت في الجسم ومسار خط المكبح من الذاكرة ومن الدرس E055، وتُطابق مع دليل الصيانة.*
- [ ] وصف كتاب هيكل الطائرة لجهاز الهبوط النابضي: البساطة، وإعادة معظم الطاقة، وقلة التبديد. — *ملخص من الذاكرة لـFAA-H-8083-31B (Chapter 13) ومن الدرس E055؛ يُطابق النص.*
- [ ] بعد الارتداد في الهبوط لا يُدفع الأنف إلى الأسفل، وقد تكون إعادة المحاولة هي الحل. — *من الذاكرة لكتيب الطيران بالطائرة (Chapter 9)؛ يُطابق النص.*
### main_wheel_tire — العجلة والإطار الرئيسي
- [ ] عجلة 172S الرئيسية منقسمة إلى نصفين يجمعهما براغي ربط، وفيها محملا بكرات مخروطية، وقرص المكبح مثبت بها ويدور معها. — *وصف عام من كتاب هيكل الطائرة (Chapter 13) كما نتذكره ومن الدرس E058؛ نوع العجلة والمكبح المركّبين يُطابق مع دليل الصيانة وكتالوج القطع.*
- [ ] إطارات 172 غالباً بأنبوب داخلي. — *من الذاكرة ومن الدرس E059؛ يُطابق مع كتالوج القطع للطائرة المعنية.*
- [ ] ربط أنماط الاهتراء بأسبابها (الكتفان للضغط الناقص، والوسط للزائد، والحافة للمحاذاة، والبقعة المسطحة للانزلاق مفرملاً). — *ملخص من الذاكرة لـFAA-H-8083-31B (Chapter 13)؛ يُطابق النص.*
- [ ] AC 43.13-1B الفصل 9 يتناول فحص جهاز الهبوط والإطارات والمكابح. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ رقم الفصل والقسم من الذاكرة ويُطابق مع النشرة.*
### master_avionics_switches — المفتاح الرئيسي ومفتاح الإلكترونيات
- [ ] الربط بين نصفي المفتاح الرئيسي: تشغيل ALT يشغّل BAT، وإطفاء BAT يطفئ ALT، ويمكن إطفاء ALT وحده. — *من IM Section 7 كما نتذكره ومن الدرس P023؛ يُطابق مع POH طائرة NXi.*
- [ ] مفتاح الإلكترونيات في لوحة NXi بنصفين BUS 1 وBUS 2، ويُشغَّل بعد استقرار المحرك. — *من ملف القمرة وقائمة CAPCL؛ ترتيب المفاتيح وتسمياتها في اللوحة يُطابق مع POH الحالي.*
- [ ] البطارية الاحتياطية تغذي الناقل الأساسي في اختبار ما قبل التشغيل فتضيء شاشة الطيران الرئيسية. — *من تسلسل CAPCL كما لُخّص في حزمة الكاتب؛ يُطابق مع POH الطائرة.*
### muffler_heat_shroud — كاتم الصوت مع غلاف التسخين
- [ ] في 172S يأتي هواء التدفئة من غلاف حول الكاتم عبر أنبوب مرن إلى صمام عند الجدار الناري، ومنه إلى المقصورة وفتحات إزالة الضباب. — *من وصف IM Section 7 كما نتذكره ومن الدرس P027؛ يُطابق مع POH الطائرة الحالية.*
- [ ] حواجز الكاتم الداخلية قد تنفصل وتسد المخرج جزئياً فتنقص القدرة. — *من الذاكرة لـFAA-H-8083-32B (Chapter 3)؛ يُطابق الصياغة وموضعها.*
- [ ] بعض عيوب الكاتم لا تظهر بالنظر وحده، وقد تنطبق على نظام العادم توجيهات صلاحية أو نشرات خدمة. — *ملاحظة عامة من الذاكرة؛ طريقة الفحص (نظرية أو بالضغط) وما ينطبق من توجيهات يُؤخذ من دليل الصيانة وبحث التوجيهات لرقم الطائرة التسلسلي.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات والوقود والعادم والمراوح. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### nose_gear_fork — شوكة العجلة الأمامية
- [ ] الشوكة في أسفل الجزء المنزلق من الدعامة، وذراع منع الدوران يصلها بالجزء العلوي وينقل إليها التوجيه. — *وصف عام لطائرات سيسنا من الذاكرة ومن الدرس E062؛ يُطابق مع دليل الصيانة وكتالوج القطع.*
- [ ] تنبيهات أجنبية عن شوكات العجلة الأمامية في طائرات سيسنا ذات المحرك الواحد، وعن أنبوب التوجيه في طرازات 150 و172 و175. — *المصدران CASA-NLG وTC-STEER بحث سابق: النص والانطباق والفحص الموصى به لم يُتحقق منها، ولا تفاصيل منهما في البطاقة.*
- [ ] الشوكة المتشققة تُستبدل عادة، ولا يُجلخ الشق ولا يُلحم إلا بإجراء معتمد. — *ممارسة عامة لقطع جهاز الهبوط الرئيسية من الدرس E062؛ تُطابق مع دليل الصيانة.*
### nose_gear_strut — دعامة العجلة الأمامية الممتصة للصدمات (هواء/زيت)
- [ ] الدعامة الأمامية مثبتة في البنية الأمامية قرب الجدار الناري. — *من الذاكرة؛ مسار حمل العجلة الأمامية ونقاط تثبيتها في 172S تُطابق مع دليل الصيانة (انظر بطاقة firewall).*
- [ ] حدبة توسيط داخل الدعامة، وذراع منع الدوران، وربط مخمد الاهتزاز ونابض التوجيه بالدعامة. — *وصف عام لدعامات سيسنا الأمامية من الذاكرة ومن الدرسين E056 وE057؛ يُطابق مع دليل الصيانة.*
- [ ] ترتيب الخدمة العام: رفع الوزن، وتفريغ الهواء، والتعبئة بالسائل، وإخراج الهواء المحبوس، والنفخ والدعامة ممتدة. — *ملخص من الذاكرة لكتاب هيكل الطائرة (Chapter 13) ومن الدرس E056؛ إجراء 172S ومستوى السائل والغاز المسموح في دليل الصيانة.*
### nose_wheel_tire — العجلة والإطار الأمامي
- [ ] العجلة الأمامية في 172S منقسمة إلى نصفين وفيها محملا بكرات مخروطية، وبلا مكبح. — *وصف عام من كتاب هيكل الطائرة (Chapter 13) كما نتذكره ومن الدرس E058؛ يُطابق مع دليل الصيانة وكتالوج القطع.*
- [ ] عدم اتزان الإطار وضغطه غير الصحيح وارتخاء المحمل قد تسهم في اهتزاز العجلة الأمامية. — *ملخص من الذاكرة لـFAA-H-8083-31B (Chapter 13) ومن الدرسين E057 وE059؛ يُطابق مع جدول الأعطال في دليل الصيانة.*
- [ ] في الأرض اللينة يبقي الطيار الحمل عن العجلة الأمامية بعجلة التحكم. — *من الذاكرة لكتيب الطيران بالطائرة (Chapter 9 للهبوط على أرض لينة)؛ يُطابق رقم الفصل والنص.*
- [ ] AC 43.13-1B الفصل 9 يتناول فحص جهاز الهبوط والإطارات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### oil_cooler — مبرّد الزيت
- [ ] مبرّد الزيت في 172S مثبت على حواجز التبريد قرب مؤخرة المحرك ويأخذ هواءه من الهواء الذي تدفعه الحواجز حول الأسطوانات. — *من الذاكرة لتركيب 172S؛ الموضع ومصدر الهواء يُطابقان مع دليل الصيانة.*
- [ ] البرادة بعد عطل داخلي قد تبقى في المبرّد، وقد يطلب الصانع تنظيفه أو استبداله. — *معرفة عامة من الذاكرة عن منشورات صانعي المحركات؛ الإجراء الملزم يُطابق مع منشورات لايكومنغ ودليل الصيانة.*
- [ ] تخفيف زاوية الصعود لزيادة هواء التبريد عند ارتفاع حرارة الزيت. — *ممارسة تشغيل عامة من PHAK (Chapter 7) كما نتذكرها؛ تُطابق مع توصيات POH.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### oil_cooler_bypass_valve — صمام تجاوز مبرد الزيت
- [ ] الصمام حراري: يبقي طريق التجاوز مفتوحاً والزيت بارد، ويغلقه حين يسخن الزيت، ويفتح أيضاً إن ارتفع الضغط لزيت ثقيل أو مبرّد مسدود. — *وصف عام من FAA-H-8083-32B (Chapter 6) كما نتذكره؛ وظيفة الصمام في IO-360-L2A تُطابق مع منشورات لايكومنغ.*
- [ ] في محركات لايكومنغ الأفقية يكون الصمام غالباً في علبة الملحقات قرب وصلات المبرّد. — *من الذاكرة؛ الموضع في IO-360-L2A يُطابق مع كتالوج القطع.*
- [ ] صمام عالق على طريق التجاوز سبب ممكن لارتفاع حرارة الزيت مع مبرّد نظيف. — *ملاحظة تشخيص عامة من الذاكرة؛ تُطابق مع دليل التشخيص في منشورات صانع المحرك.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### oil_filler_dipstick — غطاء تعبئة الزيت ومقياس المستوى
- [ ] الغطاء والمقياس قطعة واحدة في مؤخرة المحرك من أعلاه، ويُوصل إليهما من باب صغير في غطاء المحرك العلوي. — *من الذاكرة لتركيب 172S؛ يُطابق الموضع وشكل الباب مع دليل المعلومات (Section 7/8) أو دليل الصيانة.*
- [ ] الزيت الزائد عن الحاجة يخرج من فتحة التنفس، ولذلك يوصي الدليل بمستوى أقل من الامتلاء للرحلات القصيرة. — *ملخّص من الذاكرة لتوصية IM Section 8 بلا أرقام؛ يُطابق النص الحالي في POH.*
- [ ] الغطاء غير المحكم قد يسمح لضغط الغازات داخل علبة المرفق بدفع الزيت إلى الخارج في الطيران. — *ملاحظة ورشة عامة من الذاكرة؛ لم تُربط بنص منشور.*
- [ ] كتاب محرك الطائرة يشرح في فصل التزييت والتبريد أن الزيت في نظام الحوض الرطب مخزون في المحرك ويُقاس فيه. — *من الذاكرة لـFAA-H-8083-32B (Chapter 6)؛ يُطابق الصياغة وموضعها.*
### oil_filter — مرشح الزيت كامل التدفق
- [ ] مرشح IO-360-L2A في 172S ملولب يُستبدل كاملاً ويُثبت على علبة الملحقات. — *من الذاكرة لتصميم لايكومنغ ومن بطاقة accessory_housing؛ يُطابق مع كتالوج القطع ودليل الصيانة.*
- [ ] في المرشح كامل التدفق صمام تجاوز يفتح إن انسد العنصر أو كان الزيت بارداً وثقيلاً. — *وصف عام من FAA-H-8083-32B (Chapter 6) كما نتذكره؛ موضع صمام التجاوز (في المرشح أو قاعدته) يُطابق لهذا المحرك.*
- [ ] سعة النظام {{fact:oil.total}} تشمل الزيت داخل المرشح. — *حسب الدرس E026 ومن الذاكرة لـIM Section 1؛ يُطابق الصياغة.*
- [ ] تأمين المرشح بسلك الأمان. — *ممارسة شائعة في محركات لايكومنغ من الذاكرة؛ طريقة التأمين تُؤخذ من دليل الصيانة ومنشورات صانع المحرك.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### oil_pump — مضخة الزيت
- [ ] مضخة زيت IO-360-L2A مضخة تروس موجبة الإزاحة داخل علبة الملحقات، ومعها صمام تنظيم الضغط. — *من الذاكرة لـFAA-H-8083-32B (Chapter 6) ولتصميم لايكومنغ؛ يُطابق مع دليل المشغل وكتالوج القطع.*
- [ ] مسار الزيت: الحوض ثم مصفاة الشفط ثم المضخة ثم المرشح ثم الممرات والمحامل، ثم العودة بالجاذبية إلى الحوض. — *ملخص من الذاكرة؛ موضع المبرد وصمام تجاوزه في المسار يُطابق مع دليل الصيانة.*
- [ ] صمام تنظيم الضغط يعيد الزيادة إلى جهة السحب أو الحوض. — *وصف عام من FAA-H-8083-32B (Chapter 6) كما نتذكره؛ يُطابق لمحرك IO-360-L2A.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### oil_sump_screen — حوض الزيت ومصفاة الشفط
- [ ] الحوض يُثبت في أسفل علبة المرفق، ومصفاة الشفط عند فتحة السحب فيه، وفي أسفله سدادة أو صمام تصريف. — *وصف عام من الذاكرة؛ تصميم حوض IO-360-L2A وموضع المصفاة يُطابقان مع دليل المشغل وكتالوج القطع.*
- [ ] في IO-360-L2A يمر مجمّع السحب عبر حوض الزيت، فيرتبط الحوض بأنابيب السحب. — *من الذاكرة لتصميم لايكومنغ؛ ذُكر فقط في الروابط، ويُطابق مع كتالوج القطع قبل ذكره في النص.*
- [ ] صياغة الفقرة (d) من الملحق D في Part 43 عن فحص المصافي وسدادات تصريف الحوض. — *ملخص من الذاكرة؛ يُطابق مع نص eCFR.*
- [ ] يُصرَّف الزيت والمحرك دافئ لأنه يحمل الشوائب والماء. — *ممارسة عامة من الذاكرة؛ تُطابق مع دليل الصيانة.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### piston_rings — المكبس والحلقات
- [ ] مكابس محركات الطائرات من سبائك ألمنيوم، وحلقات الانضغاط في الأعلى وحلقة التحكم بالزيت تحتها، والحلقات تنقل جزءاً كبيراً من حرارة المكبس. — *وصف عام من FAA-H-8083-32B (Chapter 1) كما نتذكره ومن الدرس E066؛ يُطابق لمحرك IO-360-L2A.*
- [ ] سماع التسرب من فتحة تهوية علبة المرفق في الاختبار التفاضلي يشير إلى الحلقات. — *من الذاكرة لـFAA-H-8083-32B (Chapter 10) وAC 43.13-1B؛ يُطابق النص.*
- [ ] الاحتراق الانفجاري قد يحرق تاج المكبس أو يكسر الحواف بين أخاديد الحلقات. — *معرفة عامة من FAA-H-8083-32B وPHAK (Chapter 7) كما نتذكرها؛ يُطابق النص.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات واختبار الانضغاط. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### pitot_static — أنبوب بيتو المسخّن وفتحة الضغط الساكن
- [ ] أنبوب بيتو تحت الجناح الأيسر، والفتحة الساكنة على الجانب الأيسر من مقدمة الجسم، وصمام المصدر البديل في اللوحة السفلى قرب الخانق. — *من IM Section 7 كما نتذكره ومن الدرس P024 وملف القمرة؛ يُطابق مع POH طائرة NXi.*
- [ ] في لوحة NXi تذهب الضغوط إلى حاسوب بيانات الهواء، وتتصل الأجهزة الاحتياطية بالمصادر نفسها. — *من الدرس P024؛ توصيل GI 275 أو الأجهزة الاحتياطية الميكانيكية بالمصادر يُطابق مع دليل الصيانة.*
- [ ] الاختبار الدوري لنظام الضغط الساكن ومقياس الارتفاع للطيران بالأجهزة (14 CFR 91.411 والملحق E من Part 43). — *رقم الفقرة ومدتها من الذاكرة؛ تحقق في eCFR. لا مصدر في sources.json للملحق E.*
- [ ] القاطع {{fact:cb.pitot_heat}} لدائرة تسخين بيتو. — *القيمة من IM 2004 للوحة التناظرية؛ تحقق من مطابقتها لطائرات NXi.*
### power_distribution_jbox — وحدة توزيع الطاقة
- [ ] وحدة توزيع الطاقة في 172S على الجدار الناري في حجرة المحرك، وفيها مرحّلات البطارية وبادئ التشغيل والطاقة الخارجية ونقاط توصيل المولد وعناصر قياس التيار. — *المحتوى الدقيق للصندوق وموضعه من الذاكرة؛ يُطابق مع مخطط النظام الكهربائي في IM Section 7 ودليل الصيانة.*
- [ ] FAA-H-8083-31B (Chapter 9) وPHAK (Chapter 7) يشرحان المرحّل ودوره في إبقاء الكابلات الثقيلة قصيرة. — *من الذاكرة؛ يُطابق الصياغة وموضعها.*
- [ ] AC 43.13-1B الفصل 11 يتناول النظم الكهربائية وفحص الأسلاك والأطراف. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### propeller — مروحة ماكولي ثابتة الخطوة
- [ ] المروحة قطعة واحدة من سبيكة ألومنيوم مطروقة، تُثبَّت بمسامير على شفة عمود المرفق. — *من الذاكرة لمراوح ماكولي ثابتة الخطوة؛ يُطابق مع بيانات صانع المروحة ودليل الصيانة.*
- [ ] تنعيم الخدوش ضمن حدود الصانع بالطريقة التي يشرحها AC 43.13-1B الفصل 8. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم. وحدود التسوية نفسها في وثائق الصانع ولا تُنشر هنا.*
- [ ] الفقرة (h) من الملحق D في Part 43 تتناول مجموعة المروحة. — *ترقيم فقرات الملحق D من الذاكرة؛ يُطابق مع نص eCFR.*
- [ ] دورات التشغيل الثابت {{fact:engine.static_rpm}} مؤشر على حال المحرك والمروحة. — *القيمة من IM 2004؛ تحقق من مطابقتها لـPOH الطائرة الحالية.*
### pulley — البكرة
- [ ] أنماط تآكل البكرة: الجانب الواحد لعدم المحاذاة، والتآكل الشديد مع الشد الزائد، والسطح المسطح للبكرة العالقة. — *ملخص من الذاكرة لـAC 43.13-1B (Chapter 7, Section 8) وكتاب هيكل الطائرة (Chapter 2) ومن الدرس E052؛ يُطابق الشكل والنص.*
- [ ] مواضع البكرات في 172: خلف اللوحة، وتحت الأرضية، وعند جذر الجناح، وفي مخروط الذيل. — *وصف عام من الذاكرة ومن الدرسين E047 وE048؛ يُطابق مع رسوم دليل الصيانة.*
### rear_spar — العارضة الخلفية
- [ ] حوامل مفصلات الجنيح وسكك القلابات في 172 مثبتة على العارضة الخلفية أو على أضلاع قريبة منها، والعارضة الخلفية تتصل عند الجذر بوصلة في سقف المقصورة. — *من فهم عام ومن الدرس E039؛ يُطابق مع دليل الصيانة أو كتالوج قطع الهيكل.*
- [ ] العارضة الخلفية أخف عادة من الأمامية لأن نصيبها من الحمل أصغر. — *تعميم من بنية الأجنحة ذات العارضتين؛ لم يُتحقق منه لجناح 172 تحديداً.*
### rocker_box_cover — غطاء صندوق الأذرع المتأرجحة
- [ ] في محركات لايكومنغ يصل الزيت إلى صندوق الأذرع عبر آلية الصمامات ثم يعود إلى الحوض. — *من الذاكرة لتصميم لايكومنغ (الزيت عبر الرافعات وقضبان الدفع)؛ يُطابق مع دليل المشغل.*
- [ ] الغطاء يُثبت ببراغٍ مع حشية، وتسرب حشيته من أشيع تسربات المحركات المبرّدة بالهواء. — *ملاحظة ورشة عامة من الذاكرة؛ طريقة التثبيت تُطابق مع كتالوج القطع.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### rudder — دفة الاتجاه
- [ ] مسار كابلي دفة الاتجاه تحت أرضية المقصورة وفي مخروط الذيل حتى قرن في أسفل الدفة. — *من الذاكرة ومن الدرس E050؛ يُطابق مع رسوم دليل الصيانة (وثيقة مدفوعة).*
- [ ] في أعلى دفة الاتجاه امتداد أمام خط المفصلة فيه ثقل موازنة. — *من الذاكرة ومن الدرس E042؛ موضع الثقل في 172S يُطابق مع دليل الصيانة.*
- [ ] قفل أدوات التحكم الداخلي لا يمسك دفة الاتجاه، ويُستعمل قفل خارجي في الرياح القوية. — *من الدرسين E050 وE054 ومن الذاكرة لوصف القفل في دليل المعلومات (Section 7)؛ يُطابق النص.*
### rudder_pedals — دواسات دفة الاتجاه
- [ ] دواسات الطيار والمساعد مربوطة ببعضها، ومكابح أطراف الدواسات تعمل من المقعدين. — *من الدرس P026 ومن الذاكرة لوصف المكابح في دليل المعلومات (Section 7)؛ يُطابق للطائرة وتجهيزها.*
- [ ] الدواسات مثبتة على قضبان عرضية تدور حول محاور قرب الأرضية، وترتبط بذراع التوجيه في الدعامة الأمامية عبر نابض التوجيه. — *وصف عام من الذاكرة ومن الدرس E057؛ يُطابق مع رسوم دليل الصيانة وكتالوج القطع.*
- [ ] وضع القدمين في الدرج: الكعبان على الأرضية ومقدمة القدم على أسفل الدواسة. — *من الذاكرة لكتيب الطيران بالطائرة (Chapter 2)؛ يُطابق النص.*
### safety_belts — أحزمة الأمان وأحزمة الكتف
- [ ] في 172S لكل المقاعد الأربعة حزام مدمج (حزام الحوض وحزام الكتف بإبزيم واحد)، ولحزام الكتف بكرة قصور ذاتي في السقف، وبعض الطائرات مجهزة بأحزمة قابلة للنفخ. — *صُحّح بعد التدقيق (docs/factcheck/parts-01-001-020.md) حسب وصف دليل المعلومات للطرازين 172R/172S. تفاصيل البكرات (موضعها، وبكرة سحب حزام الحوض) ووجود الأحزمة القابلة للنفخ تُطابق مع دليل المعلومات (Section 7) وملحقات POH.*
- [ ] الإشارة إلى 91.107(a): يتأكد قائد الطائرة من إحاطة كل شخص بطريقة ربط الحزام وفكه قبل الإقلاع (a)(1)، ومن إبلاغه بربطه قبل الدرج والإقلاع والهبوط (a)(2)، وعلى كل شخص أن يكون مربوطاً في هذه المراحل مع استثناءات (a)(3)؛ و91.205(b) (وجود الأحزمة وأحزمة الكتف المعتمدة). — *الصياغة حسب تقرير التدقيق؛ أرقام الفقرات من الذاكرة: تحقق في eCFR قبل الاستشهاد.*
- [ ] اصطدام الرأس والصدر باللوحة أو المقعد الأمامي من أشيع إصابات الحوادث في الطائرات الصغيرة، وحزام الكتف يقللها. — *معلومة سلامة عامة؛ لم تُربط بدراسة منشورة في sources.json.*
### seats_rails — المقاعد وسككها
- [ ] في 172S مقعدان أماميان منفصلان على سكك ومقعد خلفي لراكبين، ولبعض المقاعد ضبط لظهرها أو ارتفاعها حسب الطراز. — *من الذاكرة ومن الدرس E012؛ يُطابق مع دليل المعلومات (Section 7).*
- [ ] صدرت توجيهات صلاحية من FAA ونشرات خدمة تخص فحص سكك مقاعد طائرات سيسنا. — *من بحث سابق بلا رقم توجيه محدد؛ يُتحقق في قاعدة بيانات توجيهات FAA بالطراز والرقم التسلسلي.*
- [ ] سلطة الطيران الأسترالية نشرت تذكيراً بفحص قفل سكة مقعد الطيار قبل الطيران وصيانة السكك. — *المصدر CASA-SEAT من بحث سابق؛ الرابط والمحتوى يُتحقق منهما.*
### shimmy_damper — مخمد الاهتزاز
- [ ] مخمد 172S هيدروليكي بمكبس وفتحة ضيقة، يُثبت أحد طرفيه على جزء ثابت من الدعامة والآخر على الجزء الدائر. — *القطعة معلّمة verify في الملحق C؛ نوع المخمد ونقاط تثبيته في 172S تُطابق مع دليل الصيانة وكتالوج القطع.*
- [ ] توجد مخمدات بلا سائل بعنصر مطاطي تُركّب على بعض الطائرات الخفيفة. — *من الذاكرة لكتاب هيكل الطائرة (Chapter 13) ومن الدرس E057؛ اعتماد أي بديل لـ172S يُطابق مع كتالوج القطع وشهادات STC.*
- [ ] أسباب اهتزاز العجلة الأمامية: خلوص ذراع منع الدوران ووصلات التوجيه، والمخمد الفارغ، وعدم الاتزان، وضغط الإطار، والمحمل المرتخي، وامتداد الدعامة. — *ملخص من الذاكرة لـFAA-H-8083-31B (Chapter 13) وخبرة الورش ومن الدرس E057؛ يُطابق مع النص وجدول الأعطال في دليل الصيانة.*
- [ ] عند اهتزاز العجلة الأمامية بعد الملامسة يخفف الطيار الحمل عنها بسحب عجلة التحكم ويخفف السرعة. — *ملاحظة تدريب عامة لا من مصدر في sources.json؛ تُطابق مع POH وكتيب الطيران بالطائرة.*
- [ ] طريقة اختبار المخمد بفك أحد طرفيه وتحريك عموده باليد في مشواره كله. — *من ذاكرة المدقق (parts-02)؛ تحقق من طريقة الاختبار في دليل الصيانة.*
### spark_plug — شمعة الإشعال (البوجي)
- [ ] مظهر طرف الشمعة يدل على حال الأسطوانة: رصاص، أو كربون من خليط غني في التشغيل البطيء، أو زيت من حلقات أو أدلة صمامات بالية. — *من الذاكرة لـFAA-H-8083-32B (Chapter 4)؛ يُطابق الصياغة وموضعها.*
- [ ] تبديل مواضع الشمعات عند إعادتها لتوزيع التآكل، واستبعاد الشمعة الساقطة، والحشية الجديدة ومادة منع الالتصاق. — *ممارسات شائعة من الذاكرة لـFAA-H-8083-32B ولتعليمات صانعي الشمعات؛ طريقة التبديل والتركيب تُؤخذ من تعليمات الصانع.*
- [ ] الشمعة الأسخن من اللازم قد تسبب اشتعالاً مبكراً، والأبرد من اللازم تتسخ بسرعة. — *مبدأ عام للمدى الحراري من الذاكرة؛ يُطابق مع FAA-H-8083-32B.*
- [ ] POH قد يسمح بمحاولة تنظيف الشمعة المتسخة بإجراء محدد ثم إعادة فحص المغانيط. — *من الدرس P022 وIM Section 4 كما نتذكره؛ يُطابق مع POH الحالي.*
### spinner — مخروط المروحة
- [ ] القطعة معلّمة verify في الملحق C: كل تفاصيل مخروط مروحة 172S في هذه البطاقة تحتاج مطابقة. — *علامة verify في كتالوج القطع؛ تُطابق مع كتالوج قطع الطائرة ودليل صيانتها.*
- [ ] المخروط يُثبَّت على حاجز خلفي يُشد مع المروحة على شفة عمود المرفق، وقد يكون له حاجز أمامي، وتُربط القبة ببراغي حول محيطها. — *وصف عام من الذاكرة لمخاريط المراوح ثابتة الخطوة؛ عدد الحواجز وطريقة التثبيت في 172S غير مؤكدة.*
- [ ] المخروط يوجه الهواء نحو فتحتي التبريد، ويؤثر في توازن المروحة. — *مبدأ عام من الذاكرة؛ يُطابق مع FAA-H-8083-32B (Chapter 7) ومع بيانات صانع المروحة.*
- [ ] الشقوق تبدأ عادةً حول ثقوب البراغي وعند حواف فتحات الشفرات، وفحص المروحة يشمل المخروط وحواجزه. — *من الذاكرة لـFAA-H-8083-32B (Chapter 7) وممارسة الورش؛ يُطابق الصياغة وموضعها.*
- [ ] AC 43.13-1B الفصل 8 يتناول المراوح، والفقرة (h) من الملحق D في Part 43 تتناول مجموعة المروحة. — *عناوين فصول AC 43.13-1B وترقيم فقرات الملحق D من الذاكرة؛ يُطابقان مع النصين.*
### starter_motor — محرك بادئ التشغيل (السلف)
- [ ] البادئ في IO-360-L2A يركب في مقدمة المحرك من الأسفل ويعشّق حلقة تروس على عمود المرفق خلف المروحة، وفيه قابض يمنع المحرك من إدارته. — *من الذاكرة لتصميم لايكومنغ؛ يُطابق مع كتالوج قطع المحرك ودليل صيانة الطائرة.*
- [ ] موقع START يشغّل مرحّلاً يصل البطارية بالبادئ بكابل سميك. — *من مخطط النظام الكهربائي في IM Section 7 كما نتذكره؛ يُطابق مع POH الحالي.*
- [ ] البادئ مصمم لعمل قصير متقطع، ويضع POH حدوداً لمدة التشغيل وفترات التبريد. — *من الذاكرة لـFAA-H-8083-32B (Chapter 5)؛ وجود هذه الحدود وقيمها في POH طائرة 172S الحالية يُطابق.*
- [ ] قد تظهر علامة على الشاشة تدل على أن البادئ ما زال معشّقاً. — *غير مؤكد لطائرات NXi؛ يُطابق مع POH ودليل الطيار للنظام أو يُحذف.*
### steering_bungee — نابض التوجيه
- [ ] نابض التوجيه يربط قضبان الدواسات بذراع التوجيه في الدعامة الأمامية، وموضعه قرب أسفل الجدار الناري. — *وصف عام لطائرات سيسنا من الذاكرة ومن الدرس E057؛ الربط وموضع ذراع التوجيه يُطابقان مع دليل الصيانة وكتالوج القطع.*
- [ ] حدبة التوسيط تعيد العجلة إلى الوسط حين تمتد الدعامة في الجو، فتتحرر الدواسات والدفة. — *من الذاكرة ومن الدرس E050؛ يُطابق مع دليل المعلومات (Section 7) ودليل الصيانة.*
- [ ] حد انعطاف العجلة الأمامية عند السحب بمركبة كما في الحقيقة tow.nose_turn_limit. — *الحقيقة tow.nose_turn_limit حالتها needs_review (من الذاكرة لقسم المناولة الأرضية في IM Section 8).*
- [ ] مع امتداد الدعامة الأمامية تمسك حدبة التوسيط العجلة في الوسط وتفصلها عن الدواسات، فلا تتبعها العجلة والطائرة مرفوعة الأنف. — *من ملخصات بحث لنصوص تدريب سيسنا (parts-02)؛ تحقق في دليل الصيانة.*
### stringer — المقوّي الطولي
- [ ] إصلاح المقوّي الطولي التالف يكون عادة بقطعة وصل تُبرشم على طرفي الجزء التالف. — *مبدأ عام من كتاب هيكل الطائرة وAC 43.13 الفصل 4؛ طريقة الإصلاح في 172 يحددها دليل الصيانة الإنشائي.*
- [ ] التجعد المائل بين مقويين بعد هبوط قاسٍ يدل على حمل قص زائد على القشرة. — *تفسير عام لشكل التجعد؛ التقييم الفعلي بدليل الصيانة.*
### tach_drive — محرك عداد الدورات
- [ ] في 172S بعرض المحرك الرقمي تصل إشارة الدورات من حساس يُركّب على مخرج عداد الدورات. — *من الذاكرة؛ مصدر إشارة الدورات ونوع الحساس وموضعه يُطابق مع دليل الصيانة وكتالوج القطع.*
- [ ] في الطائرات التناظرية الأقدم يدير مخرج العداد كابلاً مرناً إلى عداد ميكانيكي. — *من الذاكرة ومن FAA-H-8083-31B (Chapter 10)؛ نوع العداد في 172N/P والطرازات التناظرية من 172S يُطابق مع POH ودليل الصيانة.*
- [ ] مخرج العداد يأخذ حركته من تروس المحرك الداخلية بنسبة ثابتة. — *مبدأ عام؛ النسبة والتروس التي تديره في IO-360-L2A تُطابق مع كتالوج قطع لايكومنغ.*
### tailcone_bulkhead — الحاجز (حاجز مخروط الذيل)
- [ ] الحواجز الخلفية في مخروط ذيل 172 تحمل نقاط تثبيت المثبتين، وعلى بعض الحواجز بكرات وأدلة لكابلات دفتي الارتفاع والاتجاه ولسان الموازنة. — *من الدرس E041 ومن فهم عام؛ يُطابق مع دليل الصيانة.*
- [ ] يمكن رؤية بعض الحواجز من داخل حجرة الأمتعة الخلفية. — *من الذاكرة؛ يعتمد على ألواح الوصول في كل طائرة.*
### tailpipe — أنبوب العادم الخلفي
- [ ] أنبوب العادم الخلفي في 172S يخرج من أسفل غطاء المحرك تحت المقدمة، ويحمله مشبك أو دعامة. — *الموضع الدقيق (الجهة) وطريقة التثبيت من الذاكرة؛ يُطابق مع كتالوج القطع ودليل الصيانة.*
- [ ] فحص العادم يشمل كل الوصلات والدعامات، والشق قد يكبر بسرعة مع الحرارة. — *ملخص من الذاكرة لـFAA-H-8083-32B (Chapter 3)؛ يُطابق الصياغة.*
- [ ] السخام الكثيف حول المخرج قد يرتبط بالخليط أو باستهلاك الزيت، ويُقرأ مع بيانات المحرك. — *ملاحظة ورشة عامة من الذاكرة؛ لم تُربط بنص منشور.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات والوقود والعادم والمراوح. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### trim_wheel_indicator — عجلة الموازنة ومؤشرها
- [ ] عجلة الموازنة في المنصة بين المقعدين، تُدار إلى الأمام لخفض الأنف وإلى الخلف لرفعه، وبجانبها مؤشر وعلامة للإقلاع. — *من الدرس P013 والملحق D؛ يُطابق مع وصف نظام الموازنة في دليل المعلومات (Section 7).*
- [ ] مسار كابلات الموازنة تحت الأرضية وفي مخروط الذيل حتى المشغّل اللولبي. — *من الذاكرة ومن الدرس E049؛ يُطابق مع رسوم دليل الصيانة.*
- [ ] محرك الموازنة الكهربائي في طائرات NXi المزودة بطيار آلي يدير العجلة نفسها، ويمكن غلبه باليد أو فصله بزر. — *من الذاكرة ومن الدرس P013؛ يُطابق مع ملحق الطيار الآلي في POH ودليل NXi.*
### turnbuckle — وصلة الشد
- [ ] حدود دخول اللولب في وصلة الشد وطرق التأمين بسلك الأمان أو بمشبك القفل كما يصفها المرجع. — *من الذاكرة لـAC 43.13-1B (Chapter 7) ومن الدرس E052؛ لا أعداد للسنون أو اللفات في البطاقة، وتُطابق الطرق والحدود في AC ودليل الصيانة.*
- [ ] على أسطوانة وصلة الشد علامة تميّز الطرف ذا اللولب اليساري. — *من الذاكرة لكتاب هيكل الطائرة (Chapter 2) ومن الدرس E052؛ يُطابق شكل العلامة في المرجع.*
- [ ] الفحص المستقل بعد العمل على كابلات التحكم حيث يطلبه الدليل أو نظام المشغّل. — *المتطلب يختلف حسب برنامج المشغّل والسلطة المحلية (سلطة الطيران المدني العراقية)؛ لم يُتحقق منه لعمليات Part 91.*
### valves — صمامات السحب والعادم
- [ ] آلية الصمامات: رافعة هيدروليكية، وقضيب دفع في أنبوب واقٍ، وذراع متأرجحة في صندوق الأذرع، ونوابض لكل صمام، ومقعد مقسّى ودليل. — *تصميم لايكومنغ من الذاكرة ومن الدرس E066؛ يُطابق مع دليل المشغل وكتالوج القطع.*
- [ ] صمام العادم يتخلص من حرارته عبر مقعده ودليله. — *وصف عام من FAA-H-8083-32B (Chapter 1) كما نتذكره؛ يُطابق النص.*
- [ ] لصانع المحرك تعليمات لفحص الصمام العالق في دليله. — *من الذاكرة لنشرة لايكومنغ عن التصاق صمام العادم؛ تُطابق الوثيقة الحالية قبل الاستشهاد بها.*
- [ ] AC 43.13-1B الفصل 8 يتناول المحركات واختبار الانضغاط. — *عناوين فصول AC 43.13-1B من 8 إلى 13 مدرجة في needs_review_seed؛ يُطابق رقم الفصل والقسم.*
### vertical_stabilizer — المثبت العمودي (الزعنفة)
- [ ] بنية الزعنفة في 172: عوارض وأضلاع وقشرة مبرشمة تُثبت بحواجز مخروط الذيل، وأمامها غطاء انسيابي على ظهر الجسم. — *وصف عام من كتاب هيكل الطائرة (Chapter 1) ومن الدرس E042؛ شكل الغطاء الأمامي وطريقة التثبيت في 172S تُطابق مع دليل الصيانة.*
- [ ] المنارة الضوئية الوامضة مركّبة في أعلى الزعنفة في 172S. — *من الذاكرة؛ موضع المنارة يُطابق مع دليل المعلومات (Section 7، الإنارة).*
- [ ] دليل المعلومات ينبّه إلى أن الذيل يرتفع وينخفض مع حركة دعامة الأنف عند السحب على أرض غير مستوية، فقد يلمس باب الهنجر. — *من الذاكرة لقسم المناولة الأرضية (Section 8)؛ يُطابق النص في IM.*
### wheel_fairing — غطاء العجلة الانسيابي
- [ ] أغطية عجلات 172 من مواد مركبة كالألياف الزجاجية، تُثبت ببراغٍ على حامل مربوط بالمحور أو الدعامة، وفي الغطاء الرئيسي فتحة حول المكبح. — *وصف عام من الذاكرة؛ المادة وطريقة التثبيت تُطابقان مع دليل الصيانة وكتالوج القطع.*
- [ ] تجمع الطين أو الثلج داخل الغطاء قد يمنع العجلة من الدوران أو يجعلها تحتك. — *ملاحظة تشغيل عامة لا من مصدر في sources.json؛ تُطابق مع POH وكتيب الطيران بالطائرة.*
- [ ] جداول الأداء في POH قد تفترض تركيب الأغطية، وإزالتها تغيّر الوزن الفارغ وتُسجَّل في الوزن والاتزان. — *من الذاكرة لدليل المعلومات (Section 5 وSection 6)؛ يُطابق نص الملاحظة وقائمة المعدات.*
- [ ] AC 43.13-1B الفصل 3 يتناول إصلاح الألياف الزجاجية والبلاستيك. — *عناوين فصول AC 43.13-1B مذكورة من الذاكرة؛ يُطابق رقم الفصل والقسم.*
### windshield — الزجاج الأمامي
- [ ] الزجاج الأمامي في 172 بلاستيك شفاف من نوع الأكريليك عادة. — *من الدرس E043 ومن فهم عام؛ المادة تُطابق مع كتالوج قطع الهيكل.*
- [ ] قائمة التنظيف الآمنة والممنوعة (الماء والصابون والقماش الناعم، ومنع المسح الجاف والوقود والكحول ومنظفات الزجاج المنزلية). — *من الدرس E043 ومن قواعد العناية العامة بالبلاستيك الشفاف؛ المواد المسموحة يحددها دليل المعلومات (Section 8) ودليل الصيانة.*
- [ ] ثقب إيقاف الشق حل محدود لا يصلح في مجال رؤية الطيار. — *تعميم من AC 43.13 الفصل 3 ومن ممارسة الورش؛ القرار بالدليل.*
### wing — الجناح العلوي المدعوم
- [ ] في القسم الداخلي من كل جناح 172S خزان وقود مدمج، ويُثبت الجناح بالجسم بوصلات عند جذره في سقف المقصورة وبوصلتي الدعامة. — *وصف بنية 172 من فهم عام ومن الدرسين E039 وE040؛ يُطابق مع دليل الصيانة أو كتالوج قطع الهيكل.*
### wing_flaps — القلّابات أحادية الشق
- [ ] آلية القلابات في 172S: محرك كهربائي ومشغّل لولبي يحركان ذراعاً زاوياً، وقضبان إلى القلابات، وكابلات بين الجناحين، وبكرات في سكك. — *من الذاكرة ومن الدرس E051؛ الجناح الذي يحمل المحرك وتفاصيل الربط تُطابق مع دليل المعلومات (Section 7) ودليل الصيانة.*
- [ ] حدود سرعة القلابات ومواضعها وأقصى انحرافها كما في دليل المعلومات. — *قيم IM 2004 للتدريب فقط؛ تُطابق مع POH طائرات NXi الحالية حسب البرومبت.*
- [ ] ميلان الطائرة عند إنزال القلابات قد يدل على قلابة لم تتبع الأخرى، ويُصحح بالجنيح والدفة. — *مبدأ عام من الدرس E051؛ لا إجراء خاصاً بعدم تماثل القلابات في دليل 172S مؤكداً عندنا.*
### wing_rib — ضلع الجناح
- [ ] أضلاع جناح 172 صفائح ألومنيوم مشكّلة بحواف مثنية وفتحات تخفيف، وبعض الأضلاع قرب الجذر جدران لحيّز الخزان المدمج مختومة بمانع تسرب. — *وصف عام للأجنحة المعدنية من كتاب هيكل الطائرة ومن الدرس E039؛ تفاصيل 172 تُطابق مع دليل الصيانة.*
### wing_skin — قشرة الجناح
- [ ] في منطقة الخزان المدمج في جناح 172S تكون القشرة نفسها جدار الخزان، وتُختم وصلاتها بمانع تسرب. — *من الدرس E039 ومن فهم عام للخزانات المدمجة؛ يُطابق مع دليل الصيانة.*
- [ ] إزالة الصقيع والجليد والثلج عن الجناح قبل الإقلاع لأن طبقة رقيقة خشنة تقلل الرفع وتزيد المقاومة. — *معلومة راسخة، لكن موضعها في AFH الفصل 2 لم يُتحقق منه؛ قد يكون الموضع الأدق PHAK في فصل الطقس.*
### wing_strut — دعامة الجناح
- [ ] دعامة 172 أنبوب من سبيكة ألومنيوم بمقطع انسيابي، عند طرفيها وصلتان بأغطية انسيابية غير حاملة، وفي أسفلها فتحات تصريف. — *من الدرس E040 ومن فهم عام؛ يُطابق مع دليل الصيانة أو كتالوج قطع الهيكل.*
- [ ] توجيه الصلاحية AD 2020-18-01 (نافذ من 12 نوفمبر 2020) يطلب فحصاً متكرراً لعمود الباب الأمامي السفلي عند وصلة دعامة الجناح بحثاً عن الشقوق، في طرازات 172 أقدم (منها 172N و172P و172Q و172RG وF172N/P وFR172K/R172K) وطرازات 182 أقدم وغيرها، ولا يشمل 172R ولا 172S. ولا يُعرف توجيه FAA لتآكل أنبوب الدعامة في 172R/S. — *صُحّح بعد التدقيق (docs/factcheck/parts-01-001-020.md): توجيهات تآكل الدعامات المعروفة تخص أنواعاً أخرى لا سيسنا 172. رقم التوجيه وتاريخه وقائمة الطرازات من تقرير التدقيق؛ تُطابق في نظام FAA DRS بالطراز والرقم التسلسلي.*
- [ ] حلقة ربط الجناح في 172 قريبة من الطرف العلوي للدعامة. — *من الذاكرة؛ يُطابق مع دليل المعلومات (Section 8، الربط) أو صور الطائرة.*
### wingtip — طرف الجناح
- [ ] طرف جناح 172 غطاء غير حامل يُثبت بمسامير على آخر ضلع وحافة القشرة. — *القطعة معلَّمة verify في الكتالوج؛ يُطابق مع دليل الصيانة أو كتالوج قطع الهيكل.*
- [ ] أطراف جناح 172 تُصنع غالباً من مواد مركبة أو بلاستيك. — *من الدرس E045 ومن فهم عام؛ المادة قد تختلف بين الطرازات وسنوات الصنع.*
- [ ] في طرف كل جناح ضوء موقع (أحمر يساراً وأخضر يميناً) وضوء وميض أبيض. — *ألوان أضواء الموقع قاعدة عامة؛ وجود ضوء الوميض في الطرف نفسه في 172S يُطابق مع دليل المعلومات (Section 7).*

## القمرة

- [ ] **pfd** (شاشة الطيران الرئيسية (PFD)): وحدة الـPFD من طراز GDU 1050 ووحدة الـMFD من طراز GDU 1054 أو 1054B — *الحقيقتان cockpit.pfd_unit وcockpit.mfd_unit بحالة needs_review: التوزيع الدقيق بين الشاشتين في 172 لم يُتحقق منه*
- [ ] **mfd** (الشاشة متعددة الوظائف (MFD)): وحدة الـPFD من طراز GDU 1050 ووحدة الـMFD من طراز GDU 1054 أو 1054B — *الحقيقتان cockpit.pfd_unit وcockpit.mfd_unit بحالة needs_review: التوزيع الدقيق بين الشاشتين في 172 لم يُتحقق منه*
- [ ] **audio_panel** (لوحة الصوت): لوحة الصوت من طراز GMA 1347 — *مذكورة في NXi Pilot's Guide Rev A وSMM 2022؛ الطائرات الأحدث قد تحمل GMA 1360 (needs_review في حزمة الكاتب)*
- [ ] **display_backup** (زر العرض الاحتياطي (DISPLAY BACKUP)): لوحة الصوت من طراز GMA 1347 — *مذكورة في NXi Pilot's Guide Rev A وSMM 2022؛ الطائرات الأحدث قد تحمل GMA 1360 (needs_review في حزمة الكاتب)*
- [ ] **standby_2017_2022** (الأجهزة الاحتياطية الميكانيكية (2017–2022)): مؤشر الموقف الاحتياطي في هذه النسخ يعمل بنظام الفاكيوم — *مستنتج من أن الفاكيوم أُلغي مع GI 275 بعد 2022 (cockpit.gi275_after)؛ مصدر تشغيل كل جهاز احتياطي لم يُتحقق منه مباشرة*
- [ ] **standby_2017_2022** (الأجهزة الاحتياطية الميكانيكية (2017–2022)): مواضع الأجهزة الاحتياطية الثلاثة على اللوحة — *الملحق D لا يحدد مواضعها*
- [ ] **standby_gi275** (الجهاز الاحتياطي الإلكتروني GI 275 (2023+)): وظائف GI 275 المعروضة وحجم شاشته في تركيب 172 — *حزمة الكاتب: وظائف وحجم GI 275 في 172 needs_review؛ المؤكد فقط استبداله للأجهزة الميكانيكية وإلغاء الفاكيوم وبطاريته*
- [ ] **afcs_keys** (مفاتيح الطيار الآلي (AFCS)): ترتيب مفاتيح الطيار الآلي ومواقعها على إطار الـMFD — *الملحق D يذكر وجود المفاتيح على إطار الـMFD لكن مواقعها الدقيقة needs_review*
- [ ] **ga_button** (زر إعادة المحاولة (GA)): هل يفصل زر GA الطيار الآلي في 172 NXi أم يبقيه موصولاً — *يختلف حسب التركيب؛ لم يُتحقق منه لطائرة 172*
- [ ] **hdg_knob** (مقبض الاتجاه (HDG)): المقبض على إطار الـMFD وحده أم على إطاري الشاشتين — *الملحق D يضعه على الـMFD؛ لم يُطابَق مع صور قمرة 172 NXi*
- [ ] **alt_knob** (مقبض الارتفاع المختار (ALT SEL)): المقبض على إطار الـMFD وحده أم على إطاري الشاشتين — *الملحق D يضعه على الـMFD؛ لم يُطابَق مع صور قمرة 172 NXi*
- [ ] **dimming_panel** (لوحة التعتيم): عدد مقابض التعتيم وتسمياتها في لوحة NXi — *الملحق D يذكر لوحة التعتيم دون تفاصيلها*
- [ ] **ap_trim_disconnect** (زر فصل الطيار الآلي والتريم (A/P TRIM DISC)): موضع الزر على مقبض عجلة التحكم الأيسر وسلوكه عند الضغط المستمر — *الملحق D يذكره ضمن اللوحة السفلى وضمن مفاتيح عجلة التحكم؛ لم يُطابَق مع POH طائرة NXi*
- [ ] **mic_switch** (مفتاح الإرسال (PTT)): هذه النقطة هي مفتاح الإرسال على عجلة التحكم — *الملحق D يذكر mic_switch دون وصف؛ قد يكون مفتاحاً آخر في Figure 7-2*
- [ ] **electrical_switches** (مفاتيح الأضواء وتسخين البيتو): ترتيب مفاتيح الأضواء وتسخين البيتو وتسمياتها في هذا الصف — *الملحق D وحزمة الكاتب: ترتيب وتسميات مفاتيح الأضواء وتسخين البيتو needs_review*
- [ ] **electrical_switches** (مفاتيح الأضواء وتسخين البيتو): وجود مفتاح مضخة الوقود الإضافية في الصف نفسه — *يظهر في لوحات NAV III؛ لم يُذكر في الملحق D*
- [ ] **power_outlet_12v_10a** (مأخذ الطاقة في المقصورة): جهد المأخذ وأقصى تيار له (كما يوحي معرّفه) — *القيمتان مأخوذتان من Figure 7-2 ولم تُسجَّلا بعدُ في ملف الحقائق*
- [ ] **power_outlet_12v_10a** (مأخذ الطاقة في المقصورة): موضع المأخذ في لوحة NXi — *المرجع Figure 7-2 للوحة NAV III الأقدم*
- [ ] **aux_audio_jack** (مقبس الصوت الإضافي (AUX AUDIO)): موضع المقبس في لوحة NXi — *المرجع Figure 7-2 للوحة NAV III الأقدم*
- [ ] **cb_ess_bus** (قواطع الناقل الأساسي (ESS BUS)): قائمة الأجهزة الموصولة بالناقل الأساسي — *تختلف حسب التجهيز؛ لم تُطابَق مع مخطط POH طائرة NXi*
- [ ] **chart_light_dimmer** (مقبض إضاءة مصباح الخرائط): موضع المقبض ونوع المصباح في لوحة NXi — *المرجع Figure 7-2 للوحة NAV III الأقدم*
- [ ] **cb_avn_bus1** (قواطع ناقل الإلكترونيات 1 (AVN BUS 1)): الأجهزة الموصولة بناقل الإلكترونيات الأول — *تختلف حسب التجهيز؛ لم تُطابَق مع مخطط POH طائرة NXi*
- [ ] **cb_avn_bus2** (قواطع ناقل الإلكترونيات 2 (AVN BUS 2)): الأجهزة الموصولة بناقل الإلكترونيات الثاني — *تختلف حسب التجهيز؛ لم تُطابَق مع مخطط POH طائرة NXi*
- [ ] **cb_bus1** (قواطع الناقل الكهربائي 1 (BUS 1)): الدوائر الموصولة بالناقل الكهربائي الأول — *تختلف حسب التجهيز؛ لم تُطابَق مع مخطط POH طائرة NXi*
- [ ] **cb_bus2** (قواطع الناقل الكهربائي 2 (BUS 2)): الدوائر الموصولة بالناقل الكهربائي الثاني — *تختلف حسب التجهيز؛ لم تُطابَق مع مخطط POH طائرة NXi*
- [ ] **cb_xfeed** (قواطع التغذية المتبادلة (XFEED)): وظيفة قواطع XFEED والنواقل التي تربطها — *الملحق D يذكر الاسم فقط؛ لم تُطابَق مع مخطط POH طائرة NXi*
- [ ] **asi** (مؤشر السرعة الجوية): أقواس عداد السرعة وأرقامها في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **ai** (مؤشر الموقف (الأفق الصناعي)): مصدر تشغيل مؤشر الموقف وموضعه في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **altimeter** (مقياس الارتفاع): شكل مقياس الارتفاع وموضعه في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **turn_coordinator** (منسق الانعطاف): نوع جهاز الانعطاف (منسق انعطاف أم مؤشر انعطاف وانزلاق) في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **heading_indicator** (مؤشر الاتجاه): أزرار مؤشر الاتجاه ووجود علامة الاتجاه في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **vsi** (مؤشر السرعة العمودية): موضع مؤشر السرعة العمودية في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **ammeter_vacuum** (مقياس التيار والفاكيوم): موضع هذا العداد بين عدادات المحرك في اللوحة الكلاسيكية — *الملحق D: مواضع عدادات المحرك في اللوحة الكلاسيكية needs_review*
- [ ] **ammeter_vacuum** (مقياس التيار والفاكيوم): شكل مقياس التيار والفاكيوم في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **clock_oat_voltmeter** (الساعة وحرارة الهواء ومقياس الجهد): وجود هذا الجهاز الرقمي في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **annunciators** (لوحة التنبيهات): بقية التنبيهات في اللوحة وموضعها — *الملحق D يذكر VOLTS وتنبيه الفاكيوم فقط*
- [ ] **annunciators** (لوحة التنبيهات): وجود لوحة التنبيهات ومحتواها في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **tach** (عداد دورات المحرك): موضع هذا العداد بين عدادات المحرك في اللوحة الكلاسيكية — *الملحق D: مواضع عدادات المحرك في اللوحة الكلاسيكية needs_review*
- [ ] **tach** (عداد دورات المحرك): أقواس عداد الدورات وحدوده في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **oil_temp_press** (حرارة الزيت وضغطه): موضع هذا العداد بين عدادات المحرك في اللوحة الكلاسيكية — *الملحق D: مواضع عدادات المحرك في اللوحة الكلاسيكية needs_review*
- [ ] **oil_temp_press** (حرارة الزيت وضغطه): حدود ضغط الزيت وحرارته في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **fuel_qty_l_r** (كمية الوقود يسار/يمين): موضع هذا العداد بين عدادات المحرك في اللوحة الكلاسيكية — *الملحق D: مواضع عدادات المحرك في اللوحة الكلاسيكية needs_review*
- [ ] **fuel_qty_l_r** (كمية الوقود يسار/يمين): سعة الخزانات وعداد الوقود في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **egt** (حرارة غاز العادم (EGT)): موضع هذا العداد بين عدادات المحرك في اللوحة الكلاسيكية — *الملحق D: مواضع عدادات المحرك في اللوحة الكلاسيكية needs_review*
- [ ] **egt** (حرارة غاز العادم (EGT)): دمج عداد EGT مع عداد تدفق الوقود في اللوحة الكلاسيكية — *شائع في لوحات 172S التناظرية؛ لم يُذكر في الملحق D*
- [ ] **egt** (حرارة غاز العادم (EGT)): وجود عداد EGT في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **light_switches_breakers** (مفاتيح الأضواء بقواطعها): ترتيب مفاتيح الأضواء وتسخين البيتو وتسمياتها في هذا الصف — *الملحق D وحزمة الكاتب: ترتيب وتسميات مفاتيح الأضواء وتسخين البيتو needs_review*
- [ ] **light_switches_breakers** (مفاتيح الأضواء بقواطعها): نوع مفاتيح الأضواء وترتيبها في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **pitot_heat** (تسخين أنبوب بيتو (PITOT HEAT)): ترتيب مفاتيح الأضواء وتسخين البيتو وتسمياتها في هذا الصف — *الملحق D وحزمة الكاتب: ترتيب وتسميات مفاتيح الأضواء وتسخين البيتو needs_review*
- [ ] **pitot_heat** (تسخين أنبوب بيتو (PITOT HEAT)): وجود تسخين البيتو وموضع مفتاحه في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **alt_static** (مصدر الضغط الساكن البديل): وجود مصدر الضغط الساكن البديل وموضعه في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **dimmers** (مقابض التعتيم): عدد مقابض التعتيم وتسمياتها في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **cabin_heat_air** (تدفئة وتهوية المقصورة): موضع مقبضي التدفئة والتهوية في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **radio_stack** (مجموعة أجهزة الراديو): طرازات أجهزة الراديو وترتيبها في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **ignition_switch** (مفتاح الإشعال (MAGNETOS)): شكل مفتاح التشغيل وتسمياته في الطائرات المزودة بإشعال إلكتروني مزدوج — *حزمة الكاتب: شكل مفتاح التشغيل مع dual EIS needs_review؛ وسنة Skyhawk (eis.skyhawk_standard_year) مقترحة needs_review من TXTEIS*
- [ ] **ignition_switch** (مفتاح الإشعال (MAGNETOS)): مواقع مفتاح الإشعال وشكله في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **throttle** (الخانق (THROTTLE)): وجود مقبض تسخين الكاربوريتر قرب الخانق في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **mixture** (الخليط (MIXTURE)): نظام الوقود (كاربوريتر) وطريقة ضبط الخليط في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **flap_lever_indicator** (ذراع القلابات ومؤشرها): أقصى انحراف للقلابات وشكل الذراع في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **fuel_shutoff_valve** (صمام قطع الوقود): وجود صمام قطع منفصل (طرازات ما قبل 1996 كان القطع فيها بموقع OFF في المنتقي) في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **fuel_selector** (منتقي خزان الوقود): مواقع منتقي الوقود ومنها موقع OFF في الطرازات السابقة لعام 1996 في طرازات 172N/P — *حزمة الكاتب: كل فروق 172N/P (اللوحة والعدادات والأرقام) needs_review*
- [ ] **elt_remote** (مفتاح جهاز ELT عن بُعد): نوع ELT في طائرات 172S الحالية وإرساله على تردد 406 — *حزمة الكاتب: elt.freq_406 بحالة needs_review؛ IM 2004 يذكر الترددين القديمين فقط*
- [ ] **elt_remote** (مفتاح جهاز ELT عن بُعد): موضع المفتاح في لوحة NXi — *المرجع Figure 7-2 للوحة NAV III الأقدم*

## الحقائق غير المؤكدة

- [ ] `engine.tcds` = 1E10  (prior_research, TAR) — شهادة نوع المحرك
- [ ] `airframe.tcds` = 3A12  (prior_research, TAR) — طرازات 172 حتى 172S
- [ ] `engine.tbo` = 2600 hr (needs_review, SI1009) — ذكره بحث سابق كخيار للمحركات الجديدة؛ لم يُتحقق منه
- [ ] `cockpit.pfd_unit` = GDU 1050  (needs_review, CRG) — التوزيع الدقيق PFD/MFD قيد التحقق
- [ ] `cockpit.mfd_unit` = GDU 1054 / 1054B  (needs_review, CRG) — التوزيع الدقيق PFD/MFD قيد التحقق
- [ ] `esp.introduced` = 2019 أو 2020  (needs_review, CAP172S)
- [ ] `eis.standard_year` = 2026  (prior_research, AVWEB-EIS) — إشعال إلكتروني مزدوج قياسي في طائرات Cessna المكبسية الجديدة
- [ ] `elt.freq_406` = 406 MHz (needs_review, IM) — نوع ELT في 172S الحالية غير مؤكد
- [ ] `dim.c172_span` = 11 m (needs_review, W172) — نحو؛ أبعاد الطائرات لضبط المقياس
- [ ] `dim.b737_800_span` = 35.8 m (needs_review, PRIOR) — نحو
- [ ] `dim.a380_span` = 79.8 m (needs_review, PRIOR) — نحو
- [ ] `dim.b747_400_span` = 64.4 m (needs_review, PRIOR) — نحو
- [ ] `ck.b737max_displays` = 4  (prior_research, PRIOR) — أربع شاشات LCD في 737 MAX
- [ ] `ck.b737max_display_size` = 15.1 in (prior_research, PRIOR) — قياس كل شاشة في 737 MAX
- [ ] `ck.a380_displays` = 8  (prior_research, PRIOR) — ثماني شاشات تفاعلية
- [ ] `ck.a380_display_size` = 150×200 mm (prior_research, PRIOR)
- [ ] `ck.b747_400_crts` = 6  (prior_research, PRIOR) — ست شاشات CRT
- [ ] `ck.b747_400_crt_size` = 8×8 in (prior_research, PRIOR)
- [ ] `ck.b747_300_items` = 971  (prior_research, PRIOR) — الأضواء والعدادات والمفاتيح في 747-300
- [ ] `ck.b747_400_items` = 365  (prior_research, PRIOR) — في 747-400
- [ ] `tow.nose_turn_limit` = 30 ° (needs_review, IM Section 8) — أقصى زاوية للعجلة الأمامية عن المنتصف لكل جهة عند السحب بمركبة، وتجاوزها يضر جهاز الهبوط الأمامي؛ من الذاكرة: تحقق في IM Section 8 (Ground Handling)
- [ ] `compression.test_pressure` = 80 psi (needs_review, PP Chapter 10 (cylinder compression tests, differential pressure tester) (verify)) — ضغط الهواء المنظَّم الذي يُدخل إلى الأسطوانة في اختبار الانضغاط التفاضلي؛ من الذاكرة: تحقق في PP الفصل 10 وAC 43.13-1B الفصل 8 وتعليمات صانع المحرك
- [ ] `runup.rpm` = 1800 RPM (needs_review, IM Section 4 (Before takeoff) (verify)) — دورات المحرك التي يُجرى عندها فحص المغناطيسين قبل الإقلاع حسب قائمة الطيار؛ من الذاكرة: تحقق في IM Section 4 وفي POH الطائرة، وقيم الصيانة من دليل الصيانة
- [ ] `runup.mag_drop_max` = 150 RPM (needs_review, IM Section 4 (Before takeoff) (verify)) — أقصى هبوط مسموح في الدورات عند التشغيل على مغناطيس واحد أثناء فحص ما قبل الإقلاع؛ من الذاكرة: تحقق في IM Section 4
- [ ] `runup.mag_diff_max` = 50 RPM (needs_review, IM Section 4 (Before takeoff) (verify)) — أقصى فرق مسموح بين هبوطي المغناطيسين أثناء فحص ما قبل الإقلاع؛ من الذاكرة: تحقق في IM Section 4
- [ ] `o320.power` = 160 hp (needs_review, W172 Variants: 172N and 172P (verify)) — القدرة المقننة لمحرك O-320 في طرازي 172N و172P (O-320-H2AD في 172N وO-320-D2J في 172P حسب بحث سابق)؛ تحقق في TCDS 3A12 وPOH الطراز، ولا تنطبق على طائرات معدّلة بشهادة نوع إضافية
- [ ] `reg.altimeter_static_months` = 24 calendar months (needs_review, CFR91 91.411(a) (verify in eCFR)) — المدة التي يجب أن يقع فيها آخر اختبار وفحص لنظام الضغط الساكن ومقياس الارتفاع ونظام الإبلاغ التلقائي عن الارتفاع الضغطي للطيران بقواعد الطيران بالأجهزة في المجال المراقب؛ من الذاكرة: تحقق في eCFR
- [ ] `leaktest.static_altitude_rise` = 1000 ft (needs_review, AF Chapter 10 (pitot-static system tests) (verify); 14 CFR Part 43 Appendix E(a)(2)) — مقدار ارتفاع قراءة مقياس الارتفاع فوق ارتفاع الطائرة لحظة الاختبار الذي يُخفض إليه ضغط نظام الضغط الساكن في اختبار التسرب لطائرة غير مضغوطة (أو فرق ضغط يقارب 1 inHg)؛ من الذاكرة لنص الملحق E من Part 43، ولا مصدر له في sources.json: تحقق في eCFR
- [ ] `leaktest.static_hold_time` = 1 min (needs_review, AF Chapter 10 (pitot-static system tests) (verify); 14 CFR Part 43 Appendix E(a)(2)) — مدة المراقبة دون ضخ إضافي في اختبار تسرب نظام الضغط الساكن لطائرة غير مضغوطة؛ من الذاكرة لنص الملحق E من Part 43: تحقق في eCFR
- [ ] `leaktest.static_max_loss` = 100 ft (needs_review, AF Chapter 10 (pitot-static system tests) (verify); 14 CFR Part 43 Appendix E(a)(2)) — أقصى نقص مسموح في الارتفاع المبين خلال مدة المراقبة في اختبار تسرب نظام الضغط الساكن لطائرة غير مضغوطة؛ من الذاكرة لنص الملحق E من Part 43: تحقق في eCFR
- [ ] `reg.elt_battery_use_hr` = 1 hr (needs_review, CFR91 91.207(c)(1) (verify in eCFR)) — مجموع زمن تشغيل جهاز ELT الذي إن تجاوزه وجب استبدال بطاريته (أو إعادة شحنها إن كانت قابلة للشحن)؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.elt_battery_life_pct` = 50 % (needs_review, CFR91 91.207(c)(2) (verify in eCFR)) — نسبة العمر المفيد للبطارية التي يحددها صانعها، فإن انقضت وجب استبدال بطارية ELT (أو نسبة عمر الشحنة للبطارية القابلة للشحن)؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.medical_age_threshold` = 40  (needs_review, CFR61 61.23(d)) — سن الطيار يوم الفحص الطبي التي تتغير عندها مدة سريان الشهادة الطبية لامتيازات الطيار الخاص؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.medical_under40_months` = 60 calendar months (needs_review, CFR61 61.23(d)) — مدة سريان الشهادة الطبية لامتيازات الطيار الخاص لمن هو دون السن المحددة يوم الفحص؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.medical_40plus_months` = 24 calendar months (needs_review, CFR61 61.23(d)) — مدة سريان الشهادة الطبية لامتيازات الطيار الخاص لمن بلغ السن المحددة يوم الفحص؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.flight_review_months` = 24 calendar months (needs_review, CFR61 61.56(c)) — المدة التي يجب أن تقع فيها آخر مراجعة دورية للطيران؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.pax_currency_days` = 90 days (needs_review, CFR61 61.57(a)) — المدة السابقة التي تُعدّ فيها الإقلاعات والهبوطات لحداثة حمل الركاب؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.pax_currency_landings` = 3  (needs_review, CFR61 61.57(a)(b)) — عدد الإقلاعات والهبوطات المطلوبة لحداثة حمل الركاب نهاراً، والعدد نفسه ليلاً حتى التوقف الكامل؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.night_currency_offset` = 1 hr (needs_review, CFR61 61.57(b)) — الفترة الليلية لحداثة الركاب تبدأ بعد غروب الشمس بهذه المدة وتنتهي قبل شروقها بالمدة نفسها؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.alcohol_hours` = 8 hr (needs_review, AIM 8-1-1; 14 CFR 91.17(a)) — أقل مدة بين آخر مشروب كحولي وأداء مهام الطاقم؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `reg.alcohol_bac` = 0.04 % (needs_review, AIM 8-1-1; 14 CFR 91.17(a)) — تركيز الكحول في الدم الذي يُمنع عنده أداء مهام الطاقم (يبلغه أو يزيد)؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `reg.elt_inspection_months` = 12 calendar months (needs_review, PHAK Chapter 9 (verify); 14 CFR 91.207(d)) — المدة التي يجب أن يقع فيها آخر فحص لجهاز ELT؛ من الذاكرة: تحقق في eCFR، ولم يُتحقق من ورود القيمة في PHAK الفصل 9
- [ ] `reg.transponder_months` = 24 calendar months (needs_review, PHAK Chapter 9 (verify); 14 CFR 91.413) — المدة التي يجب أن يقع فيها آخر اختبار وفحص للترانسبوندر؛ من الذاكرة: تحقق في eCFR، ولم يُتحقق من ورود القيمة في PHAK الفصل 9
- [ ] `airspace.class_a_floor` = 18000 ft MSL (needs_review, AIM 3-2-2) — الحد الأدنى للفئة A في نموذج FAA؛ من الذاكرة: تحقق في AIM و14 CFR 71
- [ ] `airspace.class_a_ceiling` = FL600  (needs_review, AIM 3-2-2) — الحد الأعلى للفئة A في نموذج FAA (مستوى طيران)؛ من الذاكرة: تحقق في AIM
- [ ] `airspace.class_b_ceiling_typical` = 10000 ft MSL (needs_review, AIM 3-2-3) — الحد الأعلى المعتاد للفئة B، ويختلف من مطار لآخر؛ من الذاكرة: تحقق في AIM
- [ ] `airspace.class_c_ceiling_typical` = 4000 ft above airport elevation (needs_review, AIM 3-2-4) — الحد الأعلى المعتاد للفئة C، مقيساً فوق ارتفاع المطار (لا فوق الأرض تحت الطائرة) ومرسوماً على الخريطة بقيمة MSL، ويختلف من مطار لآخر؛ من الذاكرة: تحقق في AIM
- [ ] `airspace.class_d_ceiling_typical` = 2500 ft above airport elevation (needs_review, AIM 3-2-5) — الحد الأعلى المعتاد للفئة D، مقيساً فوق ارتفاع المطار (لا فوق الأرض تحت الطائرة) ومرسوماً على الخريطة بقيمة MSL، ويختلف من مطار لآخر؛ من الذاكرة: تحقق في AIM
- [ ] `airspace.class_e_floor_common` = 700 / 1,200 ft AGL (needs_review, AIM 3-2-6) — الحدان الأدنيان الشائعان للفئة E حين لا تبدأ من السطح؛ من الذاكرة: تحقق في AIM
- [ ] `airspace.mode_c_veil` = 30 NM (needs_review, AIM 3-2-3; 14 CFR 91.215) — نصف قطر الدائرة حول المطار الرئيسي للفئة B التي يلزم فيها ترانسبوندر يرسل الارتفاع؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.vis_basic` = 3 SM (needs_review, AIM 3-1-4; 14 CFR 91.155) — الرؤية الدنيا الأساسية للطيران بالرؤية (الفئات B وC وD وE تحت الارتفاع العالي، والفئة G ليلاً)؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.cloud_below` = 500 ft (needs_review, AIM 3-1-4; 14 CFR 91.155) — البعد الأدنى تحت السحب في الحد الأساسي؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.cloud_above` = 1000 ft (needs_review, AIM 3-1-4; 14 CFR 91.155) — البعد الأدنى فوق السحب في الحد الأساسي؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.cloud_horizontal` = 2000 ft (needs_review, AIM 3-1-4; 14 CFR 91.155) — البعد الأفقي الأدنى عن السحب في الحد الأساسي؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.high_altitude` = 10000 ft MSL (needs_review, AIM 3-1-4; 14 CFR 91.155) — الارتفاع الذي تبدأ عنده حدود الارتفاع العالي في الفئتين E وG؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.vis_high` = 5 SM (needs_review, AIM 3-1-4; 14 CFR 91.155) — الرؤية الدنيا في الارتفاع العالي؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.high_cloud_vertical` = 1000 ft (needs_review, AIM 3-1-4; 14 CFR 91.155) — البعد الأدنى تحت السحب وفوقها في الارتفاع العالي؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.high_cloud_horizontal` = 1 SM (needs_review, AIM 3-1-4; 14 CFR 91.155) — البعد الأفقي الأدنى عن السحب في الارتفاع العالي؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.class_g_low` = 1200 ft AGL (needs_review, AIM 3-1-4; 14 CFR 91.155) — الارتفاع فوق السطح الذي يفصل حدود الفئة G المنخفضة عما فوقها؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.class_g_day_vis` = 1 SM (needs_review, AIM 3-1-4; 14 CFR 91.155) — الرؤية الدنيا نهاراً في الفئة G تحت الارتفاع العالي؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `vfr.ceiling_surface_area` = 1000 ft (needs_review, CFR91 91.155(c)) — السقف الذي إن كان أدنى منه فلا يجوز أي طيران بالرؤية تحت السقف داخل المنطقة السطحية للمجال المراقب، ومنه العبور (أما شرط الإقلاع والهبوط ودخول الدائرة فهو الرؤية الأرضية في 91.155(d))؛ من الذاكرة: تحقق في eCFR
- [ ] `vfr.special_vfr_vis` = 1 SM (needs_review, AIM 4-4-6; 14 CFR 91.157) — الرؤية الدنيا للطيران بالرؤية الخاص؛ من الذاكرة: تحقق في AIM وeCFR
- [ ] `msa.congested_height` = 1000 ft (needs_review, CFR91 91.119(b)) — الارتفاع الأدنى فوق أعلى عائق فوق المناطق المأهولة المكتظة؛ من الذاكرة: تحقق في eCFR
- [ ] `msa.congested_radius` = 2000 ft (needs_review, CFR91 91.119(b)) — نصف قطر الدائرة الأفقية حول الطائرة التي يُقاس فيها أعلى عائق فوق المناطق المكتظة؛ من الذاكرة: تحقق في eCFR
- [ ] `msa.other_height` = 500 ft (needs_review, CFR91 91.119(c)) — الارتفاع الأدنى فوق السطح خارج المناطق المكتظة؛ من الذاكرة: تحقق في eCFR
- [ ] `msa.sparse_distance` = 500 ft (needs_review, CFR91 91.119(c)) — أقل مسافة عن أي شخص أو سفينة أو مركبة أو منشأة فوق المياه المفتوحة والمناطق قليلة السكان؛ من الذاكرة: تحقق في eCFR
- [ ] `phak.bank_60` = 60 ° (needs_review, PHAK Chapter 5) — ميلان مرجعي لانعطاف أفقي متناسق في منحنى معامل الحمل
- [ ] `phak.lf_bank_60` = 2 g (needs_review, PHAK Chapter 5) — معامل الحمل في انعطاف أفقي متناسق عند الميلان phak.bank_60 (يساوي 1 مقسوماً على جيب تمام الميلان)
- [ ] `weight.va_table_mid` = 2200 lb (needs_review, IM Section 2) — الوزن المقابل لقيمة speed.va_2200 في جدول سرعة المناورة
- [ ] `weight.va_table_low` = 1900 lb (needs_review, IM Section 2) — الوزن المقابل لقيمة speed.va_1900 في جدول سرعة المناورة
- [ ] `reg.vfr_reserve_day` = 30 min (needs_review, CFR91 91.151(a)(1)) — احتياطي الوقود الأدنى للطيران بالرؤية نهاراً في طائرة ذات جناح ثابت، بسرعة الطيران المستوي العادية بعد الوصول إلى أول نقطة هبوط مقصودة؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.vfr_reserve_night` = 45 min (needs_review, CFR91 91.151(a)(2)) — احتياطي الوقود الأدنى للطيران بالرؤية ليلاً في طائرة ذات جناح ثابت، بسرعة الطيران المستوي العادية؛ من الذاكرة: تحقق في eCFR
- [ ] `isa.sl_temp_c` = 15 °C (needs_review, PHAK Chapter 4 / Chapter 12 (verify)) — حرارة الجو القياسي عند مستوى البحر؛ من الذاكرة: تحقق في PHAK
- [ ] `isa.sl_press_inhg` = 29.92 inHg (needs_review, PHAK Chapter 4 / Chapter 12 (verify)) — ضغط الجو القياسي عند مستوى البحر بوحدة الإنش زئبق؛ من الذاكرة: تحقق في PHAK
- [ ] `isa.sl_press_hpa` = 1013.2 hPa (needs_review, PHAK Chapter 4 / Chapter 12 (verify)) — ضغط الجو القياسي عند مستوى البحر بالهكتوباسكال (يساوي الملليبار)؛ من الذاكرة: تحقق في PHAK
- [ ] `isa.temp_lapse` = 2 °C per 1,000 ft (needs_review, PHAK Chapter 4 / Chapter 12 (verify)) — معدل انخفاض الحرارة مع الارتفاع في الجو القياسي (تقريبي، حتى التروبوبوز)؛ من الذاكرة: تحقق في PHAK
- [ ] `isa.press_lapse` = 1 inHg per 1,000 ft (needs_review, PHAK Chapter 4 / Chapter 12 (verify)) — معدل انخفاض الضغط مع الارتفاع في الطبقات المنخفضة (تقريبي)؛ من الذاكرة: تحقق في PHAK
- [ ] `wx.ts_avoid_distance` = 20 NM (needs_review, AIM Chapter 7, Section 1 (thunderstorm flying; verify paragraph)) — أقل مسافة يوصى بالابتعاد بها عن عاصفة رعدية توصف بأنها شديدة أو ذات صدى راداري قوي؛ من الذاكرة: تحقق في AIM وAWH
- [ ] `chart.sectional_scale` = 1:500,000  (needs_review, CUG Sectional aeronautical charts (verify)) — مقياس الخريطة الجوية القطاعية في نموذج FAA؛ من الذاكرة: تحقق في Chart User's Guide
- [ ] `chart.sectional_cycle_days` = 56 days (needs_review, CUG Chart update schedule (verify)) — دورة استبدال طبعات الخرائط القطاعية في نموذج FAA؛ من الذاكرة: تحقق في Chart User's Guide أو جدول نشر خرائط FAA
- [ ] `nav.vor_freq_band` = 108.00–117.95 MHz (needs_review, AIM Chapter 1, Section 1, 1-1-3 (verify)) — نطاق الترددات الذي تعمل فيه محطات VOR؛ من الذاكرة: تحقق في AIM
- [ ] `nav.vor_cdi_full_scale` = 10 ° (needs_review, PHAK Chapter 16, VOR navigation (verify)) — نحو؛ الانحراف عن المسار المختار الذي يقابل انحراف إبرة VOR إلى حافة المؤشر؛ بعض المراجع تذكر مدى قريباً من هذه القيمة. من الذاكرة: تحقق في PHAK وIFH
- [ ] `gps.min_sats_3d` = 4  (needs_review, PHAK Chapter 16, GPS (verify)) — أقل عدد من الأقمار الصناعية يحتاجه جهاز الاستقبال لتحديد الموقع في ثلاثة أبعاد مع الوقت؛ من الذاكرة: تحقق في PHAK وAIM
- [ ] `nav.gps_cdi_enroute` = 2 NM (needs_review, IFH Chapter 9, GPS CDI scaling (verify); CRG / NXi Pilot's Guide (CDI scaling, flight phase)) — الانحراف الكامل لإبرة الملاحة بالأقمار الصناعية في مرحلة الطيران بين المطارات، لأجهزة الاستقبال التي تدعم WAAS مثل G1000 NXi؛ الأجهزة الأقدم دون WAAS تستعمل مقياساً أوسع بين المطارات؛ من الذاكرة: تحقق في IFH وAIM وCRG
- [ ] `nav.gps_cdi_terminal` = 1 NM (needs_review, IFH Chapter 9, GPS CDI scaling (verify)) — الانحراف الكامل لإبرة الملاحة بالأقمار الصناعية قرب مطاري المغادرة والوصول؛ من الذاكرة: تحقق في IFH وAIM وCRG
- [ ] `vfr.cruise_alt_min_agl` = 3000 ft AGL (needs_review, CFR91 91.159) — الارتفاع فوق السطح الذي تبدأ فوقه قاعدة ارتفاعات الطيران المستوي بالرؤية (تحت 18,000 ft MSL)؛ من الذاكرة: تحقق في eCFR
- [ ] `vfr.cruise_alt_offset` = 500 ft (needs_review, CFR91 91.159(a)(1)–(2)) — المقدار الذي يضاف إلى الآلاف الفردية (المسار المغناطيسي في النصف الشرقي) أو الزوجية (النصف الغربي) في قاعدة ارتفاعات الطيران المستوي بالرؤية؛ من الذاكرة: تحقق في eCFR
- [ ] `flightplan.sar_after_eta` = 30 min (needs_review, AIM Chapter 5, Section 1 and Chapter 6, Section 2 (VFR flight plans; search and rescue) (verify)) — المدة بعد الوقت المقدر للوصول التي تبدأ بعدها إجراءات البحث إن لم تُغلق خطة الطيران بالرؤية؛ من الذاكرة: تحقق في AIM
- [ ] `com.emergency_vhf` = 121.5 MHz (needs_review, AIM Chapter 6, Section 3 (distress and urgency communications) (verify)) — تردد الطوارئ الصوتي في نطاق VHF الذي تراقبه محطات المراقبة الجوية ومحطات خدمات الطيران؛ من الذاكرة: تحقق في AIM
- [ ] `xpdr.emergency_code` = 7700  (needs_review, AIM Chapter 4, Section 1 (transponder operation) and Chapter 6, Section 2 (emergency operation) (verify)) — رمز المرسل المجيب للطوارئ؛ يُختار إن لم يكن الطيار على رمز مخصص من المراقبة الجوية. من الذاكرة: تحقق في AIM
- [ ] `xpdr.vfr_code` = 1200  (needs_review, AIM Chapter 4, Section 1 (transponder operation: VFR code) (verify)) — رمز المرسل المجيب للطيران بالرؤية في الولايات المتحدة حين لا يخصص المراقب رمزاً آخر؛ دول أخرى قد تستعمل رمزاً مختلفاً. من الذاكرة: تحقق في AIM
- [ ] `pcl.clicks_high` = 7  (needs_review, AIM Chapter 2, Section 1 (Pilot Control of Airport Lighting) (verify paragraph)) — عدد مرات الضغط على مفتاح الإرسال خلال المهلة pcl.click_window لتشغيل الإنارة التي يتحكم بها الطيار بأعلى شدة متاحة؛ من الذاكرة: تحقق في AIM ودليل المطار
- [ ] `pcl.clicks_medium` = 5  (needs_review, AIM Chapter 2, Section 1 (Pilot Control of Airport Lighting) (verify paragraph)) — عدد مرات الضغط على مفتاح الإرسال خلال المهلة pcl.click_window لشدة متوسطة أو أدنى؛ من الذاكرة: تحقق في AIM
- [ ] `pcl.clicks_low` = 3  (needs_review, AIM Chapter 2, Section 1 (Pilot Control of Airport Lighting) (verify paragraph)) — عدد مرات الضغط على مفتاح الإرسال خلال المهلة pcl.click_window لأدنى شدة متاحة؛ من الذاكرة: تحقق في AIM
- [ ] `pcl.click_window` = 5 s (needs_review, AIM Chapter 2, Section 1 (Pilot Control of Airport Lighting) (verify paragraph)) — المهلة التي يجب أن تقع خلالها ضغطات مفتاح الإرسال لتشغيل الإنارة التي يتحكم بها الطيار؛ من الذاكرة: تحقق في AIM
- [ ] `pcl.on_duration` = 15 min (needs_review, AIM Chapter 2, Section 1 (Pilot Control of Airport Lighting) (verify paragraph)) — المدة التي تبقى فيها الإنارة مضاءة بعد آخر تشغيل من الجو؛ من الذاكرة: تحقق في AIM
- [ ] `pattern.altitude_typical` = 1000 ft AGL (needs_review, AIM Chapter 4, Section 3 (Traffic Patterns) (verify; the recommendation comes from AC 90-66, not in sources.json)) — ارتفاع دائرة المطار الموصى به عادة للطائرات المروحية الخفيفة ما لم يُنشر للمطار ارتفاع آخر في دليل المطارات؛ من الذاكرة: تحقق في AIM وPHAK الفصل 14 وAC 90-66
- [ ] `pattern.entry_angle` = 45 ° (needs_review, AIM Chapter 4, Section 3 (Traffic Patterns, figure of the standard pattern) (verify)) — زاوية الدخول المعتادة إلى الضلع الموازي عند منتصفه وعلى ارتفاع الدائرة؛ من الذاكرة: تحقق في AIM وAFH الفصل 8
- [ ] `pattern.exit_angle` = 45 ° (needs_review, AIM Chapter 4, Section 3 (Traffic Patterns, figure of the standard pattern) (verify)) — زاوية الانعطاف للخروج من الدائرة بعد تجاوز نهاية المدرج وبلوغ ارتفاع الدائرة، نحو جهة انعطاف الدائرة؛ من الذاكرة: تحقق في AIM
- [ ] `pattern.crosswind_turn_within` = 300 ft (needs_review, AIM Chapter 4, Section 3 (Traffic Patterns, figure of the standard pattern) (verify)) — الفرق عن ارتفاع الدائرة الذي يبدأ عنده الانعطاف إلى الضلع المستعرض، بعد تجاوز نهاية المدرج، لمن يبقى في الدائرة؛ من الذاكرة: تحقق في AIM
- [ ] `pattern.downwind_offset` = 0.5–1 SM (needs_review, AFH Chapter 8 (Airport traffic patterns: downwind leg) (verify)) — نحو؛ بُعد الضلع الموازي عن المدرج كما يصفه AFH (يذكر الميل دون تحديد نوعه)؛ من الذاكرة: تحقق في AFH
- [ ] `xpdr.lost_comm_code` = 7600  (needs_review, AIM Chapter 6, Section 4 (Two-way Radio Communications Failure: transponder operation) (verify)) — رمز المرسل المجيب عند فقد الاتصال اللاسلكي الثنائي؛ من الذاكرة: تحقق في AIM وفي تعليمات السلطة المحلية
- [ ] `wake.low_approach_interval` = 2 min (needs_review, AIM Chapter 7, Section 4 (Wake Turbulence: vortex avoidance procedures) (verify section and paragraph)) — أقل فاصل زمني يوصي به AIM قبل الإقلاع أو الهبوط بعد اقتراب منخفض أو اقتراب ضائع أو لمس وإقلاع لطائرة كبيرة على المدرج نفسه؛ من الذاكرة: تحقق في AIM
- [ ] `scan.eye_movement_max` = 10 ° (needs_review, AIM Chapter 8, Section 1 (Vision in Flight: scanning technique) (verify paragraph)) — أقصى مقدار لكل حركة عين في المسح البصري المنظم، لتنتقل الرؤية من قطاع صغير إلى الذي يليه؛ من الذاكرة: تحقق في AIM وPHAK الفصل 14
- [ ] `scan.dwell_min` = 1 s (needs_review, AIM Chapter 8, Section 1 (Vision in Flight: scanning technique) (verify paragraph)) — أقل مدة يتوقف فيها النظر على كل قطاع في المسح البصري حتى تلتقط العين الأجسام الصغيرة؛ من الذاكرة: تحقق في AIM وPHAK الفصل 14
- [ ] `speed.rotate_normal` = 55 KIAS (needs_review, IM Section 4 (Normal takeoff checklist) (verify)) — سرعة رفع العجلة الأمامية في الإقلاع العادي (قلابات من صفر حتى 10°)؛ من الذاكرة: تحقق في IM Section 4 وفي POH طائرات NXi؛ للتدريب فقط
- [ ] `speed.takeoff_climb` = 70–80 KIAS (needs_review, IM Section 4 (Normal takeoff checklist) (verify)) — سرعة الصعود بعد الإقلاع العادي حتى ارتفاع آمن (غير سرعة الصعود في الطريق speed.climb_normal)؛ من الذاكرة: تحقق في IM Section 4 وفي POH طائرات NXi؛ للتدريب فقط
- [ ] `speed.flap_retract_short_to` = 60 KIAS (needs_review, IM Section 4 (Short field takeoff checklist) (verify)) — السرعة التي تُسحب بعدها القلابات ببطء في الإقلاع من مدرج قصير، بعد تجاوز العوائق؛ من الذاكرة: تحقق في IM Section 4 وفي POH طائرات NXi؛ للتدريب فقط
- [ ] `acs.steep_turn_bank` = 45 ° (needs_review, ACS Area V, Task A (Steep Turns), skills (verify)) — زاوية الميلان التقريبية المطلوبة في الانعطاف الحاد (دورة كاملة) في اختبار الطيار الخاص؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.steep_turn_bank_tol` = ±5 ° (needs_review, ACS Area V, Task A (Steep Turns), skills (verify)) — التفاوت المسموح حول زاوية الميلان acs.steep_turn_bank في اختبار الطيار الخاص؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.altitude_tol` = ±100 ft (needs_review, ACS Area V, Tasks A–B; Area VII, Task A (verify)) — تفاوت الارتفاع المسموح في مهام الانعطاف الحاد ومناورات المرجع الأرضي والطيران البطيء في اختبار الطيار الخاص؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.airspeed_tol` = ±10 kt (needs_review, ACS Area V, Tasks A–B (verify)) — تفاوت السرعة المسموح في الانعطاف الحاد ومناورات المرجع الأرضي في اختبار الطيار الخاص (للطيران البطيء تفاوت مختلف)؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.heading_tol` = ±10 ° (needs_review, ACS Area V, Task A; Area VII, Tasks A–C (verify)) — تفاوت الاتجاه المسموح عند الخروج من الانعطاف الحاد على اتجاه الدخول، وفي الطيران البطيء والانهيار في الطيران المستقيم، في اختبار الطيار الخاص؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `phak.lf_bank_45` = 1.41 g (needs_review, PHAK Chapter 5 (load factor chart) (verify)) — نحو؛ معامل الحمل في انعطاف أفقي متناسق عند ميلان 45° (1 مقسوماً على جيب تمام الميلان)، أي عند الميلان acs.steep_turn_bank؛ محسوب، تحقق من الجدول في PHAK
- [ ] `acs.ground_ref_alt_agl` = 600–1,000 ft AGL (needs_review, ACS Area V, Task B (Ground Reference Maneuvers), skills: plan the maneuver (verify); see also AFH Chapter 7) — مدى ارتفاع الدخول فوق الأرض في مناورات المرجع الأرضي (المسار المستطيل ومنعطفات S والدوران حول نقطة) في اختبار الطيار الخاص؛ من الذاكرة: تحقق في FAA-S-ACS-6C وAFH الفصل 7، مع الالتزام بالارتفاعات الدنيا الآمنة
- [ ] `acs.slow_stall_min_agl` = 1500 ft AGL (needs_review, ACS Area VII, Tasks A–C (Slow Flight, Power-Off Stalls, Power-On Stalls), skills: entry altitude (verify)) — أدنى ارتفاع فوق الأرض يجب أن تكتمل عنده مهام الطيران البطيء والانهيار في اختبار الطيار الخاص لطائرة برية أحادية المحرك (أو توصية المصنّع إن كانت أعلى)؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.slow_flight_speed_tol` = +10/−0 kt (needs_review, ACS Area VII, Task A (Maneuvering During Slow Flight), skills (verify)) — تفاوت السرعة المسموح في الطيران البطيء في اختبار الطيار الخاص: زيادة محدودة ولا نقص؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.slow_stall_bank_tol` = ±10 ° (needs_review, ACS Area VII, Tasks A–C, skills (verify)) — التفاوت المسموح حول الميلان الذي يحدده الفاحص في الطيران البطيء والانهيار أثناء الانعطاف في اختبار الطيار الخاص؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.stall_max_bank` = 20 ° (needs_review, ACS Area VII, Tasks B–C (Power-Off Stalls, Power-On Stalls), skills (verify)) — أقصى ميلان يحدده الفاحص للانهيار أثناء الانعطاف في اختبار الطيار الخاص، مع التفاوت acs.slow_stall_bank_tol؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `acs.power_on_stall_min_power` = 65 % (needs_review, ACS Area VII, Task C (Power-On Stalls), skills: set power (verify)) — أدنى قدرة (نسبة من القدرة) يضبطها المتدرب حسب ما يحدده الفاحص في الانهيار مع القدرة في اختبار الطيار الخاص؛ من الذاكرة: تحقق في FAA-S-ACS-6C
- [ ] `vision.dark_adaptation_min` = 30 min (needs_review, PHAK Chapter 17 (Vision in Flight: night vision, dark adaptation) (verify); see also AFH Chapter 11) — نحو؛ المدة التي تحتاجها العين لتتكيف كاملاً مع الظلام بعد الضوء الساطع، ويضيع التكيف في ثوانٍ عند التعرض لضوء ساطع؛ من الذاكرة: تحقق في PHAK الفصل 17 وAFH الفصل 11
- [ ] `vision.off_center_deg` = 5–10 ° (needs_review, AFH Chapter 11 (Night Operations: night vision, off-center viewing) (verify); see also PHAK Chapter 17) — نحو؛ مقدار النظر جانباً عن مركز الجسم ليلاً حتى تقع صورته على العصيّ خارج النقطة العمياء الليلية في مركز الشبكية؛ من الذاكرة: تحقق في AFH وPHAK
- [ ] `aeromed.night_vision_hypoxia_alt` = 5000 ft (needs_review, AIM Chapter 8, Section 1, 8-1-2 (Effects of Altitude: hypoxia) (verify paragraph)) — ارتفاع ضغط المقصورة الذي قد يبدأ عنده نقص الأكسجين في إضعاف الرؤية الليلية؛ ويشجع AIM على الأكسجين الإضافي فوقه ليلاً؛ من الذاكرة: تحقق في AIM
- [ ] `speed.emergency_landing_noflap` = 70 KIAS (needs_review, IM Section 3 (Emergency landing without engine power) (verify)) — سرعة الاقتراب في الهبوط الاضطراري بلا قدرة والقلابات مرفوعة؛ من الذاكرة لقائمة IM (القيمة نفسها لسرعة عطل المحرك بعد الإقلاع لكنها حالة أخرى): تحقق في IM Section 3 وفي POH طائرات NXi
- [ ] `speed.emergency_landing_flaps` = 65 KIAS (needs_review, IM Section 3 (Emergency landing without engine power) (verify)) — سرعة الاقتراب في الهبوط الاضطراري بلا قدرة والقلابات نازلة من الموضع الأول حتى الكامل؛ من الذاكرة: تحقق في IM Section 3 وفي POH طائرات NXi
- [ ] `glide.nm_per_1000ft` = 1.5 NM per 1,000 ft AGL (needs_review, IM Section 3 (Maximum glide figure) (verify)) — نحو؛ مسافة الانزلاق في هواء ساكن لكل ألف قدم فوق الأرض بسرعة speed.best_glide والمروحة تدور حرة والقلابات مرفوعة؛ من الذاكرة لمخطط الانزلاق الأقصى في IM: تحقق منه، والرياح تغيّره كثيراً
- [ ] `speed.engine_fire_glide` = 100 KIAS (needs_review, IM Section 3 (Engine fire in flight) (verify)) — سرعة الانزلاق في قائمة حريق المحرك في الطيران، ويجوز زيادتها ضمن حدود السرعة إن لم ينطفئ الحريق لإيجاد سرعة لا يشتعل عندها الخليط؛ من الذاكرة: تحقق في IM Section 3 وفي POH طائرات NXi
- [ ] `afh.emergency_descent_bank` = 30–45 ° (needs_review, AFH Chapter 18 (Emergency Procedures: emergency descents) (verify); see also ACS Area IX, Task A) — نحو؛ مدى الميلان الذي يصفه AFH في النزول السريع ليبقى معامل الحمل موجباً ويزيد معدل النزول؛ من الذاكرة: تحقق في AFH وACS، واتبع POH إن كان فيه إجراء خاص
- [ ] `aeromed.hypoxia_significant_alt` = 12000 ft (needs_review, AIM Chapter 8, Section 1, 8-1-2 (Effects of Altitude: hypoxia) (verify paragraph)) — ارتفاع ضغط المقصورة الذي لا تظهر تحته عادة آثار مهمة لنقص الأكسجين غير الرؤية الليلية عند الطيار السليم؛ من الذاكرة: تحقق في AIM
- [ ] `aeromed.o2_recommend_day_alt` = 10000 ft (needs_review, AIM Chapter 8, Section 1, 8-1-2 (Effects of Altitude: hypoxia) (verify paragraph)) — الارتفاع الذي يشجع AIM فوقه على استعمال الأكسجين الإضافي نهاراً لأفضل حماية (وليلاً فوق aeromed.night_vision_hypoxia_alt)؛ من الذاكرة: تحقق في AIM
- [ ] `reg.o2_lower_alt` = 12500 ft MSL (needs_review, CFR91 91.211(a)(1) (verify paragraph numbers in eCFR)) — الارتفاع الضغطي للمقصورة الذي فوقه، حتى reg.o2_upper_alt، يجب على طاقم القيادة المطلوب استعمال الأكسجين في ما زاد على reg.o2_lower_minutes من الطيران؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.o2_lower_minutes` = 30 min (needs_review, CFR91 91.211(a)(1) (verify paragraph numbers in eCFR)) — مدة الطيران بين reg.o2_lower_alt وreg.o2_upper_alt التي يجب بعدها على طاقم القيادة المطلوب استعمال الأكسجين؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.o2_upper_alt` = 14000 ft MSL (needs_review, CFR91 91.211(a)(1)–(2) (verify paragraph numbers in eCFR)) — الارتفاع الضغطي للمقصورة الذي فوقه يجب على طاقم القيادة المطلوب استعمال الأكسجين طوال الوقت؛ من الذاكرة: تحقق في eCFR
- [ ] `reg.o2_pax_alt` = 15000 ft MSL (needs_review, CFR91 91.211(a)(3) (verify paragraph numbers in eCFR)) — الارتفاع الضغطي للمقصورة الذي فوقه يجب تزويد كل راكب بالأكسجين (لا إلزامه باستعماله)؛ من الذاكرة: تحقق في eCFR
- [ ] `eis.skyhawk_standard_year` = 2025  (needs_review, TXTEIS) — سنة صار فيها الإشعال الإلكتروني المزدوج قياسياً في طائرات Skyhawk الجديدة (إعلان الصانع، تموز 2025 حسب البحث)؛ eis.standard_year (2026) لبقية الطائرات المكبسية. تحقق من الإعلان

