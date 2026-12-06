/* My/Hub v1 mockup data: the old Google Sheet, cleaned up, plus more of the same kind.
   The real site reads these rows from Neon (Postgres). In this mockup the admin page saves edits
   to localStorage, so design-v1.html and admin.html show the same data. */
const SAMPLE_CATS={shortcuts:'⌨️ קיצורים',scripts:'💻 סקריפטים',links:'🔗 קישורים',movies:'🎬 סרטים',places:'📍 מקומות בילוי',notes:'📝 פתקים',tools:'🛠️ כלים'};
const HEB_XL=`=CONCAT(CHOOSE(LEFT(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"),2),"א","ב","ג","ד","ה","ו","ז","ח","ט","י","יא","יב","יג","יד","טו","טז","יז","יח","יט","כ","כא","כב","כג","כד","כה","כו","כז","כח","כט","ל"),MID(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"),3,LEN(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"))-6),IFERROR(CHOOSE(MID(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"),LEN(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"))-2,1),"ק","ר","ש","ת","תק","תר","תש","תת","תתר"),""),IFERROR(CHOOSE(MID(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"),LEN(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"))-1,1),"י","כ","ל","מ","נ","ס","ע","פ","צ"),""),IFERROR(CHOOSE(MID(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"),LEN(TEXT(A1,"[$-he-IL,8]dd mmmm yyyy;@"))-0,1),"א","ב","ג","ד","ה","ו","ז","ח","ט","י"),""))`;
const SAMPLE_ITEMS=[
 /* shortcuts */
 {cat:'shortcuts',title:'צילום מסך חלקי',keys:['Win','Shift','S'],tags:['Windows']},
 {cat:'shortcuts',title:'מידע על המחשב',keys:['Win','R'],code:'msinfo32',tags:['Windows']},
 {cat:'shortcuts',title:'בדיקת גרסת ווינדוס',keys:['Win','R'],code:'winver',tags:['Windows']},
 {cat:'shortcuts',title:'הגדרות אינטרנט במחשב',keys:['Win','R'],code:'inetcpl.cpl',tags:['Windows','רשת']},
 {cat:'shortcuts',title:'היסטוריית הלוח (מה שהעתקתי)',keys:['Win','V'],tags:['Windows']},
 {cat:'shortcuts',title:'פתיחת טאב שנסגר',keys:['Ctrl','Shift','T'],tags:['דפדפן']},
 {cat:'shortcuts',title:'מנהל המשימות ישר',keys:['Ctrl','Shift','Esc'],tags:['Windows']},
 {cat:'shortcuts',title:'מקלדת אימוג׳י',keys:['Win','.'],tags:['Windows']},
 {cat:'shortcuts',title:'שולחן עבודה וירטואלי חדש',keys:['Win','Ctrl','D'],tags:['Windows']},
 /* scripts */
 {cat:'scripts',title:'המרת תאריך עברי באקסל מקומי',code:HEB_XL,run:'xl',rank:4,tags:['אקסל','תאריך עברי'],
  desc:'מקבלת תאריך לועזי בתא A1 ומציגה אותו כתאריך עברי באותיות: יום, חודש ושנה בגימטריה. עובדת באקסל מקומי עם לוח עברי (he-IL), בלי תוספים.'},
 {cat:'scripts',title:'שם היום בעברית באקסל',code:'=TEXT(A1,"[$-he-IL]dddd")',run:'xl',tags:['אקסל'],
  desc:'מציגה את שם היום בשבוע בעברית לתאריך שבתא A1.',ex:'weekday'},
 {cat:'scripts',title:'תאריך עברי עם ניקוד',code:'<script src="https://www.hebcal.com/etc/hdate-he.js"></'+'script>',run:'html',tags:['JS','תאריך עברי'],desc:'מדפיס את התאריך העברי של היום, עם ניקוד.'},
 {cat:'scripts',title:'תאריך עברי בלי ניקוד',code:'<script src="https://www.hebcal.com/etc/hdate-he-v2.js"></'+'script>',run:'html',tags:['JS','תאריך עברי'],desc:'מדפיס את התאריך העברי של היום, בלי ניקוד.'},
 {cat:'scripts',title:'תאריך עברי באנגלית',code:'<script src="https://www.hebcal.com/etc/hdate-en.js"></'+'script>',run:'html',tags:['JS','תאריך עברי'],desc:'מדפיס את התאריך העברי של היום באותיות לועזיות.'},
 {cat:'scripts',title:'תאריך מלא כולל פרשת שבוע',code:'<script src="https://www.hebcal.com/shabbat?cfg=j&geonameid=293397&M=on&lg=he"></'+'script>',run:'html',tags:['JS','תאריך עברי'],
  desc:'מדפיס את הפרשה, חגים וזמני כניסת ויציאת שבת לתל אביב. המקור הקודם (mylush.net) כבר לא קיים, לכן הוחלף ב-Hebcal.'},
 {cat:'scripts',title:'יצירת QR-code ב-CMD',code:'curl qrenco.de/TEXT',tags:['CMD','QR']},
 {cat:'scripts',title:'Serial number של המחשב',code:'wmic bios get serialnumber',tags:['CMD','Windows']},
 {cat:'scripts',title:'מחיקת כל node_modules מהמחשב',code:String.raw`cd C:\Users\USER
for /d /r . %d in (node_modules) do @if exist "%d" rd /s /q "%d"`,rank:4,tags:['CMD','ניקוי']},
 {cat:'scripts',title:'סיסמת Wi-Fi שמורה',code:'netsh wlan show profile name="NAME" key=clear',tags:['CMD','רשת']},
 {cat:'scripts',title:'ניקוי DNS כשאתר לא עולה',code:'ipconfig /flushdns',tags:['CMD','רשת']},
 {cat:'scripts',title:'דוח מצב סוללה',code:'powercfg /batteryreport',tags:['CMD','Windows']},
 {cat:'scripts',title:'עדכון כל התוכנות בפקודה אחת',code:'winget upgrade --all',tags:['CMD','Windows']},
 /* tools */
 {cat:'tools',title:'Build Python ל-EXE',code:String.raw`pyinstaller --onefile --windowed --icon=path\image.ico --name=AppName C:\Users\python-file.py`,tags:['Python']},
 /* links */
 {cat:'links',title:'הוספת תאריך עברי ליומן גוגל',url:'http://jmc.mss.co.il/',tags:['תאריך עברי','גוגל']},
 {cat:'links',title:'Hebcal: לוח שנה עברי',url:'https://www.hebcal.com/',body:'חגים, פרשות, זמני שבת ופיד ליומן.',tags:['תאריך עברי']},
 {cat:'links',title:'Squoosh: כיווץ תמונות',url:'https://squoosh.app/',body:'מכווץ תמונות בדפדפן, בלי להעלות לשרת.',tags:['תמונות']},
 {cat:'links',title:'remove.bg: הסרת רקע',url:'https://www.remove.bg/',tags:['תמונות']},
 {cat:'links',title:'PowerToys',url:'https://github.com/microsoft/PowerToys',body:'FancyZones, Color Picker, Run ועוד.',tags:['Windows']},
 /* movies */
 {cat:'movies',title:'סרטים לצפייה ישירה מ-IMDB',rank:5,body:'נכנסים לאחד האתרים ורושמים את המספר הייחודי של הסרט מ-IMDB (מתחיל ב-tt).',
  links:['https://vidsrc.to/','https://vidsrc.cc/','https://vidlink.pro','https://vidfast.pro/','https://www.imdb.com/'],tags:['סטרימינג','IMDB']},
 {cat:'movies',title:'SFlix',url:'https://sflix.to',logo:'https://files.sikayetvar.com/lg/cmp/33/339925.png?1739265739',tags:['סטרימינג']},
 {cat:'movies',title:'streamlord',url:'https://streamlord.to/',rank:4,logo:'https://apktime.com/dws/streamlord.png',tags:['סטרימינג']},
 {cat:'movies',title:'HydraHD',url:'https://hydrahd.vip/',rank:3,tags:['סטרימינג']},
 {cat:'movies',title:'BFlix',url:'https://bflixhd.lol/',rank:3,logo:'https://bflixhd.lol/wp-content/uploads/2024/07/BflixHD-fav-150x150.png',tags:['סטרימינג']},
 {cat:'movies',title:'JustWatch: איפה זה משודר',url:'https://www.justwatch.com/il',body:'מחפשים סרט ורואים באיזה שירות הוא זמין בישראל.',tags:['חיפוש סרט']},
 {cat:'movies',title:'כאן BOX',url:'https://www.kan.org.il/lobby/kan-box/',body:'סדרות וסרטים ישראליים בחינם.',tags:['חינם','ישראלי']},
 {cat:'movies',title:'כתוביות בעברית: Ktuvit',url:'https://www.ktuvit.me/',tags:['כתוביות']},
 {cat:'movies',title:'OpenSubtitles',url:'https://www.opensubtitles.org/he',tags:['כתוביות']},
 {cat:'movies',title:'Letterboxd: יומן סרטים',url:'https://letterboxd.com/',body:'רשימות, דירוגים ומה לראות הלאה.',tags:['המלצות']},
 {cat:'movies',title:'Internet Archive: סרטים ישנים',url:'https://archive.org/details/feature_films',body:'סרטים קלאסיים שהזכויות עליהם פקעו, חוקי ובחינם.',tags:['חינם','קלאסיקה']},
 /* places */
 {cat:'places',title:'הקרון פארק התחנה',body:'הופעות ג׳אמים מלביה\nשמחחחח',rank:5,addr:'מתחם התחנה, תל אביב',maps:'https://maps.app.goo.gl/EBXHJwEPqVJpEEuJ7',q:'HaTachana Tel Aviv',
  imgs:['https://medias.timeout.co.il/www/uploads/2024/11/697809c0-4be5-484f-8e74-8eabc48ff05e-1000x1333.jpg','https://medias.timeout.co.il/www/uploads/2024/11/4534ae8f-da7c-42d0-ab93-009925dfc4a1-2000x1125-1732604819.jpg','https://scontent.fsdv1-2.fna.fbcdn.net/v/t39.30808-6/470175337_122128054334564169_3593525704850029485_n.jpg?_nc_cat=101&ccb=1-7&_nc_sid=6ee11a&_nc_ohc=-FXfzWq6czkQ7kNvwE16obl&_nc_oc=AdlC8BC152g2T-lpSA7i3QdJnVy-xFNogvBOWK1cKk_FHFOT4sJLp7fJHmqf5itZeas&_nc_zt=23&_nc_ht=scontent.fsdv1-2.fna&_nc_gid=1d1ijBlr3NCEfl9DBc7KxA&oh=00_AfdokAx-O-6pAzvupFfOjN7Ji1ToEmmgFZzpFMLqu9XTUg&oe=68E4F8FE'],tags:['הופעות','ערב']},
 {cat:'places',title:'המיגדלור',body:'מיגדלור קפה ליד הנמל\nסרטים חינם, יוגה, חוויה של ממש\nלהתעדכן באינסטגרם שלהם\nhttps://www.instagram.com/migdalortlv/',rank:5,addr:'רחבעם זאבי גנדי 1, תל אביב',q:'Tel Aviv Port',
  imgs:['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRUTmoxpchhuNFSAEr8u7oATJC6OLZP3h2OWg&s','https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjDf_sWvCYt5P3gxgggf3uaEfqw9-mJ8DSCDONZ1qKS61Axus4hlhze4P6PsaDlmsqfeA&usqp=CAU'],tags:['חינם','ים']},
 {cat:'places',title:'פארק אדית וולפסון',body:'ההר המלאכותי עם הגשר למעלה והנוף הפתוח לים ולעיר – שקיעה שם זה טופ לדייט רגוע.',rank:5,addr:'פארק אדית וולפסון, תל אביב',q:'Edith Wolfson Park',
  imgs:['https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Kikar_Levana0028.JPG/960px-Kikar_Levana0028.JPG'],tags:['טבע','חינם','שקיעה']},
 {cat:'places',title:'מצפה הכוכבים בגבעתיים',body:'תצפית מדהימה על כל גוש דן, במיוחד בלילה כשהעיר מוארת. אווירה שקטה ואינטימית.',rank:5,addr:'פארק המכתש, שכונת בורוכוב, גבעתיים',q:'Givatayim Observatory',
  imgs:['https://www.papirusgan.co.il/Media/Uploads/5--DSC08475.jpg','https://www.papirusgan.co.il/Media/Uploads/4--DJI_0036-SQUARE.jpg'],tags:['ערב','תצפית']},
 {cat:'places',title:'יפו העיר העתיקה',body:'פארק קדומים',rank:3,addr:'פארק קדומים, יפו',q:'Old Jaffa',
  imgs:['https://scontent.ftlv27-1.fna.fbcdn.net/v/t1.6435-9/174596958_2738521933061272_903188554149668409_n.jpg?_nc_cat=104&ccb=1-7&_nc_sid=127cfc&oe=69B97B2E'],tags:['טיול','ים']},
 {cat:'places',title:'פרמטה',body:'רגע של הרמוניה מויקלית\nטלפון: 054-206-7897\nאינסטגרם: https://www.instagram.com/fermata.jaffa/',rank:3,addr:'פנחס בן יאיר 10, תל אביב-יפו',q:'Jaffa flea market',
  imgs:['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ9uuWuzXqKuJRQXkf5_e2hFhHfVPPe66aqQg&s','https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ6-k9CYRFlXLfiZ7VD-S5ME6I0sSx9j6RuqQ&s','https://lh3.googleusercontent.com/p/AF1QipOVhOhaHcH1bx-CE0hp8iB3NnO16xHhg-qZ8uWk=s1360-w1360-h1020-rw'],tags:['מוזיקה','ערב']},
 {cat:'places',title:'ממעל ממש',body:'כנראה הועפות גאז עוד לא נבדק',rank:1,addr:'קינג ג׳ורג׳ 15, תל אביב',q:'King George Street Tel Aviv',
  imgs:['https://media.easy.co.il/images/PICS/3866397.jpg'],tags:['מוזיקה']},
 {cat:'places',title:'רוקט שופ',body:'הופעה מלאה כל חמישי מ10/2 עד סוף העולם\n20:00 פתיחת דלתות | 21:00 הופעה\nכניסה חופשית',rank:1,addr:'המלך חירם 4, יפו',q:'Jaffa port',
  imgs:['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQjmaAXvSKP3b5ofZvO7lVHLAksJDtBviavyw&s'],tags:['הופעות','חינם']},
 /* notes */
 {cat:'notes',title:'חסימת פרסומות ב-Xiaomi',body:'Settings ← Private DNS ← provider hostname, ולהדביק אחד מאלה:',code:'dns.adguard.com\ndnsforge.de',tags:['אנדרואיד']},
 {cat:'notes',title:'שינוי רשת סלולרית (LTE/3G/4G)',body:'מחייגים את הקוד בחייגן:',code:'*#0011#*\n*#*#4636#*#*',tags:['אנדרואיד']},
];

const HUB_KEYS={items:'hub:v2:items',cats:'hub:v2:cats'}; // v2: no private items, no local JPEGs
function hubLoad(){try{const s=JSON.parse(localStorage.getItem(HUB_KEYS.items));if(Array.isArray(s))return s}catch{}return SAMPLE_ITEMS.map((x,k)=>({id:k+1,...x}))}
function hubCats(){try{const s=JSON.parse(localStorage.getItem(HUB_KEYS.cats));if(s&&typeof s==='object')return s}catch{}return {...SAMPLE_CATS}}
function hubSave(items,cats){localStorage.setItem(HUB_KEYS.items,JSON.stringify(items));if(cats)localStorage.setItem(HUB_KEYS.cats,JSON.stringify(cats))}
function hubReset(){localStorage.removeItem(HUB_KEYS.items);localStorage.removeItem(HUB_KEYS.cats)}
