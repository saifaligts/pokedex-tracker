// Historical species-level routes. See README for sources and limitations.
const Acquisition = (() => {
  const lookup = typeof module !== 'undefined' ? require('./species') : species;
  const releases = typeof module !== 'undefined' ? require('./releases') : Releases;
  // Target ID -> source species. Different forms can have different requirements.
  const parents = {
    1000:999,
    2:1,3:2,5:4,6:5,8:7,9:8,11:10,12:11,14:13,15:14,
    17:16,18:17,20:19,22:21,24:23,25:172,26:25,28:27,30:29,31:30,
    33:32,34:33,35:173,36:35,38:37,39:174,40:39,42:41,44:43,45:44,
    47:46,49:48,51:50,53:52,55:54,57:56,59:58,61:60,62:61,64:63,
    65:64,67:66,68:67,70:69,71:70,73:72,75:74,76:75,78:77,80:79,
    82:81,85:84,87:86,89:88,91:90,93:92,94:93,97:96,99:98,101:100,
    103:102,105:104,106:236,107:236,110:109,112:111,113:440,117:116,119:118,121:120,
    122:439,124:238,125:239,126:240,130:129,134:133,135:133,136:133,139:138,141:140,
    143:446,148:147,149:148,153:152,154:153,156:155,157:156,159:158,160:159,162:161,
    164:163,166:165,168:167,169:42,171:170,176:175,178:177,180:179,181:180,182:44,
    183:298,184:183,185:438,186:61,188:187,189:188,192:191,195:194,196:133,197:133,
    199:79,202:360,205:204,208:95,210:209,212:123,217:216,219:218,221:220,224:223,
    226:458,229:228,230:117,232:231,233:137,237:236,242:113,247:246,248:247,253:252,
    254:253,256:255,257:256,259:258,260:259,262:261,264:263,266:265,267:266,268:265,
    269:268,271:270,272:271,274:273,275:274,277:276,279:278,281:280,282:281,284:283,
    286:285,288:287,289:288,291:290,294:293,295:294,297:296,301:300,305:304,306:305,
    308:307,310:309,315:406,317:316,319:318,321:320,323:322,326:325,329:328,330:329,
    332:331,334:333,340:339,342:341,344:343,346:345,348:347,350:349,354:353,356:355,
    358:433,362:361,364:363,365:364,367:366,368:366,372:371,373:372,375:374,376:375,
    388:387,389:388,391:390,392:391,394:393,395:394,397:396,398:397,400:399,402:401,
    404:403,405:404,407:315,409:408,411:410,413:412,414:412,416:415,419:418,421:420,
    423:422,424:190,426:425,428:427,429:200,430:198,432:431,435:434,437:436,444:443,
    445:444,448:447,450:449,452:451,454:453,457:456,460:459,461:215,462:82,463:108,
    464:112,465:114,466:125,467:126,468:176,469:193,470:133,471:133,472:207,473:221,
    474:233,475:281,476:299,477:356,478:361,496:495,497:496,499:498,500:499,502:501,
    503:502,505:504,507:506,508:507,510:509,512:511,514:513,516:515,518:517,520:519,
    521:520,523:522,525:524,526:525,528:527,530:529,533:532,534:533,536:535,537:536,
    541:540,542:541,544:543,545:544,547:546,549:548,552:551,553:552,555:554,558:557,
    560:559,563:562,565:564,567:566,569:568,571:570,573:572,575:574,576:575,578:577,
    579:578,581:580,583:582,584:583,586:585,589:588,591:590,593:592,596:595,598:597,
    600:599,601:600,603:602,604:603,606:605,608:607,609:608,611:610,612:611,614:613,
    617:616,620:619,623:622,625:624,628:627,630:629,634:633,635:634,637:636,651:650,
    652:651,654:653,655:654,657:656,658:657,660:659,662:661,663:662,665:664,666:665,
    668:667,670:669,671:670,673:672,675:674,678:677,680:679,681:680,683:682,685:684,
    687:686,689:688,691:690,693:692,695:694,697:696,699:698,700:133,705:704,706:705,
    709:708,711:710,713:712,715:714,723:722,724:723,726:725,727:726,729:728,730:729,
    732:731,733:732,735:734,737:736,738:737,740:739,743:742,745:744,748:747,750:749,
    752:751,754:753,756:755,758:757,760:759,762:761,763:762,768:767,770:769,773:772,
    783:782,784:783,790:789,791:790,792:790,804:803,809:808,811:810,812:811,814:813,
    815:814,817:816,818:817,820:819,822:821,823:822,825:824,826:825,828:827,830:829,
    832:831,834:833,836:835,838:837,839:838,841:840,842:840,844:843,847:846,849:848,
    851:850,853:852,855:854,857:856,858:857,860:859,861:860,862:264,863:52,864:222,
    865:83,866:122,867:562,869:868,873:872,879:878,886:885,887:886,892:891,901:217,
    903:215,904:211,907:906,908:907,910:909,911:910,913:912,914:913,916:915,918:917,
    920:919,922:921,923:922,925:924,927:926,929:928,930:929,933:932,934:933,936:935,
    937:935,939:938,941:940,943:942,945:944,947:946,949:948,952:951,954:953,956:955,
    958:957,959:958,961:960,964:963,966:965,970:969,972:971,975:974,979:57,980:194,
    982:206,983:625,997:996,998:997,1011:840,1013:1012,1019:1011
  };
  const forms = {
    862:'Galarian',863:'Galarian',864:'Galarian',865:'Galarian',866:'Galarian',
    867:'Galarian',903:'Hisuian',904:'Hisuian',980:'Paldean'
  };
  const locations = {
    83:'Kanto form in Japan, South Korea, Taiwan and Hong Kong',
    115:'Australia',122:'Kanto form in Europe',128:'Kanto form in North America',
    214:'Latin America and parts of Florida and Texas',222:'Tropical coasts (Johto form)',
    313:'Europe, Asia and Australia',314:'Americas and Africa',324:'South and Southeast Asia',
    335:'Europe, Asia and Australia',336:'Americas and Africa',
    337:'Western Hemisphere',338:'Eastern Hemisphere',
    357:'Africa and parts of the Mediterranean',369:'New Zealand and nearby Pacific islands',
    417:'Far north including Alaska and northern Canada',441:'Southern Hemisphere',
    455:'Southeastern US',439:'European eggs',
    480:'Asia-Pacific',481:'Europe, Middle East, Africa and India',482:'Americas and Greenland',
    511:'Asia-Pacific',513:'Europe, Middle East, Africa and India',515:'Americas and Greenland',
    538:'Americas and Africa',539:'Europe, Asia and Australia',
    556:'Southern US, Latin America and Caribbean',561:'Egypt and Greece',
    626:'Greater New York area',631:'Europe, Asia and Australia',632:'Americas and Africa',
    701:'Mexico and nearby border areas',707:'France and nearby areas',764:'Hawaii',
    794:'Americas',795:'Europe, Middle East, Africa and India',796:'Asia-Pacific',
    797:'Southern Hemisphere',798:'Northern Hemisphere',805:'Eastern Hemisphere',
    806:'Western Hemisphere',874:'United Kingdom',
    978:'Curly in Europe, Middle East and Africa · Droopy in Americas · Stretchy in Asia-Pacific'
  };
  const routes = {
    Wild:new Set([
      1,4,7,10,13,16,19,21,23,25,27,29,32,35,37,39,41,43,46,48,50,52,54,56,58,60,63,
      66,69,72,74,77,79,81,83,84,86,88,90,92,95,96,98,100,102,104,108,109,111,113,
      114,115,116,118,120,122,123,124,125,126,127,128,129,131,132,133,137,138,140,142,147,
      152,155,158,161,163,165,167,170,176,177,179,183,185,187,190,191,193,194,198,200,
      201,202,203,204,206,207,209,211,213,214,215,216,218,220,222,223,225,226,227,228,
      231,234,241,246,252,255,258,261,263,265,270,273,276,278,280,283,285,287,290,293,
      296,299,300,302,304,307,309,311,312,313,314,315,316,318,320,322,324,325,328,331,
      333,335,336,337,338,339,341,343,345,347,349,351,353,355,357,359,361,363,366,369,370,
      371,374,387,390,393,396,399,401,403,408,410,412,415,417,418,420,422,425,427,431,
      432,434,436,441,443,449,451,453,455,456,459,480,481,482,495,498,501,504,506,507,
      509,511,513,515,517,519,522,524,527,529,531,532,535,538,539,540,543,546,548,550,
      554,556,557,559,561,562,564,566,568,570,572,574,577,580,582,585,587,588,590,592,
      594,595,597,602,605,607,610,613,615,616,618,622,626,631,632,633,650,653,656,659,
      661,667,669,672,676,682,684,686,688,690,692,694,696,698,701,702,703,704,707,708,
      710,712,714,722,725,728,731,734,736,739,741,742,747,751,753,755,759,761,764,765,
      766,767,769,774,775,777,778,779,782,810,813,816,819,821,827,829,831,835,840,843,850,852,856,859,870,874,885,
      906,909,912,915,917,919,921,926,928,931,932,938,940,948,960,971,973,974,996
    ]),
    Raids:new Set([
      3,6,9,25,68,94,115,130,131,143,144,145,146,150,214,243,244,245,248,249,250,
      303,359,377,378,379,380,381,382,383,384,386,387,390,393,403,418,428,443,450,454,
      457,480,481,482,483,484,485,486,487,488,491,495,498,501,507,520,530,532,557,591,
      599,621,627,638,639,640,641,642,643,644,645,646,649,677,716,717,720,744,776,780,
      781,785,786,787,788,793,794,795,796,797,798,799,800,805,806,824,837,854,888,889,894,895,
      899,900,905,962,968,977,978,1012
    ]),
    Eggs:new Set([
      1,4,7,113,131,143,147,172,173,174,175,236,238,239,240,246,298,360,371,374,
      401,406,408,410,433,436,438,439,440,443,446,447,449,453,458,524,540,548,551,
      587,588,595,605,610,616,619,624,627,629,633,636,674,704,714,744,749,757,782,
      845,848,859,876,885,935,942,944,955,957,965,996
    ]),
    Research:new Set([
      1,4,7,25,129,132,133,150,151,251,292,327,385,387,390,393,408,410,418,442,
      492,494,495,498,501,597,647,648,718,719,720,721,771,778,789,802,803,807,808,846,852,877,891,893,924,
      931,940,942,950,969,973
    ])
  };
  const special = {
    132:'Catch disguised wild Pokémon',235:'GO Snapshot photobomb',
    352:'Check PokéStops for a hidden silhouette',479:'Event snapshot photobomb',
    570:'Look for a copy of your buddy',664:'Pin postcards to earn encounters',
    679:'GO Battle League reward',808:'Open a Mystery Box',872:'Event GO Pass',
    884:'Gigantamax Max Battles',890:'GO Pass during Max Finale',946:'Event Incense',
    960:'Look near beach habitats',999:'Use a Coin Bag'
  };
  // Standard costs by target ID from PoGo API. Omit conflicting form requirements.
  const candy = new Map();
  for (const id of [
    11,14,17,266,268,294,520
  ]) candy.set(id,12);
  for (const id of [
    2,5,8,20,25,30,33,35,39,42,44,61,64,67,70,75,82,93,
    106,107,112,113,117,124,125,126,134,135,136,148,153,156,159,162,166,176,
    180,183,184,188,196,197,202,221,233,237,247,253,256,259,271,274,281,288,
    305,315,329,356,364,372,375,388,391,394,397,404,444,470,471,496,499,502,
    507,536,541,544,552,575,578,583,600,603,608,611,634,651,654,657,662,665,
    670,680,700,705,723,726,729,732,737,762,783,790,811,814,817,822,825,838,
    857,860,886,907,910,913,918,922,929,933,958,997
  ]) candy.set(id,25);
  for (const id of [
    12,15,18,22,24,26,28,36,38,40,47,49,51,53,55,57,59,73,
    78,80,85,87,89,91,97,99,101,103,105,110,119,121,122,139,141,143,
    164,168,171,178,185,192,195,205,208,210,212,217,219,224,226,229,232,242,
    262,267,269,277,279,284,286,291,295,297,301,308,310,317,319,323,326,332,
    340,342,344,346,348,354,358,367,368,400,402,409,411,413,414,416,419,421,
    423,426,428,432,435,437,448,450,452,454,457,460,476,505,510,512,514,516,
    518,521,523,525,528,530,533,547,549,555,558,560,563,565,567,569,571,573,
    581,586,591,593,596,598,606,614,620,623,625,628,630,660,673,675,683,685,
    687,689,691,693,695,697,699,713,735,740,743,748,750,752,754,756,758,770,
    820,828,830,832,834,836,844,847,851,853,863,864,865,866,867,869,879,904,
    920,925,927,936,937,939,941,943,945,947,949,952,954,956,961,964,966,970,
    972,975,980,982
  ]) candy.set(id,50);
  for (const id of [
    3,6,9,31,34,45,62,65,68,71,76,94,149,154,157,160,169,181,
    182,186,189,230,248,254,257,260,272,275,282,289,306,330,350,362,365,373,
    376,389,392,395,398,405,407,424,429,430,445,461,462,463,464,465,466,467,
    468,469,472,473,474,475,477,478,497,500,503,508,537,542,545,553,576,579,
    584,601,604,609,612,635,652,655,658,663,666,671,681,706,724,727,730,733,
    738,763,784,791,792,812,815,818,823,826,839,858,861,862,887,901,903,908,
    911,914,923,930,934,959,979,983,998
  ]) candy.set(id,100);
  for (const id of [
    526,534,589,617,709,711,773,804,841,842,892,1011
  ]) candy.set(id,200);
  for (const id of [
    130,321,334,637,715,760,768,809,849,873,1019
  ]) candy.set(id,400);
  const conditions = {
    65:"Free after trade",
    68:"Free after trade",
    76:"Free after trade",
    94:"Free after trade",
    113:"15 km as buddy",
    122:"15 km as buddy",
    182:"Sun Stone",
    185:"15 km as buddy",
    186:"King's Rock",
    192:"Sun Stone",
    196:"10 km as buddy · Daytime",
    197:"10 km as buddy · Nighttime",
    208:"Metal Coat",
    212:"Metal Coat",
    230:"Dragon Scale",
    233:"Upgrade",
    350:"20 km as buddy",
    407:"Sinnoh Stone",
    413:"Female",
    414:"Male",
    416:"Female",
    424:"Sinnoh Stone",
    429:"Sinnoh Stone",
    430:"Sinnoh Stone",
    461:"Sinnoh Stone",
    462:"Magnetic Lure Module",
    463:"Sinnoh Stone",
    464:"Sinnoh Stone",
    465:"Sinnoh Stone",
    466:"Sinnoh Stone",
    467:"Sinnoh Stone",
    468:"Sinnoh Stone",
    469:"Sinnoh Stone",
    470:"Mossy Lure Module",
    471:"Glacial Lure Module",
    472:"Sinnoh Stone",
    473:"Sinnoh Stone",
    474:"Sinnoh Stone",
    475:"Sinnoh Stone · Male",
    476:"Magnetic Lure Module",
    477:"Sinnoh Stone",
    478:"Sinnoh Stone · Female",
    512:"Unova Stone",
    514:"Unova Stone",
    516:"Unova Stone",
    518:"Unova Stone",
    526:"Free after trade",
    528:"1 km as buddy",
    534:"Free after trade",
    547:"Sun Stone",
    549:"Sun Stone",
    573:"Unova Stone",
    589:"Free after trade",
    604:"Unova Stone",
    609:"Unova Stone",
    617:"Free after trade",
    671:"Earn 20 buddy hearts",
    687:"Turn phone upside down",
    695:"Sun Stone",
    697:"Daytime",
    699:"Nighttime",
    706:"Rain or Rainy Lure Module",
    709:"Free after trade",
    711:"Free after trade",
    735:"Daytime",
    738:"Magnetic Lure Module",
    740:"Glacial Lure Module",
    754:"Daytime",
    758:"Female",
    791:"Daytime",
    792:"Nighttime",
    841:"Tart Apple",
    842:"Sweet Apple",
    873:"Nighttime",
    903:"Daytime",
    923:"25 km as buddy",
    1011:"Syrupy Apple"
  };
  function guide(row) {
    const id=row.dex_id;
    const methods=[];
    if (releases.status(id)!=='released') return methods;
    for (const [name,ids] of Object.entries(routes)) if (ids.has(id)) methods.push({name});
    const source=parents[id];
    const from=source ? [forms[id],lookup(source).name].filter(Boolean).join(' ') :
      typeof row.evolve_from==='string' && row.evolve_from.trim();
    if (from) methods.push({name:'Evolution',detail:'From '+from});
    if (special[id]) methods.push({name:'Special',detail:special[id]});
    const area=locations[id] || ([512,514,516].includes(id) && locations[source]);
    if (area) methods.push({name:'Regional',detail:locations[id] || lookup(source).name+' from '+area});
    return methods;
  }
  function missing(entries,method,includeUnrecorded) {
    return entries.filter(row=>!row.caught && (row.status || includeUnrecorded))
      .map(row=>({row,methods:guide(row)}))
      .filter(({methods})=>!method || methods.some(route=>route.name===method));
  }
  function recommendations(entries, collection, registeredOnly) {
    const caught = new Set(collection.filter(row=>row.caught && releases.status(row.dex_id)==='released')
      .map(row=>row.dex_id));
    const plans = [];
    for (const entry of entries) {
      const row = entry.row;
      const id = row.dex_id;
      const source = parents[id];
      const registered = caught.has(source);
      if (registeredOnly && !registered) continue;
      const cost = row.standard_candy ?? candy.get(id);
      const name = source && lookup(source).name;
      const details = [name ? name+(registered ? ' registered' : ' registration unconfirmed') : 'Source unknown'];
      if (cost != null && cost !== '') details.push(cost+' candy');
      if (row.requirement || conditions[id]) details.push(row.requirement || conditions[id]);
      plans.push({...entry,registered,requirements:details.slice(1),summary:details.join(' · ')});
    }
    return plans.sort((a,b)=>Number(b.registered)-Number(a.registered));
  }
  return {guide,missing,recommendations};
})();
if (typeof module !== 'undefined') module.exports=Acquisition;
