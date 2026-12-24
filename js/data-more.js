/* More ideas. Prices are estimates per couple in USD; all work from any town unless a city is named.
   id|title|vibes|low|high|energy|in/out|place key|venue or search words|url|photo article|months|verified|description|note */
(function () {
  var T = { home:[41.85,-88.31,'At home'], near:[41.85,-88.31,'Near you'], chi:[41.88,-87.63,'Chicago'], brk:[41.83,-87.83,'Brookfield'], glen:[42.15,-87.79,'Glencoe'],
    mil:[43.04,-87.91,'Milwaukee, WI'], dells:[43.63,-89.77,'Wisconsin Dells'], grn:[42.37,-88.0,'Gurnee'] };
  function add(rows) {
    rows.trim().split('\n').forEach(function (r) {
      var f = r.split('|'), t = T[f[7]];
      window.CATALOG.push({ id:f[0], title:f[1], vibes:f[2].split(','), low:+f[3], high:+f[4], energy:+f[5], setting:f[6], town:t[2], lat:t[0], lon:t[1],
        atHome:f[7]==='home', anywhere:f[7]==='near'||f[7]==='home', venue:f[8], url:f[9], wiki:f[10], months:f[11]?f[11].split(',').map(Number):null,
        verified:false, desc:f[13], note:f[14]||'', source:'idea' });
    });
  }
  add(`
h-sushi|Roll your own sushi night|foodie,creative,playful|20|45|2|in|home|Your kitchen||Sushi||0|Rice, nori and whatever you like. Ugly rolls still count.
h-ramen|Homemade ramen bar|foodie,cozy|15|35|1|in|home|Your kitchen||Ramen||0|Build two bowls with every topping you can find.
h-fondue|Fondue for two|foodie,romantic,cozy|20|45|1|in|home|Your table||Fondue||0|Cheese first, chocolate after, no double dipping.
h-pasta|Fresh pasta from scratch|foodie,creative,romantic|8|20|2|in|home|Your kitchen||Pasta||0|Flour, eggs, a rolling pin and a long playlist.
h-dumpling|Dumpling folding night|foodie,creative|15|30|2|in|home|Your kitchen||Jiaozi||0|Fold fifty. Freeze what you do not eat.
h-tacos|Taco bar for two|foodie,playful,cozy|15|35|1|in|home|Your kitchen||Taco||0|Three fillings, homemade salsa, one winner.
h-paella|Cook a paella together|foodie,creative|25|50|2|in|home|Your kitchen||Paella||0|A Spain night at home: saffron, rice and patience.
h-pancake|Breakfast for dinner|foodie,cozy,nostalgic|8|20|1|in|home|Your kitchen||Pancake||0|Pancake art contest in pajamas.
h-churros|Churros and chocolate|foodie,cozy,playful|8|18|2|in|home|Your kitchen||Churro||0|Fry, sugar, dunk.
h-affogato|Affogato tasting bar|foodie,calm,romantic|10|25|1|in|home|Your kitchen||Affogato||0|Two scoops, hot espresso, three toppings to test.
h-brownie|Bake-off night|foodie,playful,creative|10|30|2|in|home|Your kitchen||Chocolate brownie||0|Same dessert, two bakers, blind judging.
h-board|Build a charcuterie board|foodie,romantic,cozy|20|50|1|in|home|Your table||Charcuterie||0|Make it beautiful, then ruin it together.
h-mocktail|Signature drink lab|foodie,creative,playful|12|30|1|in|home|Your kitchen||Non-alcoholic drink||0|Each invents a drink named after the other.
h-popcorn|Gourmet popcorn and a double feature|cozy,playful|5|18|1|in|home|Your sofa||Popcorn||0|Each picks one film the other has never seen.
h-candle|Candlelit dinner at home|romantic,foodie,cozy|20|60|1|in|home|Your table||Candlelight dinner||0|Real plates, dressed up, phones in a drawer.
h-slow|Slow dance in the living room|romantic,calm|0|0|1|in|home|Your living room||Slow dance||0|Five songs each. No watching yourselves.
h-karaoke|Living room karaoke|playful,nightlife|0|10|2|in|home|Your living room||Karaoke||0|Score each other generously, then honestly.
h-vision|Vision board for next year|creative,calm,romantic|5|25|1|in|home|Your table||Collage||0|Cut, glue and talk about what you want.
h-scrap|Photo scrapbook night|creative,nostalgic,romantic|10|30|1|in|home|Your table||Scrapbooking||0|Print twenty photos and write what really happened.
h-time|Make a time capsule|nostalgic,romantic,creative|0|20|1|in|home|Your home||Time capsule||0|Pick a date to open it together.
h-mug|Paint each other portraits|creative,playful|15|35|1|in|home|Your table||Portrait painting||0|Timer on, thirty minutes, frame the results.
h-lego|Race two building sets|playful,nostalgic,calm|20|60|1|in|home|Your table||Lego||0|Same size set, side by side.
h-chess|Chess and takeout|playful,calm|0|35|1|in|home|Your table||Chess||0|Best of three. Loser does the dishes.
h-cards|Card game marathon|playful,cozy,nostalgic|0|10|1|in|home|Your table||Card game||0|Learn one new two-player game.
h-video|Co-op video game night|playful,cozy|0|30|1|in|home|Your sofa||Cooperative video game||0|One story, two controllers.
h-murder|Murder mystery for two|playful,creative,thrill|15|35|1|in|home|Your table||Murder mystery game||0|A boxed or printable case to crack before dessert.
h-campin|Indoor camping|cozy,playful,nostalgic|0|25|1|in|home|Your living room||Tent||0|Tent, lanterns, stories and canned chili.
h-magic|Learn a magic trick each|playful,creative|0|15|1|in|home|Your table||Magic (illusion)||0|Practice for thirty minutes, then perform.
h-origami|Origami challenge|calm,creative|0|10|1|in|home|Your table||Origami||0|Start with a crane, end with something absurd.
h-yoga|Partner yoga at home|active,calm,romantic|0|0|2|in|home|Your living room||Acroyoga||0|Follow a video and try not to laugh.
h-dancevid|Follow-along dance class|active,playful|0|0|3|in|home|Your living room||Salsa (dance)||0|Pick a style neither of you knows.
h-garden|Start a windowsill herb garden|creative,calm,nature|15|40|1|in|home|Your window||Herb||0|Basil, mint and a shared responsibility.
h-tea|Tea tasting ceremony|calm,romantic|10|30|1|in|home|Your table||Tea ceremony||0|Three teas, quiet conversation.
h-questions|36 questions night|romantic,calm,cozy|0|10|1|in|home|Your sofa||Conversation||0|Take turns answering and see where it goes.
h-budget|Dream house tour online|creative,playful|0|0|1|in|home|Your sofa||House||0|Pick a fantasy budget and each choose a home.
h-firstdate|Recreate your first date|romantic,nostalgic|20|80|1|in|home|Wherever it started||Dating||0|Same food, same music, better stories.
h-podcast|Record your story|nostalgic,creative,romantic|0|0|1|in|home|Your home||Podcast||0|Interview each other about how you met.
h-stargaze|Backyard telescope or sky app night|romantic,nature,calm|0|10|1|out|home|Your yard||Stargazing||0|Find three constellations and name a new one.
h-waterfight|Backyard water fight|playful,active,nostalgic|5|20|3|out|home|Your yard||Water gun|6,7,8|0|No mercy until the lemonade break.
h-movieyard|Backyard movie under the lights|romantic,cozy|10|60|1|out|home|Your yard||Outdoor cinema|5,6,7,8,9|0|A sheet, a projector and blankets.
h-snow|Build a snow couple|playful,nostalgic|0|5|2|out|home|Your yard||Snowman|12,1,2|0|Matching scarves required.
h-pumpkin|Pumpkin carving contest|creative,playful,cozy|10|30|2|in|home|Your table||Jack-o'-lantern|10|0|Light both and let the neighbours vote.
h-ginger|Gingerbread house showdown|creative,playful,cozy|12|30|1|in|home|Your table||Gingerbread house|11,12|0|One kit each, structural integrity counts.
h-cocoa|Hot cocoa and holiday light drive|cozy,romantic,nostalgic|8|20|1|out|near|Holiday light displays||Christmas lights|11,12,1|0|Fill a thermos and rank the best houses.
n-ramen|Ramen shop dinner|foodie,cozy|30|60|1|in|near|Ramen restaurant||Ramen||0|Slurping is encouraged.
n-sushi|Sushi counter date|foodie,romantic|60|140|1|in|near|Sushi restaurant||Sushi||0|Sit at the bar and let the chef choose.
n-pizza|Find the best pizza in town|foodie,playful|25|55|1|in|near|Pizza restaurant||Pizza||0|Order the same plain pie at your next spot and keep a ranking.
n-bbq|Barbecue feast|foodie|35|70|1|in|near|Barbecue restaurant||Barbecue||0|Share a platter and argue about sauce.
n-burger|Burger and shake stop|foodie,nostalgic|20|40|1|in|near|Burger diner||Hamburger||0|Two straws optional.
n-tapas|Tapas and small plates|foodie,romantic|50|100|1|in|near|Tapas restaurant||Tapas||0|Order one plate at a time and stretch the night.
n-dimsum|Dim sum brunch|foodie,adventure,culture|30|60|1|in|near|Dim sum||Dim sum||0|Point at things you cannot name.
n-hotpot|Hot pot or Korean barbecue|foodie,playful,adventure|50|90|2|in|near|Korean BBQ or hot pot||Hot pot||0|Cook at the table.
n-newcuisine|Try a cuisine neither of you has had|foodie,adventure,culture|30|70|1|in|near|Ethiopian Peruvian Georgian restaurant||Ethiopian cuisine||0|Ask your server to order for you.
n-steak|Steakhouse night|foodie,splurge,romantic|100|220|1|in|near|Steakhouse||Steak||0|Dress up and split the dessert.
n-rooftop|Rooftop or view dinner|romantic,splurge,foodie|80|180|1|out|near|Rooftop restaurant||Rooftop bar|5,6,7,8,9,10|0|Book for half an hour before sunset.
n-tasting|Chef tasting menu|splurge,foodie,romantic|180|350|1|in|near|Tasting menu restaurant||Fine dining||0|The once a year dinner. Reserve ahead.
n-bakery|Bakery morning|foodie,calm,cozy|10|25|1|in|near|Bakery||Bakery||0|Buy three pastries, split every one.
n-donut|Donut shop crawl|foodie,playful|12|28|1|out|near|Donut shop||Doughnut||0|Rate glaze, dough and coffee.
n-dessert|Dessert-only dinner|foodie,playful,romantic|20|45|1|in|near|Dessert cafe||Dessert||0|Skip the main course on purpose.
n-gelato|Gelato walk|foodie,romantic,calm|10|20|1|out|near|Gelato shop||Gelato||0|One scoop, one long loop.
n-choc|Chocolate shop tasting|foodie,romantic|20|45|1|in|near|Chocolatier||Chocolate truffle||0|Pick a box for each other.
n-cheese|Cheese shop picnic|foodie,nature|25|50|1|out|near|Cheese shop||Cheese|4,5,6,7,8,9,10|0|Let the cheesemonger build your lunch.
n-foodtruck|Food truck night|foodie,playful,nightlife|20|45|1|out|near|Food trucks||Food truck|5,6,7,8,9,10|0|One item per truck, share everything.
n-nightmarket|Night market or street fair|foodie,culture,nightlife|10|50|2|out|near|Night market street fair||Night market|5,6,7,8,9,10|0|Wander, snack, buy one odd thing.
n-orchard|Apple orchard picking|nature,nostalgic,romantic|20|50|2|out|near|Apple orchard||Orchard|8,9,10|0|Pick, then cider and donuts.
n-berry|Pick your own berries|nature,calm,foodie|10|30|2|out|near|U-pick berry farm||Pick-your-own farm|6,7,8|0|Eat a few, bake the rest.
n-pumpkinfarm|Pumpkin patch and corn maze|playful,nostalgic,nature|20|50|2|out|near|Pumpkin patch corn maze||Corn maze|9,10|0|Get lost on purpose.
n-sunflower|Flower field walk|romantic,nature|10|30|1|out|near|Sunflower or lavender farm||Common sunflower|6,7,8,9|0|Bring the good camera.
n-treefarm|Cut a Christmas tree|nostalgic,cozy,nature|40|120|2|out|near|Christmas tree farm||Christmas tree farm|11,12|0|Saw, haul, cocoa.
n-winery|Vineyard afternoon|romantic,foodie,splurge|40|100|1|out|near|Winery vineyard||Vineyard||0|A flight on the patio and a slow drive home.
n-distill|Distillery or cidery tour|foodie,culture|30|70|1|in|near|Distillery cidery tour||Distillery||0|Learn how it is made, taste the result.
n-hike|Sunrise hike|nature,active,adventure|0|20|3|out|near|Scenic trail||Hiking|3,4,5,6,7,8,9,10,11|0|Coffee in a thermos and first light.
n-waterfall|Waterfall or canyon chase|nature,adventure|0|30|3|out|near|Waterfall trail||Waterfall||0|Pick the nearest one and go.
n-botanic|Botanical garden stroll|nature,romantic,calm|10|40|1|out|near|Botanical garden||Botanical garden||0|Each picks a favourite plant.
n-conservatory|Warm up in a conservatory|nature,calm,romantic|0|30|1|in|near|Conservatory greenhouse||Conservatory (greenhouse)||0|Tropical air in the middle of winter.
n-butterfly|Butterfly house|nature,romantic,calm|20|40|1|in|near|Butterfly house||Butterfly house||0|Stand very still.
n-lighthouse|Drive to a lighthouse or overlook|nature,romantic,adventure|0|30|1|out|near|Scenic overlook||Lighthouse||0|Road snacks and a playlist.
n-scenic|Sunset scenic drive|romantic,calm,cozy|10|30|1|out|near|Scenic drive||Scenic route||0|Take only roads you have never taken.
n-train|Ride a heritage railway|nostalgic,romantic,culture|30|100|1|in|near|Scenic train ride||Heritage railway||0|Slow train, window seats.
n-camp|One night camping|adventure,nature,romantic|30|80|3|out|near|Campground||Camping|5,6,7,8,9,10|0|Fire, stars and questionable pancakes.
n-beach|Beach day|nature,playful,calm|0|30|2|out|near|Beach||Beach|6,7,8,9|0|Towels, a paperback each, fries after.
n-sup|Stand-up paddleboarding|active,adventure,nature|30|70|3|out|near|Paddleboard rental||Standup paddleboarding|5,6,7,8,9|0|Fall in at least once.
n-raft|River tubing or rafting|adventure,playful,nature|30|120|3|out|near|River tubing rafting||Rafting|6,7,8,9|0|Float, splash, dry off over lunch.
n-zip|Zip line course|thrill,adventure,active|80|180|3|out|near|Zip line||Zip line|4,5,6,7,8,9,10|0|Hold hands on the platform, not the line.
n-park|Amusement park day|thrill,playful,nostalgic|100|220|3|out|near|Amusement park||Roller coaster|5,6,7,8,9,10|0|Front row at least once.
n-waterpark|Indoor water park|playful,thrill,active|60|160|3|in|near|Indoor water park||Water park||0|Summer in any season.
n-ski|Ski or snowboard day|adventure,active,thrill|80|240|3|out|near|Ski hill||Skiing|12,1,2,3|0|Beginner hill and a fireside lunch.
n-tube|Snow tubing|playful,thrill,nostalgic|30|60|2|out|near|Snow tubing hill||Snow tubing|12,1,2|0|All of the speed, none of the lessons.
n-snowshoe|Snowshoe walk|nature,active,calm|0|40|3|out|near|Snowshoe rental trail||Snowshoe running|12,1,2|0|Quiet woods and loud crunching.
n-icerink|Indoor ice skating|playful,romantic,active|20|40|2|in|near|Ice skating rink||Figure skating||0|Hold the wall together.
n-kart|Indoor electric karting|thrill,playful|50|90|2|in|near|Indoor go kart||Kart racing||0|Two races, one grudge.
n-laser|Laser tag|playful,active,nostalgic|20|50|3|in|near|Laser tag||Laser tag||0|Team up against the birthday parties.
n-paintball|Paintball or airsoft|thrill,adventure,active|60|120|3|out|near|Paintball field||Paintball|4,5,6,7,8,9,10|0|Same team, probably.
n-rage|Smash room|thrill,playful|50|90|2|in|near|Rage room||Rage room||0|Safety goggles and old printers.
n-vr|Virtual reality session|playful,thrill,adventure|40|90|2|in|near|Virtual reality arcade||Virtual reality||0|Fight zombies side by side.
n-shooting|Target range lesson|thrill,adventure|50|110|2|in|near|Shooting range lesson||Shooting range||0|Beginner instruction with a certified coach.
n-surf|Indoor surfing|thrill,active,adventure|60|120|3|in|near|Indoor surfing||FlowRider||0|Wipeouts guaranteed.
n-scuba|Intro scuba lesson|adventure,thrill|100|220|2|in|near|Discover scuba dive shop||Scuba diving||0|Breathe underwater in a pool first.
n-flight|Discovery flight lesson|adventure,thrill,splurge|200|350|2|out|near|Discovery flight school||Flight training|4,5,6,7,8,9,10|0|Take the controls of a small plane with an instructor.
n-heli|Helicopter tour|adventure,romantic,splurge|200|450|1|out|near|Helicopter tour||Helicopter||0|See your city from above.
n-exotic|Drive a supercar on a track|thrill,splurge|200|500|2|out|near|Supercar driving experience||Race track|5,6,7,8,9,10|0|A few laps each.
n-boat|Rent a pontoon|calm,nature,romantic|120|350|1|out|near|Pontoon boat rental||Pontoon (boat)|5,6,7,8,9|0|Anchor somewhere quiet.
n-sail|Sunset sail|romantic,splurge,nature|100|250|1|out|near|Sunset sail charter||Sailing|5,6,7,8,9|0|Let someone else handle the ropes.
n-fish|Go fishing|calm,nature|15|60|1|out|near|Fishing pier tackle shop||Recreational fishing|4,5,6,7,8,9,10|0|Check licence rules first.
n-birding|Bird watching walk|calm,nature|0|0|2|out|near|Nature preserve||Birdwatching||0|Borrow binoculars and count species.
n-bike|Rent bikes and explore|active,adventure,nature|20|60|3|out|near|Bike rental||Bicycle touring|4,5,6,7,8,9,10|0|Pick a destination with lunch at the end.
n-discgolf|Disc golf round|active,playful,nature|0|20|2|out|near|Disc golf course||Disc golf|3,4,5,6,7,8,9,10,11|0|Cheap, outdoors and humbling.
n-tennis|Tennis or badminton match|active,playful|0|30|3|out|near|Tennis court||Tennis|4,5,6,7,8,9,10|0|Rally first, keep score later.
n-bocce|Bocce or shuffleboard bar|playful,nostalgic,nightlife|20|50|1|in|near|Shuffleboard bocce bar||Bocce||0|Old game, new rivalry.
n-darts|Darts and pool night|playful,nightlife|15|40|1|in|near|Billiards bar||Billiards||0|Winner picks the jukebox.
n-curl|Try curling|adventure,playful,active|40|70|2|in|near|Curling club learn to curl||Curling|10,11,12,1,2,3|0|Sweeping is the romantic part.
n-fence|Fencing intro class|active,adventure,creative|40|80|3|in|near|Fencing club||Fencing||0|A polite duel.
n-boulder|Bouldering session|active,adventure|30|55|3|in|near|Bouldering gym||Bouldering||0|Short walls, big cheering.
n-aerial|Aerial silks class|active,creative,thrill|50|90|3|in|near|Aerial silks class||Aerial silk||0|Gravity wins at first.
n-hotyoga|Couples yoga class|calm,active,romantic|30|60|2|in|near|Yoga studio||Yoga||0|Breathe in sync, more or less.
n-float|Float tank|calm,splurge|100|180|1|in|near|Float spa||Isolation tank||0|An hour of silence, then compare thoughts.
n-hotspring|Thermal spa or hot tub rental|calm,romantic,splurge|60|220|1|in|near|Nordic spa hot tub||Hot spring||0|Steam, robes and no schedule.
n-candlemake|Candle making|creative,romantic,cozy|50|100|1|in|near|Candle making studio||Candle making||0|Blend a scent for each other.
n-perfume|Blend a fragrance|creative,romantic,splurge|80|180|1|in|near|Perfume making workshop||Perfume||0|Name it after your town.
n-ring|Forge matching rings|creative,romantic,splurge|100|250|2|in|near|Ring making workshop||Silversmith||0|Hammer out something you will actually wear.
n-forge|Blacksmithing class|creative,adventure,thrill|120|300|3|in|near|Blacksmith class||Blacksmith||0|Hot steel, big hammer.
n-leather|Leatherwork class|creative,calm|60|140|1|in|near|Leather workshop||Leather crafting||0|Make a wallet for each other.
n-flower|Flower arranging class|creative,romantic|70|140|1|in|near|Floral design class||Floristry||0|Take your bouquet home.
n-potterypaint|Paint your own pottery|creative,calm|40|80|1|in|near|Paint your own pottery||Ceramic art||0|Swap the finished mugs as gifts.
n-mosaic|Mosaic or stained glass class|creative,calm|60|130|1|in|near|Stained glass class||Stained glass||0|Piece by piece.
n-improv|Improv class|playful,creative,thrill|30|60|2|in|near|Improv theater class||Improvisational theatre||0|Say yes to each other.
n-music|Learn an instrument for an hour|creative,calm|40|100|1|in|near|Music lesson studio||Ukulele||0|One song by the end.
n-photo|Vintage photo booth hunt|nostalgic,playful|10|25|1|in|near|Photo booth||Photo booth||0|Keep one strip each.
n-thrift|Thrift store outfit challenge|playful,creative,nostalgic|10|40|2|in|near|Thrift store||Thrift store||0|Dress each other for under ten dollars, then wear it to dinner.
n-record|Record store digging|nostalgic,culture,calm|15|50|1|in|near|Record store||Record shop||0|Buy an album on the cover alone.
n-antique|Antique mall wander|nostalgic,calm,culture|0|40|1|in|near|Antique mall||Antique||0|Find the strangest object under five dollars.
n-flea|Flea market morning|playful,nostalgic,foodie|0|40|2|out|near|Flea market||Flea market|4,5,6,7,8,9,10|0|Haggle for something for the house.
n-craftfair|Craft fair or art festival|culture,creative|0|40|2|out|near|Art fair craft show||Arts festival||0|Meet the makers.
n-plants|Plant shop date|calm,creative,nature|20|60|1|in|near|Plant nursery||Nursery (horticulture)||0|Adopt one and name it together.
n-museum|Small museum hop|culture,calm|0|40|2|in|near|Museum||Museum||0|The odder the museum the better.
n-history|Historic house tour|culture,nostalgic|10|35|1|in|near|Historic house museum||Historic house museum||0|Guess who slept where.
n-murals|Mural hunt|culture,creative,active|0|0|2|out|near|Street art murals||Mural||0|Photograph five, pose with the best.
n-ghost|Ghost tour|thrill,culture,nightlife|30|60|2|out|near|Ghost tour||Ghost walk|4,5,6,7,8,9,10,11|0|History with goosebumps.
n-haunt|Haunted house|thrill,playful|30|80|2|in|near|Haunted house attraction||Haunted attraction (simulated)|9,10|0|Decide who goes first before the line.
n-foodtour|Guided walking food tour|foodie,culture,adventure|100|180|2|out|near|Walking food tour||Street food|4,5,6,7,8,9,10|0|A new neighbourhood, one bite at a time.
n-observatory|Observatory public night|culture,romantic,nature|0|20|1|out|near|Observatory public viewing||Observatory||0|See Saturn through a real telescope.
n-planetarium|Planetarium dome show|culture,romantic,calm|20|50|1|in|near|Planetarium||Planetarium||0|Recline under a fake sky.
n-aquarium|Aquarium afternoon|nature,romantic,calm|40|100|1|in|near|Aquarium||Public aquarium||0|Find the fish that looks like your partner.
n-zoo|Zoo day|nature,playful|0|60|2|out|near|Zoo||Zoo||0|Each plans half the route.
n-catcafe|Cat cafe|cozy,playful,calm|20|40|1|in|near|Cat cafe||Cat café||0|Coffee with supervisors.
n-shelter|Walk shelter dogs|calm,active,nature|0|0|2|out|near|Animal shelter volunteer||Animal shelter||0|Call first about volunteer rules.
n-alpaca|Meet alpacas or goats on a farm|playful,nature,nostalgic|20|60|1|out|near|Alpaca farm tour||Alpaca||0|Very soft, occasionally rude.
n-boardcafe|Board game cafe|playful,cozy|15|40|1|in|near|Board game cafe||Board game café||0|Try the one with the longest rules.
n-jazz|Jazz club|nightlife,romantic,culture|30|100|1|in|near|Jazz club||Jazz club||0|Sit close and order slowly.
n-symphony|Symphony or opera|culture,splurge,romantic|60|200|1|in|near|Symphony opera house||Orchestra||0|Look for rush or student seats.
n-theatre|Community theatre night|culture,nightlife|24|70|1|in|near|Community theatre||Community theatre||0|Local talent, small price.
n-broadway|Big touring musical|culture,splurge,nightlife|120|300|1|in|near|Broadway tour theatre||Musical theatre||0|Dress up and hum it home.
n-concert|Catch a live band|nightlife,culture|20|120|2|in|near|Live music venue||Concert||0|Pick a band you have never heard.
n-karaokebar|Karaoke private room|nightlife,playful|30|80|2|in|near|Private karaoke room||Karaoke box||0|A duet is mandatory.
n-silent|Silent disco or dance night|nightlife,active,playful|20|60|3|in|near|Dance night||Silent disco||0|Three channels, one dance floor.
n-ballgame|Catch a local game|playful,nightlife,nostalgic|20|100|1|out|near|Baseball stadium||Baseball park|4,5,6,7,8,9|0|Peanuts and a friendly prediction.
n-highschool|Friday night high school game|nostalgic,cozy|0|20|1|out|near|High school stadium||High school football|8,9,10,11|0|Cheap cocoa and marching bands.
n-derby|Roller derby bout|thrill,nightlife,playful|20|40|1|in|near|Roller derby||Roller derby||0|Pick a team at the door.
n-race|Short track race night|thrill,nostalgic|20|50|1|out|near|Speedway race track||Short track motor racing|5,6,7,8,9|0|Loud, dusty and great.
n-hotel|Staycation hotel night|romantic,splurge,calm|140|350|1|in|near|Boutique hotel||Boutique hotel||0|Robes, room service, late checkout.
n-cabin|Cabin weekend|romantic,splurge,nature,cozy|200|600|1|out|near|Cabin rental||Log cabin||0|No plans beyond a fire.
n-treehouse|Sleep in a treehouse|romantic,adventure,splurge|180|400|1|out|near|Treehouse rental||Tree house||0|Book months ahead.
n-resto5k|Sign up for a fun run|active,playful|40|80|3|out|near|Fun run 5k||5K run||0|Train a little, brunch a lot.
n-class5|Take a language class together|culture,creative|0|60|1|in|near|Community language class||Language education||0|Practice over dinner after.
n-giving|Do five kind things|calm,playful,creative|5|30|2|out|near|Around town||Random act of kindness||0|Split the list and compare reactions.
c-shedd|Shedd Aquarium|nature,culture,romantic|60|110|2|in|chi|Shedd Aquarium|https://www.sheddaquarium.org/|Shedd Aquarium||0|Belugas, reefs and a lakefront view.
c-field|Field Museum|culture,playful|55|90|2|in|chi|Field Museum|https://www.fieldmuseum.org/|Field Museum of Natural History||0|Dinosaurs first, gems after.
c-msi|Griffin Museum of Science and Industry|culture,playful|55|90|2|in|chi|Museum of Science and Industry|https://www.msichicago.org/|Museum of Science and Industry (Chicago)||0|Be curious like you are ten.
c-garfield|Garfield Park Conservatory|nature,calm,romantic|0|20|1|in|chi|Garfield Park Conservatory|https://garfieldconservatory.org/|Garfield Park Conservatory||0|A rainforest in January.
c-navy|Navy Pier wheel and fireworks|romantic,playful|40|90|1|out|chi|Navy Pier|https://navypier.org/|Navy Pier||0|Ride the wheel near sunset.
c-sky|Skydeck at Willis Tower|thrill,romantic|60|90|1|in|chi|Skydeck Chicago|https://theskydeck.com/|Willis Tower||0|Step out onto the glass together.
c-second|The Second City|nightlife,playful,culture|60|140|1|in|chi|The Second City|https://www.secondcity.com/|The Second City||0|Sketch comedy where many stars started.
c-greenmill|Green Mill jazz lounge|nightlife,romantic,nostalgic|20|70|1|in|chi|Green Mill|https://greenmilljazz.com/|Green Mill Cocktail Lounge||0|Old booths, late sets.
c-brookfield|Brookfield Zoo|nature,playful|50|90|2|out|brk|Brookfield Zoo|https://www.brookfieldzoo.org/|Brookfield Zoo||0|A full day of wandering.
c-botanic|Chicago Botanic Garden|nature,romantic,calm|0|50|2|out|glen|Chicago Botanic Garden|https://www.chicagobotanic.org/|Chicago Botanic Garden||0|Island gardens and long paths.
c-mam|Milwaukee Art Museum|culture,romantic|40|60|1|in|mil|Milwaukee Art Museum|https://mam.org/|Milwaukee Art Museum||0|Time it for the wings opening or closing.
c-sixflags|Six Flags Great America|thrill,playful|100|220|3|out|grn|Six Flags Great America|https://www.sixflags.com/greatamerica|Six Flags Great America|5,6,7,8,9,10|0|Coasters until your voices go.
c-dells|Wisconsin Dells getaway|adventure,playful,splurge|150|450|2|out|dells|Wisconsin Dells||Wisconsin Dells, Wisconsin||0|Boat tours, water parks and supper clubs.
`);
})();
