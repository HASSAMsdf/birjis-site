# REVIEW-QUEUE — ما يحتاج مراجعة بشرية

مولَّد بـ`npm run review:queue`. كل بند هنا ادعاء أو رقم لم يُتحقق منه بمصدر منشور. المراجع (مهندس صيانة أو طيار مؤهل) يصحح الملف ويغيّر `status` إلى `reviewed` ويكتب اسمه في `reviewed_by`.
**المجموع: 508 بنداً.**


## دروس المهندس

### E001 — شهادة النوع 3A12 وتسلسل طرازات 172 (draft)
- [ ] رقم صحيفة بيانات شهادة النوع لعائلة الطائرة هو 3A12 وتشمل طرازات 172 حتى 172S. — *Fact airframe.tcds is prior_research (from NZ TAR); confirm on FAA DRS and record the current revision number and date.*
- [ ] صحيفة شهادة نوع المحرك IO-360-L2A هي 1E10. — *Fact engine.tcds is prior_research (from NZ TAR); confirm on FAA DRS.*
- [ ] قائمة محتويات الصحيفة (حقول قسم الطراز والقسم المشترك) كما وردت في الدرس. — *Written from the general FAA TCDS layout described in GEN Chapter 2; check against the current revision of TCDS 3A12. No TCDS values (surface travel, CG range, datum, leveling means) are given in the lesson.*
- [ ] الطراز 172R يستعمل طراز المحرك نفسه لكن بحدود قدرة أدنى من 172S. — *Prior research / memory, not in content/facts; verify in the 172R section of TCDS 3A12.*
- [ ] تسلسل الطرازات: 172N و172P بمحرك O-320 بكاربوريتر، ثم توقف الإنتاج سنوات والعودة بالطراز 172R ثم 172S بمحرك حقن. — *Lineage not in content/facts; all 172N/P data is needs_review per the brief. Verify model list, engines and order in TCDS 3A12 and the NZ TAR.*
- [ ] نظام إشعال إلكتروني مزدوج قياسي في الطائرات الجديدة بدل المغناطيس منذ 2026. — *Fact eis.standard_year is prior_research (AVweb); confirm with the manufacturer release and the TCDS or POH of a delivered aircraft.*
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
- [ ] صار الإشعال الإلكتروني المزدوج قياسياً في طائرات سيسنا المكبسية الجديدة منذ 2026. — *Fact eis.standard_year is prior_research (AVweb); confirm with the manufacturer release and the POH or TCDS of a delivered aircraft.*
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
- [ ] صانع المحرك يرى أن التشغيل الأرضي لا يغني عن الطيران وقد يزيد التكثف، وإجراءات حفظ المحرك (زيت حافظ، وسدادات التجفيف، وإغلاق الفتحات) من منشوراته. — *From memory of Lycoming preservation guidance (believed to be Service Letter L180, listed among Lycoming maintenance publications in SL114); the specific publication and its intervals were not checked.*
- [ ] مستويات التخزين (جاهز للطيران، ومؤقت أو طويل) ومددها، وملء الخزانات أو تفريغها، وتدوير المروحة يدوياً أثناء التخزين، تختلف بين دليل الطائرة ودليل المحرك. — *Storage categories and intervals are not in content/facts; confirm in IM Section 8 (Flyable storage) and the engine maker's preservation publication. No intervals are given in the lesson.*
### E025 — اللوحات والعلامات (draft)
- [ ] الفقرة 91.9 تمنع تشغيل الطائرة دون الالتزام بالحدود الواردة في دليلها وعلاماتها ولوحاتها. — *تحقق في eCFR: نص 14 CFR 91.9 كُتب من الذاكرة. والسلطة المحلية (مثل سلطة الطيران المدني العراقية) قد تختلف.*
- [ ] إن كانت علامات العداد مرسومة على الزجاج فيجب أن توجد علامة انزلاق بين الزجاج وعلبة العداد. — *From memory of the Part 23 certification rule on instrument markings; confirm in eCFR (14 CFR 23 instrument marking requirements) and AC 43.13 before publishing.*
- [ ] قائمة لوحات 172S (لوحة الحدود قرب الطيار، ولوحة الأمتعة، ولوحة صمام الانتقاء، وعلامات فتحات الوقود والزيت، وعلامات منع الدوس) ومحتوى علامة الوقود (النوع والدرجة والسعة). — *Written from memory of IM Section 2 (Placards) and typical aircraft markings; confirm the exact list, wording and locations in the IM. No placard text is copied.*
- [ ] لوحة التعريف تحمل اسم الصانع والطراز والرقم التسلسلي، وعلامات التسجيل تحدد سلطة دولة التسجيل مقاسها وموضعها، والبادئة YI للعراق. — *General knowledge (FAA model: identification and registration marking rules of Part 45; ICAO nationality marks); no Part 45 source exists in sources.json. Confirm with Iraqi CAA rules.*
- [ ] فحص مجموعة المقصورة في Part 43 Appendix D (c) يشمل علامات العدادات. — *From memory; confirm the wording of 14 CFR Part 43 Appendix D paragraph (c) in eCFR.*
### E026 — الخدمة: الوقود والزيت والإطارات والدعامة (draft)
- [ ] درجات الوقود المعتمدة في دليل المعلومات، وأشهرها 100LL الأزرق. — *Fuel grades and colours are not in content/facts; confirm the approved grades in IM Section 2 (Fuel limitations) and Section 8.*
- [ ] أخذ عينات الوقود بعد كل تزود وقبل أول رحلة في اليوم من كل نقاط التصريف تحت الجناحين وأسفل جسم الطائرة، وملء الخزانات بعد آخر رحلة لتقليل التكثف. — *Paraphrased from memory of IM Section 8 (Fuel) and Section 4; the number and locations of the drains are not given. Confirm against the IM.*
- [ ] يوصي الدليل بمستوى زيت أقل من الامتلاء للرحلات القصيرة وبالامتلاء للطويلة، والزيت المعدني في فترة التليين ثم الزيت المشتت عديم الرماد، واللزوجة حسب حرارة الجو. — *From memory of IM Section 8 (Oil) and Lycoming guidance; no level recommendations or temperatures are given in the lesson. Confirm in the IM and the engine maker's publications.*
- [ ] إضافة الهواء أو السائل إلى الدعامات وتعبئة السائل الهيدروليكي من الصيانة الوقائية في نموذج FAA. — *From memory of 14 CFR Part 43 Appendix A (c); verify in eCFR. Local authority rules may differ.*
- [ ] سائل الفرامل في 172 من النوع نفسه المستعمل في الدعامة الأمامية، ويُخزن في الأسطوانات الرئيسية المتصلة بالدواسات. — *Fact fluid.hydraulic (IM Section 8) names the fluid for brakes and nose strut; the reservoir arrangement was written from memory. Confirm in IM Section 7/8.*
### E027 — سلامة الساحة والتزود بالوقود (draft)
- [ ] التأريض إلى الأرض أثناء التزود تختلف المراجع والإجراءات المحلية في طلبه، والربط بين الطائرة ومعدات التزود هو الأساس. — *Written from memory of current fueling guidance; confirm what GEN Chapter 1 (fueling, static electricity) says about grounding versus bonding, and the local airport procedure.*
- [ ] ترتيب التوصيل والفصل: ربط المركبة بالطائرة أولاً، ثم ربط الفوهة قبل فتح الغطاء، والفصل بالعكس بعد إغلاق الغطاء. — *General fueling practice written from memory; confirm in GEN Chapter 1 and SSL28 (contents of SSL28 not checked).*
- [ ] أصناف المطافئ A وB وC وD وما يناسب كل صنف، وأن بعض المواد المطفئة تضر المحرك وتحتاج تنظيفاً بعده. — *From memory of GEN Chapter 1 (fire protection); confirm the classification and agent guidance there.*
- [ ] المحرك المكبسي الذي زُوّد بوقود نفاث قد يُشغَّل ويُقلع بالوقود الباقي في الخطوط ثم يفقد القدرة باحتراق انفجاري، وبعض طائرات الفئة تعمل بمحركات ديزل تستعمل الوقود النفاث بتعديل معتمد. — *General misfueling knowledge written from memory; confirm with SSL28 and FAA misfueling guidance.*
- [ ] الخزان الممتلئ تماماً في الشمس قد يفيض من فتحة التهوية بسبب تمدد الوقود. — *General statement; confirm any related caution in IM Section 8 for the 172S vent system.*
### E028 — البراغي والصواميل والحلقات (draft)
- [ ] علامات رؤوس البراغي: صليب أو نجمة للفولاذ القياسي، وشرطة واحدة للفولاذ المقاوم للتآكل، وشرطتان لسبائك الألمنيوم، ومثلث للبرغي ضيق التفاوت. — *Head markings written from memory; confirm against the bolt identification table in GEN Chapter 7 and AC 43.13-1B Chapter 7.*
- [ ] قدر بروز السن من الصامولة بعد الشد يحدده AC 43.13، ورأس البرغي إلى الأعلى أو الأمام أو الخارج حين يسمح المكان. — *General rules from memory; the thread-protrusion requirement is not quantified in the lesson. Confirm the wording in AC 43.13-1B Chapter 7 and GEN Chapter 7.*
- [ ] الصامولة ذاتية القفل بحلقة غير معدنية لا تُستعمل في المواضع الحارة، وذاتية القفل لا تُستعمل حيث يدور البرغي أو الصامولة، وتُستبدل إن دارت بالأصابع بعد جزء القفل. — *From memory of AC 43.13-1B Chapter 7 (self-locking nuts); the temperature limit is not given in the lesson. Confirm the exact conditions there.*
- [ ] مواضع لا تُستعمل فيها حلقة القفل المشقوقة: الهيكل الأساسي والثانوي، والمواضع التي تُفك كثيراً أو تتعرض للتآكل، والمواضع التي قد يسبب فقدها ضرراً. — *From memory of AC 43.13-1B Chapter 7 (lock washers); confirm the list there.*
- [ ] رموز المواصفات AN وMS وNAS يتبعها أرقام وحروف تدل على القطر والطول والمادة ووجود ثقب للمسمار الفاصل. — *General description from GEN Chapter 7; no specific codes or part numbers are given. Confirm the code structure there.*
### E029 — البرشام والمسامير اللولبية (draft)
- [ ] علامات رؤوس البرشام: النقرة لسبيكة 2117 التي تُدق كما وصلت، والنقطة البارزة لسبيكة أقوى، والشرطتان البارزتان لسبيكة 2024، والسبائك الأقوى تُعالج حرارياً وتُحفظ مبردة قبل الدق. — *Rivet head markings and alloys written from memory; confirm against the rivet identification table in GEN Chapter 7 and AF Chapter 4.*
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
- [ ] نظام تسمية سبائك الألومنيوم المشكّلة (الرقم الأول للعنصر الرئيسي) ورموز الحالة O وH وT، ومعنى 2024-T3 و6061-T6، وخصائص 2024 و6061 و7075 كما وردت. — *From memory of GEN Chapter 7; confirm the wording and the temper definitions.*
- [ ] هيكل 172S أساساً من سبائك الألومنيوم، وقاعدة المحرك من أنابيب فولاذية ملحومة، وأرجل جهاز الهبوط الرئيسي من فولاذ نابضي، وأغطية العجلات من مادة مركبة، والزجاج الأمامي من بلاستيك شفاف. — *General knowledge; only the spring-steel main gear comes from the parts catalog. The exact alloys and materials of the 172S were not checked in the maintenance manual or parts catalog.*
- [ ] تسمية الفولاذ بأرقام يدل أولها على النوع، وسلسلة 41xx من فولاذ الكروم والموليبدنوم شائعة في الأنابيب الملحومة وقواعد المحركات. — *From memory of GEN Chapter 7 and AC 43.13-1B Chapter 4; confirm.*
- [ ] حالة المعالجة لا تُرى بالعين، وتُتحقق باختبار الصلادة أو بقياس الموصلية، والتسخين أو اللحام يغيّر خصائص القطعة المعالجة. — *From memory of GEN Chapter 7 and AC 43.13-1B Chapter 4; confirm.*
- [ ] في نموذج FAA تُرفق بالقطع عادة وثيقة إفراج مثل Form 8130-3، والمادة بلا وثيقة مصدر تُعزل. — *General FAA practice from memory; the documents accepted by the Iraqi CAA are not in the project sources. Confirm.*
- [ ] برادة المغنيسيوم قابلة للاشتعال ولها مطفأة خاصة. — *General shop-safety knowledge; confirm with the GEN handbook and the shop's safety data.*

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
### P022 — نظام الإشعال وفحص المغانيط (draft)
- [ ] صار نظام إشعال إلكتروني مزدوج قياسياً في طائرات Cessna المكبسية الجديدة منذ {{fact:eis.standard_year}} بدل المغناطيس، وقد يختلف فيه مصدر الطاقة وشكل المفتاح وطريقة الفحص. — *الحقيقة eis.standard_year بحالة prior_research (AVWEB-EIS)؛ وتفاصيل النظام في 172 (مصدر الطاقة، المفتاح، فحص ما قبل الإقلاع) لم يُتحقق منها في TXTEIS ولا في POH طائرة مسلَّمة.*
- [ ] منطق فحص المغانيط وتفسير نتائجه: الهبوط الصغير المتقارب طبيعي، وغياب الهبوط قد يعني سلكاً أرضياً مقطوعاً أو خللاً في التوقيت، والهبوط الكبير قد يعني شمعة متسخة، وقد يسمح POH بمحاولة تنظيفها. — *ملخّص بكلماتنا من PHAK الفصل 7 وAFH الفصل 2؛ الدورات والحدود محذوفة عمداً. طابق الخطوات وطريقة التنظيف مع قائمة POH الحالية.*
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
### P077 — الاقتراب والهبوط العادي (draft)
- [ ] إضافة نصف فرق العصف إلى سرعة الاقتراب العادية في الريح العاصفة — *منسوبة إلى AFH؛ تحقق من النص وموضعه في FAA-H-8083-3C الفصل 9*
- [ ] سرعات الاقتراب وحدود سرعة إنزال القلّابات وسرعة إعادة المحاولة مأخوذة من IM إصدار 2004 — *تحقق من مطابقتها لـPOH طائرات 172S الحالية بنظام G1000 NXi*
- [ ] إعادة المحاولة: القدرة الكاملة، ثم القلّابات إلى {{fact:flaps.setting_20}} والصعود بسرعة {{fact:speed.balked_landing}}، ثم إلى {{fact:flaps.setting_10}} حتى تجاوز العوائق، ثم سحبها كاملة بعد بلوغ ارتفاع آمن وسرعة كافية — *ملخّص بكلماتنا لإجراء الهبوط المرفوض في IM القسم 4؛ يُطابَق مع قائمة POH الحالية (ومنها السرعة المطلوبة قبل السحب الكامل) ومع الدرس P084*
- [ ] طرازات 172N/P تعمل بمحرك بكاربوريتر، وقد تطلب قائمة ما قبل الهبوط فيها تسخين الكاربوريتر — *كل ادعاء عن 172N/P needs_review حسب دليل الأسلوب؛ تحقق من POH الطرازين قبل النشر. (طراز محرك 172S مكتوب باسمه، وهذا مسموح)*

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
- [ ] **ignition_switch** (مفتاح الإشعال (MAGNETOS)): شكل مفتاح التشغيل وتسمياته في الطائرات المزودة بإشعال إلكتروني مزدوج — *حزمة الكاتب: شكل مفتاح التشغيل مع dual EIS needs_review؛ والحقيقة eis.standard_year بحالة prior_research (AVWEB-EIS)*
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

