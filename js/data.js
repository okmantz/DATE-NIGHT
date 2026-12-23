/* Curated ideas. Prices are per couple in USD.
   v:1 = venue or price seen in a source during the Dec 2026 check. v:0 = typical estimate. */
(function () {
  var T = { home:[41.85,-88.31,'At home'], bat:[41.85,-88.31,'Batavia'], gen:[41.887,-88.305,'Geneva'], stc:[41.914,-88.308,'St. Charles'],
    aur:[41.76,-88.32,'Aurora'], nap:[41.75,-88.15,'Naperville'], lis:[41.80,-88.07,'Lisle'], ott:[41.35,-88.84,'Ottawa'],
    stu:[42.70,-87.95,'Sturtevant, WI'], bol:[41.70,-88.07,'Bolingbrook'], chi:[41.88,-87.63,'Chicago'], gal:[42.42,-90.43,'Galena'],
    lg:[42.59,-88.43,'Lake Geneva, WI'], utc:[41.32,-89.0,'Utica'], near:[41.85,-88.31,'Near you'], elg:[42.04,-88.28,'Elgin'],
    ros:[41.99,-87.88,'Rosemont'], whe:[41.87,-88.11,'Wheaton'], ind:[41.62,-87.09,'Indiana Dunes'], sch:[42.03,-88.08,'Schaumburg'] };
  var ART = {}; // id -> Wikipedia article used for a representative photo
  var list = [];
  /* id|title|vibes|low|high|energy 1-3|in/out|town|venue|url (blank = web search)|photo article|months|verified|description|price note */
  function add(rows) {
    rows.trim().split('\n').forEach(function (r) {
      var f = r.split('|'), t = T[f[7]];
      list.push({ id:f[0], title:f[1], vibes:f[2].split(','), low:+f[3], high:+f[4], energy:+f[5], setting:f[6], town:t[2], lat:t[0], lon:t[1],
        atHome:f[7]==='home', anywhere:f[7]==='near'||f[7]==='home', venue:f[8], url:f[9], wiki:f[10], months:f[11]?f[11].split(',').map(Number):null,
        verified:f[12]==='1', desc:f[13], note:f[14]||'', source:'idea' });
    });
  }
  add(`
skydive-sdc|Tandem skydive at Skydive Chicago|adventure,thrill|538|836|3|out|ott|Skydive Chicago|https://skydivechicago.com/|Tandem skydiving|4,5,6,7,8,9,10|1|Jump from about 13,000 feet strapped to an instructor. The full-altitude experience, a drive southwest of the Fox Valley.|2026 rates: $289 each, weekday promo $269; video extra. Ages 18+, photo ID required.
skydive-mw|Skydive over Lake Michigan|adventure,thrill|458|660|3|out|stu|Skydive Midwest|https://skydivemidwest.com/|Parachuting|4,5,6,7,8,9,10|1|A tandem jump from around 14,000 feet with lake and skyline views, just over the Wisconsin line.|2026 rates: $229 weekday, $259 weekend per person, media extra.
ifly|Indoor skydiving|adventure,thrill,playful|180|250|3|in|nap|iFLY Naperville||Indoor skydiving||1|Float on a column of air with an instructor. All the freefall, none of the airplane, any time of year.|Two-flight package seen from about $90 to $125 per person.
balloon-tether|Tethered hot air balloon ride|romantic,thrill|60|150|1|out|bol|Balloons over Clow Airport|https://bbclowairport.com/hotairballoon/|Hot air balloon|5,6,7,8,9,10|1|Rise about 40 feet on a securely tethered balloon. A gentle first taste of ballooning.|Confirm the current rate with the operator.
balloon-free|Sunrise hot air balloon flight|romantic,adventure,splurge|500|700|2|out|gal|Galena On The Fly||Hot air ballooning|5,6,7,8,9,10|1|A one-hour drift over the Galena hills. Make it an overnight and it becomes a real getaway.|About $250 to $260 per person.
funway-karts|Go-karts and bumper boats|playful,active|30|80|2|out|bat|Funway|http://www.funway.com/|Kart racing|5,6,7,8,9,10|1|Race each other at Batavia's long-running fun park, then settle the rematch on the water.|Seasonal outdoor attractions.
funway-bowl|Bowling night|playful,cozy|25|65|2|in|bat|Funway|http://www.funway.com/|Ten-pin bowling||1|Lanes, a bar, and a friendly wager on who buys dessert.|
funway-golf|Black light mini golf|playful|16|32|1|in|bat|Funway|http://www.funway.com/|Miniature golf||1|An indoor glow course that is low effort and very competitive.|
funway-skate|Roller skating|playful,active,nostalgic|24|40|2|in|bat|Funway|http://www.funway.com/|Roller skating||1|Couples skate like it is a school night in 1994. Watch for adult skate nights.|About $12 per person seen.
comedy|Comedy night at The Comedy Vault|nightlife,playful|40|110|1|in|bat|The Comedy Vault, 18 E Wilson St|https://downtownbatavia.com/events/|Stand-up comedy||1|National and local comics in an intimate downtown Batavia room. Check the Events tab for who is on.|Tickets vary by act; expect a drink minimum.
openmic|Open mic night|nightlife,playful|0|30|1|in|bat|The Comedy Vault|https://downtownbatavia.com/events/|Open mic||1|Monday night rising comics. Cheap, unpredictable, and a story either way.|Free with a two-item minimum on the listing checked.
bluegrass|Bluegrass Sunday|cozy,culture,nightlife|20|50|1|in|bat|Sidecar Supper Club, 12 N River St|https://sidecarsupperclub.com/|Bluegrass music||1|Free live bluegrass with a supper club dinner or a couple of drinks.|No cover; you pay for food and drink.
fireside|Live music at Sidecar|cozy,romantic,nightlife|20|60|1|in|bat|Sidecar Supper Club|https://sidecarsupperclub.com/|Supper club||1|Saturday night sets in a historic River Street building.|No cover on listings checked.
trivia|Brewery trivia night|playful,nightlife|20|45|1|in|bat|Sturdy Shelter Brewing, 10 S Shumway Ave|https://downtownbatavia.com/events/|Pub quiz||1|Team up against the regulars over local beer.|Drinks only.
euchre|Drop-in euchre|playful,cozy|0|30|1|in|bat|Sturdy Shelter Brewing|https://downtownbatavia.com/events/|Euchre||1|A Midwest card night. Learn it together if you have to.|
sound|Sound healing session|calm,romantic|40|60|1|in|bat|Light of the World Yoga, 11 N Batavia Ave|https://downtownbatavia.com/events/|Singing bowl||1|Lie back under singing bowls and leave slower than you arrived.|$20 to $30 per person on listings checked.
wheel|One-day pottery wheel workshop|creative,romantic|90|160|1|in|bat|Thrown Threads, 125 S Batavia Ave|https://downtownbatavia.com/events/|Pottery||1|Make two lopsided bowls you will keep forever.|
riverwalk-lights|Riverwalk holiday lights|romantic,cozy,nature|0|12|1|out|bat|Batavia Riverwalk|https://downtownbatavia.com/|River walk|11,12,1|1|Walk the lit Riverwalk with something hot from downtown.|Free.
riverwalk|Riverwalk stroll and ice cream|romantic,nature,calm|0|18|1|out|bat|Batavia Riverwalk|https://bataviaparks.org/|Fox River (Illinois River tributary)|4,5,6,7,8,9,10|1|Slow lap of the Depot Pond, two cones, no phones.|
depot|Batavia Depot Museum|culture,calm|0|0|1|in|bat|Batavia Depot Museum|https://bataviaparks.org/|Batavia, Illinois|3,4,5,6,7,8,9,10,11|1|Local history, including the city's windmill-making past, in the old rail depot.|
trolley|Batavia history trolley|culture,romantic|50|50|1|out|bat|Batavia Park District|https://bataviaparks.org/events/|Trolley tour|5,6,7,8,9,10|1|An open-air trolley tour of town, about 45 to 60 minutes.|$25 per person; registration required.
kayak-bat|Kayak the Fox from Batavia|adventure,nature,active|50|90|3|out|bat|Kayak Myak|http://www.kayakmyakrentalsllc.com/|Kayaking|5,6,7,8,9|1|A one to one-and-a-half hour paddle down to North Aurora.|Confirm the current rate when booking.
kayak-stc|Hourly kayaks at Pottawatomie Park|nature,active,romantic|32|40|2|out|stc|St. Charles Park District|https://www.stcparks.org/|Canoeing|5,6,7,8,9|1|Single kayaks on a calm stretch of the Fox, then walk into downtown.|About $16 per boat per hour.
paddleboat|Paddleboat on the Fox|playful,romantic|19|38|2|out|stc|Pottawatomie Park|https://www.stcparks.org/|Pedalo|5,6,7,8,9|1|Pedal, drift, argue about steering.|About $19 per hour per boat.
millrace|Tandem kayak or bike out of Geneva|adventure,active,nature|40|80|3|out|gen|Mill Race Cyclery, 11 E State St|https://www.millrace.com/|Tandem bicycle|5,6,7,8,9|1|Rent wheels or a boat and follow the river as far as you like.|
foxtrail|Bike the Fox River Trail|nature,active|0|40|3|out|bat|Fox River Trail|https://kaneforest.com/|Fox River Trail|4,5,6,7,8,9,10|1|Ride trail north to Geneva for lunch and roll home.|Free with your own bikes.
fabyan-garden|Fabyan Japanese Garden|romantic,calm,nature|0|20|1|out|gen|Fabyan Forest Preserve|https://ppfv.org/fabyan-japanese-garden|Fabyan Windmill|5,6,7,8,9,10|1|A small, quiet 1910 garden on the river. Reopens May 1, 2027.|Small admission; check the current rate.
fabyan-walk|Windmill and forest preserve walk|nature,calm|0|0|2|out|gen|Fabyan Forest Preserve|https://kaneforest.com/|Fabyan Windmill||1|Cross the footbridge, find the Dutch windmill, take the river path.|Free.
winter-wonder|Winter Wonder Lights|romantic,cozy|0|10|1|out|gen|Peck Farm Park, 4038 Kaneville Rd|https://www.genevaparks.org/|Christmas lights|11,12,1|1|A park turned into a light display, 5 to 10 p.m. through January 1.|Free.
rocknlights|Santa's Rock N Lights drive-thru|cozy,playful|30|50|1|in|gen|Northwestern Medicine Field|https://santasrocknlights.com/|Christmas lights|11,12,1|1|Stay in the warm car while a long light show runs to music. Through January 2.|Roughly $30 to $50 per car.
aurora-lights|Aurora Festival of Lights|cozy,romantic|0|10|1|in|aur|Phillips Park|https://www.aurora.il.us/Recreation-and-Amenities/Events/Special-Events/Festival-of-Lights|Christmas lights|12|1|Free drive-through displays, 5 to 9 p.m. The 2026 run ends December 27.|Free; donations welcome.
illumination|Illumination at Morton Arboretum|romantic,nature,splurge|44|90|2|out|lis|The Morton Arboretum|https://mortonarb.org/|Morton Arboretum|11,12,1|1|A winter light walk through the trees, running through January 2, 2027.|Adult tickets start around $22 and rise on busy nights.
arboretum|A day at Morton Arboretum|nature,calm,romantic|44|44|2|out|lis|The Morton Arboretum|https://mortonarb.org/|Morton Arboretum||1|1,700 acres of trails and gardens. Pack lunch and get lost politely.|About $21.95 per adult.
ice-free|Free outdoor ice skating|playful,romantic,nostalgic|0|0|2|out|gen|Wheeler Park rink||Ice skating|12,1,2|1|Weather-permitting park rink. Bring your own skates and check the status first.|Free.
sled|Sledding and hot chocolate|playful,cozy|0|10|2|out|near|Neighborhood hill||Sledding|12,1,2|0|Borrow a sled, take turns, finish with cocoa.|
christkindl|German Christmas market|cozy,foodie,culture|10|60|1|out|aur|Christkindlmarket Aurora||Christmas market|11,12|1|Mulled drinks, roasted nuts and a little German practice.|Free entry; pay for food and gifts. Check closing date.
arcada|Show at the Arcada Theatre|nightlife,culture,splurge|60|180|1|in|stc|The Arcada Theatre|https://www.arcadalive.com/|Arcada Theater Building||1|Touring acts in a 1920s theatre.|Varies by show.
speakeasy|Speakeasy dinner|romantic,foodie,splurge,nightlife|90|180|1|in|stc|Club Arcada||Speakeasy||1|A 1920s-themed dinner upstairs from the theatre.|Estimate.
walrus|Supper club dinner in Geneva|romantic,foodie,splurge|100|200|1|in|gen|The Walrus Room||Supper club||1|Cocktails and a proper sit-down dinner for a marked occasion.|Listed as expensive.
acquaviva|Winery dinner in Batavia|romantic,foodie,splurge|80|160|1|in|bat|Acquaviva Winery||Winery||1|Italian dinner and wine without leaving town.|Listed as expensive.
coopers|Wine tasting and dinner|foodie,romantic|60|130|1|in|stc|Cooper's Hawk||Wine tasting||1|A tasting flight first, then split two entrees.|
upnorth|Tasting room evening|foodie,calm,romantic|30|60|1|in|gen|Up North Wine Tasting Room||Wine tasting||1|Fireside-style sampling on a Geneva side street.|
hardware|Date dinner in downtown Aurora|foodie,romantic|60|120|1|in|aur|Hardware||Restaurant||1|A well-reviewed modern kitchen in downtown Aurora.|
emagine|Recliner movie night|cozy|24|60|1|in|bat|Emagine Batavia||Movie theater||1|Heated recliners and a very large screen. Pick the film with Movie Night first.|
bookshop|Bookshop date: pick for each other|creative,calm,cozy|20|40|1|in|gen|Harvey's Tales||Bookstore||1|Fifteen minutes, twenty dollars, one book each for the other person.|
market|Indoor winter market|foodie,calm|0|30|1|in|bat|Downtown Batavia|https://downtownbatavia.com/events/|Farmers' market|1,2,3,4,11,12|1|Saturday morning stroll among local vendors. Build a picnic from what you find.|
farmers|Summer farmers market|foodie,nature|0|30|1|out|gen|Downtown Geneva||Farmers' market|5,6,7,8,9,10|0|Coffee, produce and dinner ingredients for that night.|
geneva-stroll|Third Street dessert crawl|foodie,playful,romantic|15|35|1|out|gen|Third Street, Geneva||Geneva, Illinois||1|One sweet thing per stop, shared, then rank them.|
brewery|Brewery flight night|foodie,nightlife,cozy|20|45|1|in|bat|Batavia breweries||Microbrewery||0|Two flights, blind guesses, one winner to take home.|
coffee|Coffee and a question deck|cozy,calm,romantic|8|18|1|in|bat|Downtown Batavia||Coffeehouse||0|One hour, two drinks, questions you have not asked in a while.|
diner|Breakfast date|foodie,cozy|20|40|1|in|near|Local diner||Diner||0|Cheaper than dinner and nobody is tired yet.|
taco|Taco tour|foodie,playful|25|45|1|in|near|Three local spots||Taco||0|One taco each at three places. Keep a scorecard.|
icecream-test|Frozen custard showdown|foodie,playful|10|20|1|out|near|Two custard stands||Frozen custard|4,5,6,7,8,9,10|0|Same order at two stands. Declare a champion.|
chinatown|Chinatown food day in Chicago|foodie,adventure,culture|50|100|2|out|chi|Chinatown||Chinatown, Chicago||0|Dumplings, bakery run and a walk in the park by the river.|
artinstitute|Art Institute of Chicago|culture,romantic|60|100|2|in|chi|Art Institute of Chicago|https://www.artic.edu/|Art Institute of Chicago||0|Each picks one piece to take home, hypothetically.|
lpzoo|Lincoln Park Zoo|nature,playful|0|30|2|out|chi|Lincoln Park Zoo|https://www.lpzoo.org/|Lincoln Park Zoo||1|Free admission zoo and a lakefront walk.|Free; parking costs.
millennium|Millennium Park and lakefront|nature,culture,romantic|0|40|2|out|chi|Millennium Park||Cloud Gate|4,5,6,7,8,9,10|0|Train in, walk the lake, watch the fountain.|Train fare only.
architecture|Chicago architecture river cruise|culture,romantic,splurge|90|130|1|out|chi|Chicago River||Chicago River|4,5,6,7,8,9,10,11|0|The city from the water with a guide who knows every tower.|
cantigny|Cantigny Park gardens|nature,culture,calm|10|20|2|out|whe|Cantigny Park|https://cantigny.org/|Cantigny Park||0|Gardens, museums and long lawns in Wheaton.|Parking fee.
starved|Starved Rock hike|adventure,nature,active|0|40|3|out|utc|Starved Rock State Park||Starved Rock State Park||0|Canyons and waterfalls, striking in winter ice too.|Free entry; bring lunch.
dunes|Indiana Dunes day trip|adventure,nature|15|60|3|out|ind|Indiana Dunes||Indiana Dunes National Park|5,6,7,8,9,10|0|Climb a dune, swim, drive home sandy.|
lakegeneva|Lake Geneva shore path|romantic,nature,splurge|20|150|2|out|lg|Geneva Lake Shore Path||Geneva Lake|4,5,6,7,8,9,10|0|Walk past the lake mansions and stay for dinner.|
galena-night|Overnight in Galena|romantic,splurge,adventure|220|500|2|out|gal|Galena||Galena, Illinois||0|Main Street, a winery and one night away.|
anderson|Anderson Japanese Gardens|calm,romantic,nature|20|30|1|out|elg|Rockford||Anderson Japanese Gardens|5,6,7,8,9,10|0|Koi ponds and waterfalls worth the longer drive to Rockford.|
horse|Trail ride on horseback|adventure,nature,romantic|80|160|2|out|near|Local stable||Trail riding|4,5,6,7,8,9,10|0|An hour on the trail for two beginners.|
climbing|Rock climbing gym|active,adventure|40|70|3|in|near|Climbing gym||Climbing wall||0|Belay each other. Trust exercise included.|
axe|Axe throwing|thrill,playful,active|40|60|2|in|near|Axe throwing range||Axe throwing||0|Best of three, loser buys.|About $20 to $25 per person.
escape|Escape room|playful,thrill|55|80|2|in|near|Escape room||Escape room||0|Sixty minutes to find out who panics.|
range|Archery lesson|active,adventure|40|70|2|in|near|Archery range||Archery||0|Beginner lesson and a head-to-head.|
golf-sim|Golf simulator bay|playful,active|35|70|2|in|gen|Fairview Indoor Golf||Golf simulator||1|Play famous courses in January.|Estimate per hour.
topgolf|Topgolf|playful,nightlife,active|50|100|2|in|nap|Topgolf||Topgolf||1|Points golf with food, no skill needed.|
arcade|Arcade token duel|playful,nostalgic|20|40|2|in|near|Arcade bar||Amusement arcade||0|Equal tokens, most tickets wins.|
trampoline|Trampoline park|active,playful,thrill|35|55|3|in|nap|Urban Air||Trampoline park||1|Be nine for an hour.|
paint|Paint and sip class|creative,romantic|60|90|1|in|stc|Pinot's Palette||Painting||1|Paint each other. No refunds on feelings.|
signs|DIY wood sign workshop|creative,cozy|100|150|1|in|stc|Board and Brush||Woodworking||1|Build something for the house together.|
cooking|Couples cooking class|creative,foodie,romantic|120|200|2|in|nap|Cooking school||Cooking school||0|Learn one dish you will actually repeat.|
dance|Beginner swing or salsa lesson|active,romantic,creative|25|60|3|in|near|Dance studio||Swing (dance)||0|Step on each other with professional supervision.|
glass|Glassblowing workshop|creative,adventure|90|180|2|in|near|Glass studio||Glassblowing||0|Shape molten glass into an ornament or cup.|
massage|Couples massage|calm,romantic,splurge|150|250|1|in|gen|Hand and Stone|https://www.handandstone.com/|Massage||1|Side by side, zero conversation required.|
spa|Sauna and soak day|calm,splurge|100|250|1|in|chi|Bathhouse or spa||Sauna||0|Hot, cold, rest, repeat.|
library|Library event night|culture,calm|0|0|1|in|bat|Batavia Public Library|https://www.bataviapubliclibrary.org/|Public library||0|Free talks, films and concerts. Check the calendar.|Free.
gallery|Free gallery and public art walk|culture,calm,creative|0|10|2|out|bat|Downtown Batavia and Water Street Studios||Art gallery||0|Find three pieces and argue about them.|
fermilab|Bison spotting at Fermilab|nature,adventure,calm|0|0|1|out|bat|Fermilab|https://www.fnal.gov/|Fermilab||0|Drive or walk the prairie and look for the bison herd. Check visitor access rules and ID requirements first.|Free.
stars|Stargazing with blankets|romantic,calm,nature|0|10|1|out|near|A dark field or preserve||Amateur astronomy||0|Download a sky map and find one planet. Check park closing hours.|
picnic|Sunset picnic|romantic,nature|10|30|1|out|near|Your favorite park||Picnic|4,5,6,7,8,9,10|0|Grocery store feast and a blanket.|
geocache|Geocaching hunt|adventure,playful|0|0|2|out|near|Around town||Geocaching||0|A free treasure hunt that is hidden all over your own streets.|Free app.
photowalk|Photo walk challenge|creative,active|0|0|2|out|bat|Downtown Batavia||Street photography||0|Five prompts, thirty minutes, best shot wins.|
volunteer|Volunteer shift together|calm,culture|0|0|2|in|near|Local food pantry||Food bank||0|Sort food for two hours and get coffee after.|
nighthike|Guided forest preserve program|nature,adventure|0|20|2|out|near|Kane County Forest Preserve|https://kaneforest.com/|Hiking||0|Ranger-led hikes and seasonal programs.|
garage|Garage sale scavenger hunt|playful,adventure|5|20|2|out|near|Neighborhood||Garage sale|5,6,7,8,9|0|Five dollars each, find the best gift for the other.|
drivein|Drive-in movie|nostalgic,romantic,cozy|20|40|1|out|near|Drive-in theatre||Drive-in theater|5,6,7,8,9|0|Truck bed, blankets, double feature.|
pickleball|Pickleball match|active,playful|0|20|3|out|bat|Park courts|https://bataviaparks.org/|Pickleball|4,5,6,7,8,9,10|0|First to eleven, loser cooks.|
cubs|Minor league ballgame|playful,nightlife,nostalgic|24|70|1|out|gen|Kane County Cougars|https://kccougars.com/|Northwestern Medicine Field|5,6,7,8,9|0|Cheap seats, hot dogs, fireworks nights.|
wolves|Chicago Wolves hockey|thrill,nightlife|40|120|1|in|ros|Allstate Arena||Ice hockey|10,11,12,1,2,3,4|0|Loud, fast and easier on the wallet than the NHL.|
planet|Adler Planetarium|culture,romantic|40|80|1|in|chi|Adler Planetarium|https://www.adlerplanetarium.org/|Adler Planetarium||0|Dome show, then the best skyline view from the lakefront.|
medieval|Medieval Times dinner show|playful,nightlife,splurge|100|160|1|in|sch|Medieval Times|https://www.medievaltimes.com/|Medieval Times||0|Cheer for your knight and eat with your hands.|
cookoff|Mystery basket cook-off|creative,foodie,playful,cozy|15|35|2|in|home|Your kitchen||Cooking||0|Each buys three secret ingredients. Forty five minutes.|
pizza|Build your own pizza night|foodie,cozy|12|25|1|in|home|Your kitchen||Pizza||0|Two pies, one blind taste test.|
fort|Living room fort and film|cozy,playful,nostalgic|0|15|1|in|home|Your living room||Blanket fort||0|Sheets, lights, snacks. Use Movie Night to choose.|
tasting|At-home blind tasting|foodie,playful|15|30|1|in|home|Your table||Chocolate||0|Chocolate, cheese or soda. Score cards required.|
gamenight|Two-player game tournament|playful,cozy|0|25|1|in|home|Your table||Board game||0|Best of three different games, trophy improvised.|
puzzle|Puzzle and playlist night|calm,cozy|0|20|1|in|home|Your table||Jigsaw puzzle||0|Each queues ten songs while you work the edges.|
letters|Letters to open in a year|romantic,calm,creative|0|5|1|in|home|Your kitchen table||Letter (message)||0|Write, seal, set a reminder.|
dreamtrip|Plan a future trip over tapas|romantic,creative,foodie|15|40|1|in|home|Your kitchen||Tapas||0|Cook something from the place and map the first week.|
spanish|Language night|creative,playful,cozy|10|30|1|in|home|Your kitchen||Spanish cuisine||0|One hour, another language only, with snacks to match.|
homespa|Home spa night|calm,romantic|10|30|1|in|home|Your bathroom||Candle||0|Candles, masks and a foot soak for two.|
firepit|Backyard fire and s'mores|cozy,romantic|5|20|1|out|home|Your yard||S'more|4,5,6,7,8,9,10,11|0|Phones inside, marshmallows outside.|
`);
  window.CATALOG = list;
  window.VIBES = ['romantic','cozy','adventure','thrill','foodie','creative','active','nature','culture','nightlife','playful','calm','nostalgic','splurge'];
})();
