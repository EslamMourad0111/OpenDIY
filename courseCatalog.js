// Bilingual, independent of routing and presentation.
const L=(ar,en)=>({ar,en})
const lesson=(a,b,c,d,e,f)=>({title:L(a,b),text:L(c,d),task:L(e,f)})
export const courses=[
{id:'product-design',code:'01',model:'gear-clock',label:'PRODUCT DESIGN',title:L('تصميم المنتجات','Product Design'),
intro:L('صمّم ساعة مكتبية من أول اسكتش لحد نموذج تقدر تختبره وتطوّره.','Design a desk clock from the first sketch to a prototype you can test and refine.'),
tools:L('ورق، قلم، مسطرة، كرتون وشريط لاصق. برنامج CAD اختياري.','Paper, pencil, ruler, cardboard and tape. CAD software is optional.'),
result:L('نموذج بالحجم الطبيعي ولوحة عرض فيها الأبعاد ونتائج الاختبار.','A full-scale model and a presentation sheet with dimensions and test results.'),
lessons:[
lesson('من احتياج المستخدم لموجز التصميم','Write a design brief',
'ابدأ بالمكان اللي هتتحط فيه الساعة. لو الشاشة واخدة معظم المكتب، أهم سؤالين هما المساحة المتاحة ووضوح الوقت من وضع الجلوس. حوّل كل احتياج لمقياس. مثال لمكتب صغير: عمق القاعدة ما يزيدش عن ٨ سم، والوقت يتقري من مسافة متر خلال ثانيتين. الأرقام دي أهداف للتجربة، غيّرها حسب مكتبك.',
'Start with the desk. If a monitor takes up most of it, prioritize the free depth and readability from the seated position. Turn each need into a measurable target. For example, a base no deeper than 8 cm and a dial readable from one metre in two seconds. Adjust these targets to your workspace.',
'قِس مكتبك واكتب مين هيستخدم الساعة، فين هتتحط، وشرطين تقدر تختبرهم.','Measure your desk. Write down the user, the placement and two testable targets.'),
lesson('توليد الأفكار واختيار الشكل','Compare three concepts',
'ثبّت قطر المينا وغيّر طريقة الإسناد. جرّب قاعدة مائلة، أو إطار دائري له قدمين، أو جسم مثلث من الجانب. ارسم منظر أمامي وجانبي لكل فكرة بنفس المقياس. المنظر الجانبي بيكشف ميل المينا وعمق القاعدة، والأمامي بيوضح تداخل العقارب مع تفاصيل التروس.',
'Keep the dial diameter constant. Try a tilted stand, a ring on two feet and a triangular side profile. Draw a front and side view of each at the same scale. The side view reveals depth and tilt. The front view shows whether the mechanism competes with the hands.',
'ادّي كل بديل من ١ لـ٥ في الوضوح والثبات وسهولة التجميع. اختار فكرة واكتب سبب الاختيار.','Score readability, stability and assembly from 1 to 5. Choose a concept and explain the trade-off.'),
lesson('الأبعاد وفصل الأجزاء','Define parts and interfaces',
'افصل التصميم لمينا وحركة وعقارب وحامل وغطاء خلفي. اعتبر مركز محور العقارب مرجع لكل الفتحات. قِس طول المحور المتاح قبل تحديد سمك المينا. لو نافذة الغطاء بعرض البطارية بالضبط، غالبًا مش هتلاقي مساحة لصوابعك وقت تغييرها.',
'Separate the dial, movement, hands, support and back cover. Dimension holes from the hand shaft centre. Measure available shaft length before choosing dial thickness. A battery opening only as wide as the battery leaves little room to grip it.',
'ارسم قطاع جانبي، وحدّد عليه أماكن التثبيت ومسار تغيير البطارية. علّم أي مقاس محتاج تتأكد منه.','Sketch a section. Mark fasteners, battery access and any dimensions that still need verification.'),
lesson('اختبار النموذج وعرضه','Test and present the prototype',
'اعمل نموذج كرتون بالحجم الطبيعي. ارسم عقارب بأوضاع مختلفة واطلب من شخص يقرأها من مكانه. سجّل الوقت والأخطاء. لو التروس مشتتة، جرّب خلفية سادة وكرّر الاختبار من نفس المسافة. غيّر عامل واحد في كل مرة عشان تعرف إيه اللي حسّن النتيجة.',
'Make a full-scale cardboard mock-up with the hands in several positions. Ask someone to read the time from their seat. Record errors and time taken. If the gears distract them, try a plain dial at the same distance. Change one variable at a time.',
'جهّز لوحة فيها المشكلة، الاسكتش المختار، صورة النموذج، ونتيجة قبل التعديل وبعده.','Create a sheet with the problem, chosen sketch, prototype photo and a before-and-after result.')
]},
{id:'rc',code:'02',model:'rc-buggy',label:'RADIO CONTROL',title:L('التحكّم عن بُعد RC','Radio Control (RC)'),
intro:L('افهم إشارة الريموت وصمّم نظام التوجيه والسرعة لعربية باجي.','Follow the radio signal and plan the steering and speed controls for an RC buggy.'),
tools:L('ورقة مواصفات الريموت والريسيفر والسيرفو ووحدة التحكم في السرعة. ينفع تبدأ برسم على الورق.','Specs for a transmitter, receiver, servo and speed controller. You can start on paper.'),
result:L('مخطط تحكّم بقناتين وجدول لاختبار التوجيه والسرعة وفقد الإشارة.','A two-channel control diagram and a test plan for steering, speed and signal loss.'),
lessons:[
lesson('من الريموت للعجل','Trace the signal',
'لما تلف عجلة الريموت، المرسل بيحوّل الحركة لأمر لاسلكي. المستقبل على العربية بيفصل الأوامر لقنوات. السيرفو بيحوّل أمر التوجيه لزاوية، ووحدة السرعة ESC بتتحكم في قدرة الموتور. فيه فرق بين مسار الأمر ومسار الطاقة، لأن إشارة المستقبل وحدها مش بتشغّل موتور الجر.',
'The transmitter encodes a steering input into a radio command. The receiver separates commands into channels. A servo turns steering commands into an angle, while the ESC controls motor power. The receiver signal alone cannot power the drive motor.',
'ارسم مسارين بلونين من الريموت للسيرفو ومن الريموت لوحدة السرعة، وسمّي وظيفة كل جزء.','Draw the two command paths from transmitter to servo and ESC in different colours. Label each function.'),
lesson('اختيار المكوّنات وتوافقها','Match the components',
'وجود نفس تردد الاتصال مش كفاية. لازم المرسل والمستقبل يدعموا نفس البروتوكول. راجع نوع الموتور مع وحدة السرعة، وجهد تغذية المستقبل والسيرفو مع خرج منظم الجهد BEC. مثال: لو السيرفو يقبل ٤٫٨ إلى ٦ فولت، خرج ٧٫٤ فولت خارج النطاق.',
'Matching radio frequencies alone do not guarantee compatibility. Check the transmitter and receiver protocol, ESC and motor type, and whether the BEC output suits the servo and receiver. For example, a 7.4 V output is outside the range of a 4.8–6 V servo.',
'اعمل جدول فيه كل مكوّن والمواصفات المطلوبة والمتاحة. لو معلومة ناقصة سجّلها كمعلومة غير مؤكدة.','List the required and available specs for each component. Flag any missing data as unverified.'),
lesson('نسبة التوجيه وحدود الحركة','Steering geometry and travel',
'السيرفو بيلف ذراع صغيرة بتدفع وصلة التوجيه. لنفس الزاوية، نقطة أبعد عن المحور بتتحرك مسافة أكبر، لكن بقوة أقل عند نفس العزم. عند دوران ٣٠ درجة، طول القوس لنصف قطر ١٠ مم حوالي ٥٫٢ مم، ولنصف قطر ١٥ مم حوالي ٧٫٩ مم. الإزاحة الفعلية للوصلة بتعتمد على زاويتها.',
'The servo horn drives a steering link. At the same angle, a point farther from the shaft travels farther but applies less force for a given torque. At 30°, the arc is about 5.2 mm at a 10 mm radius and 7.9 mm at 15 mm. Actual linkage travel also depends on its angle.',
'ارسم الوضع المحايد وأقصى يمين وشمال. علّم أول نقطة ممكن يحصل عندها تداخل مع الشاسيه.','Sketch neutral and both steering limits. Mark the first potential interference with the chassis.'),
lesson('خطة اختبار الإشارة','Plan a signal test',
'قبل أي تشغيل، خطّط لاختبار كل قناة لوحدها. راجع في دليل جهازك وضع فقد الإشارة Failsafe، وسجّل إزاي هتتأكد إن الدفع بيتوقف بدل استمرار آخر أمر. ابدأ بمحاكاة على الورق مع فصل طاقة المحرك، وخلي إجراءات الربط والمعايرة الفعلية حسب دليل الموديل.',
'Plan an independent check for each channel. Look up the receiver failsafe and document how you would verify that propulsion stops instead of holding the last command. Start with a paper simulation and the drive motor disconnected. Use the specific equipment manual for binding and calibration.',
'اكتب جدول فيه الأمر والنتيجة المتوقعة لأربع حالات: الحياد، اليمين، التسارع، وفقد الإشارة.','Make an input and expected-output table for neutral, right turn, acceleration and signal loss.')
]}]
export const workshops=[
{id:'arm',model:'robot-arm',title:L('ذراع روبوت من الكرتون','Cardboard robot arm'),tools:L('شريطان من الكرتون، دبابيس ورقية مشقوقة، وقلم.','Two cardboard strips, split pins and a pencil.'),steps:[
L('حدّد نقطتين على كل شريط بمسافة ١٠ سم بينهما. المسافة بين مراكز المفاصل هي طول الوصلة الفعلي.','Mark two points 10 cm apart on each strip. The distance between the pivots defines the link length.'),
L('ثبّت الشريط الأول في قاعدة كرتون بدبوس، واربط طرفه التاني بالشريط الثاني بدبوس يسمح بالدوران.','Pin the first strip to a cardboard base. Join its free end to the second strip with a pivot.'),
L('علّم على الورق مكان الطرف الحر عند فرد الذراع وثنيه. جرّب توصل لنفس النقطة بوضعين مختلفين للكوع.','Trace the tip with the arm extended and folded. Try reaching the same spot with two elbow positions.')]},
{id:'sand',model:'kinetic-sand-table',title:L('رسم مسار طاولة الرمل','Sand table patterns'),tools:L('ورق، منقلة، مسطرة وقلم.','Paper, protractor, ruler and pencil.'),steps:[
L('حدّد مركزًا على الورق وارسم منه ١٢ شعاعًا، الزاوية بين كل شعاع والتالي ٣٠ درجة.','Mark a centre and draw 12 rays spaced 30 degrees apart.'),
L('علّم أول نقطة على بعد ٢ سم من المركز، وبعدها ٥ سم على الشعاع التالي. كرّر بالتبادل على باقي الأشعة.','Mark 2 cm from the centre on the first ray, then 5 cm on the next. Alternate these distances around the circle.'),
L('وصّل النقط بالترتيب وارجع لأول نقطة. غيّر المسافة الداخلية لـ٣ سم وقارن شكل النجمتين.','Connect the points in order and close the path. Increase the inner radius to 3 cm and compare the stars.')]},
{id:'cnc',model:'desktop-cnc',title:L('محاكاة مسار CNC','CNC toolpath on paper'),tools:L('ورق مربعات، مسطرة وقلم. التمرين بدون تشغيل ماكينة.','Graph paper, ruler and pencil. No powered machine needed.'),steps:[
L('اعتبر كل مربع ٥ مم. حدّد نقطة الأصل أسفل اليسار وارسم مستطيل عرضه ٤٠ مم وارتفاعه ٣٠ مم.','Let each square represent 5 mm. Place the origin at the lower left and draw a 40 × 30 mm rectangle.'),
L('ارسم مسار مركز أداة قطرها ١٠ مم خارج المستطيل بمسافة ٥ مم عن كل ضلع. مدّ الأضلاع لحد التقاطع.','Draw the centre path for a 10 mm cutter, offset 5 mm outside each edge. Extend the lines to their intersections.'),
L('قِس أبعاد المسار. المفروض تلاقيها ٥٠ × ٤٠ مم. جرّب ترسمه على الحدود نفسها وشوف إيه اللي هيتشال من القطعة.','Check for a 50 × 40 mm path. Draw another directly on the outline and see how much material would be lost.')]}]
