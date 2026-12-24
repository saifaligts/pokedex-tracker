// Approximate destination ranges. A country can intersect multiple spawn areas.
// Each group shares a continent, hemisphere(s) and encounter rotation.
const Travel = (() => {
  const acquisition = typeof module !== 'undefined' ? require('./acquisition') : Acquisition;
  const lookup = typeof module !== 'undefined' ? require('./species') : species;
  const releases = typeof module !== 'undefined' ? require('./releases') : Releases;
  const places = [];
  function group(continent, hemispheres, rotation, countries) {
    for (const country of countries.split('|')) places.push({continent,hemispheres,rotation,country});
  }
  group('Africa','NW','emea','Cabo Verde|Gambia|Guinea|Guinea-Bissau|Ivory Coast|Liberia|Mauritania|Senegal|Sierra Leone|Western Sahara');
  group('Africa','NEW','emea','Algeria|Burkina Faso|Ghana|Mali|Morocco|Togo');
  group('Africa','NE','emea','Benin|Cameroon|Central African Republic|Chad|Djibouti|Egypt|Eritrea|Ethiopia|Libya|Niger|Nigeria|South Sudan|Sudan|Tunisia');
  group('Africa','NSE','emea','Democratic Republic of the Congo|Equatorial Guinea|Gabon|Kenya|Republic of the Congo|São Tomé and Príncipe|Somalia|Uganda');
  group('Africa','SE','emea','Angola|Botswana|Burundi|Comoros|Eswatini|Lesotho|Madagascar|Malawi|Mauritius|Mozambique|Namibia|Rwanda|Seychelles|South Africa|Tanzania|Zambia|Zimbabwe');
  group('Asia','NE','emea','Bahrain|India|Iraq|Israel|Jordan|Kuwait|Lebanon|Oman|Palestine|Qatar|Saudi Arabia|Syria|Turkey|United Arab Emirates|Yemen');
  group('Asia','NE','pacific','Afghanistan|Armenia|Azerbaijan|Bangladesh|Bhutan|Brunei|Cambodia|China|Georgia|Hong Kong|Iran|Japan|Kazakhstan|Kyrgyzstan|Laos|Macao|Malaysia|Mongolia|Myanmar|Nepal|North Korea|Pakistan|Philippines|Singapore|South Korea|Sri Lanka|Taiwan|Tajikistan|Thailand|Turkmenistan|Uzbekistan|Vietnam');
  group('Asia','NSE','pacific','Indonesia|Maldives');
  group('Asia','SE','pacific','Timor-Leste');
  group('Europe','NW','emea','Iceland|Ireland|Portugal');
  group('Europe','NEW','emea','France|Russia|Spain|United Kingdom');
  group('Europe','NE','emea','Albania|Andorra|Austria|Belarus|Belgium|Bosnia and Herzegovina|Bulgaria|Croatia|Cyprus|Czechia|Denmark|Estonia|Finland|Germany|Greece|Hungary|Italy|Kosovo|Latvia|Liechtenstein|Lithuania|Luxembourg|Malta|Moldova|Monaco|Montenegro|Netherlands|North Macedonia|Norway|Poland|Romania|San Marino|Serbia|Slovakia|Slovenia|Sweden|Switzerland|Ukraine|Vatican City');
  group('North America','NW','americas','Antigua and Barbuda|Bahamas|Barbados|Belize|Canada|Costa Rica|Cuba|Dominica|Dominican Republic|El Salvador|Grenada|Greenland|Guatemala|Haiti|Honduras|Jamaica|Mexico|Nicaragua|Panama|Puerto Rico|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Trinidad and Tobago|United States');
  group('South America','NW','americas','Guyana|Suriname|Venezuela|French Guiana');
  group('South America','NSW','americas','Brazil|Colombia|Ecuador');
  group('South America','SW','americas','Argentina|Bolivia|Chile|Paraguay|Peru|Uruguay');
  group('Oceania','NE','pacific','Marshall Islands|Micronesia|Palau');
  group('Oceania','NSEW','pacific','Kiribati');
  group('Oceania','SE','pacific','Australia|Nauru|New Caledonia|New Zealand|Papua New Guinea|Solomon Islands|Tuvalu|Vanuatu');
  group('Oceania','SEW','pacific','Fiji');
  group('Oceania','SW','pacific','Samoa|Tonga|French Polynesia');
  places.sort((a,b)=>a.country.localeCompare(b.country));
  const continents = [...new Set(places.map(place=>place.continent))].sort();
  const countries = continent=>places.filter(p=>!continent || p.continent===continent).map(p=>p.country);

  // Match a destination by country, continent, rotation or hemisphere.
  const coastalAfrica = new Set('Angola|Benin|Cameroon|Cabo Verde|Comoros|Democratic Republic of the Congo|Djibouti|Equatorial Guinea|Eritrea|Gabon|Gambia|Ghana|Guinea|Guinea-Bissau|Ivory Coast|Kenya|Liberia|Madagascar|Mauritania|Mauritius|Morocco|Mozambique|Namibia|Nigeria|Republic of the Congo|São Tomé and Príncipe|Senegal|Seychelles|Sierra Leone|Somalia|South Africa|Sudan|Tanzania|Togo|Western Sahara'.split('|'));
  const ranges = [];
  function add(ids, areas, form='') {
    ranges.push({ids,areas:areas.split('|'),form});
  }
  add([83],'Japan|South Korea|Taiwan|Hong Kong');
  add([115],'Australia');
  add([122,439],'Europe');
  add([128],'United States|Canada|Mexico','Kanto');
  add([128],'E','Paldean Blaze');
  add([128],'W','Paldean Aqua');
  add([128],'Spain|Portugal','Paldean Combat');
  add([214],'South America|United States|Mexico|Belize|Costa Rica|El Salvador|Guatemala|Honduras|Nicaragua|Panama');
  add([222],'Australia|United States|Mexico|Brazil|Colombia|Venezuela|Guyana|Suriname|French Guiana|Ecuador|Peru|Chile|India|Sri Lanka|Maldives|Japan|Taiwan|Hong Kong|China|Macao|Bangladesh|Myanmar|Thailand|Malaysia|Singapore|Indonesia|Vietnam|Cambodia|Philippines|Brunei|Timor-Leste|Pakistan|Egypt|Saudi Arabia|United Arab Emirates|Oman|Yemen|Bahrain|Qatar|Kuwait|OceaniaIslands|tropicalAfrica|centralAmerica');
  add([313,335,539,631],'Europe|Asia|Oceania');
  add([314,336,538,632],'North America|South America|Africa');
  add([324],'India|Pakistan|Bangladesh|Nepal|Sri Lanka|Myanmar|Thailand|Laos|Vietnam|Cambodia|Malaysia|Singapore|Indonesia');
  add([337,806],'W');
  add([338,805],'E');
  add([357],'Africa|Spain|Malta|Israel|Lebanon|Jordan|Palestine');
  add([369],'New Zealand|Fiji|New Caledonia');
  add([417],'United States|Canada|Russia');
  add([422,423],'W','West Sea');
  add([422,423],'E','East Sea');
  add([441,797],'S');
  add([455,626,764],'United States');
  add([480,511,512,796],'pacific');
  add([481,513,514,795],'emea');
  add([482,515,516,794],'americas');
  add([550],'W','Blue stripe');
  add([550],'E','Red stripe');
  add([556],'South America|centralAmerica');
  add([561],'Egypt|Greece');
  add([669,670,671],'pacific|India','Blue flower');
  add([669,670,671],'emeaForms','Red flower');
  add([669,670,671],'americas','Yellow flower');
  add([701],'Mexico|United States');
  add([707],'France|United Kingdom|Luxembourg|Belgium|Germany|Switzerland|Italy|Spain|Monaco|Andorra');
  add([774],'N','Red during meteor showers');
  add([774],'S','Blue during meteor showers');
  add([798],'N');
  add([874],'United Kingdom');
  add([931],'E','Green plumage');
  add([931],'W','Blue plumage');
  add([978],'emeaForms','Curly');
  add([978],'americas','Droopy');
  add([978],'pacific|India','Stretchy');

  const exceptions = {
    128:'Kanto in parts of North America · Combat in Iberia · Blaze east · Aqua west',
    422:'West Sea in the west · East Sea in the east',
    423:'Evolve the matching Shellos form',
    550:'Blue stripe in the west · Red stripe in the east',
    669:'Blue in Asia-Pacific · Red in Europe, Middle East and Africa · Yellow in the Americas',
    670:'Evolve the matching Flabébé form',671:'Evolve the matching Floette form',
    774:'Red in the north · Blue in the south',931:'Green in the east · Blue in the west'
  };
  const evolutionIds = new Set([122,423,512,514,516,670,671]);
  function plan(rows,continent='',country='') {
    const areas = new Set();
    for (const place of places) {
      if ((continent && place.continent!==continent) || (country && place.country!==country)) continue;
      areas.add(place.country);
      areas.add(place.continent);
      areas.add(place.rotation);
      for (const half of place.hemispheres) areas.add(half);
      if (place.continent==='Oceania' && place.country!=='New Zealand') areas.add('OceaniaIslands');
      if (place.continent==='North America' && !['Canada','Greenland'].includes(place.country)) areas.add('centralAmerica');
      if (place.continent==='Africa' && coastalAfrica.has(place.country)) areas.add('tropicalAfrica');
      if (place.country!=='India' && place.rotation==='emea') areas.add('emeaForms');
    }
    const matches = new Map();
    for (const range of ranges) {
      if (!range.areas.some(area=>areas.has(area))) continue;
      for (const id of range.ids) {
        if (releases.status(id)!=='released') continue;
        if (!matches.has(id)) matches.set(id,[]);
        if (range.form) matches.get(id).push(range.form);
      }
    }
    const saved = new Map(rows.map(row=>[row.dex_id,row]));
    const results = [];
    for (const [id,forms] of matches) {
      const row=saved.get(id) || lookup(id);
      const status=row.caught ? 'Caught' : saved.has(id) ? 'Missing' : 'Unrecorded';
      const routes=acquisition.guide(row);
      const region=exceptions[id] || routes.find(route=>route.name==='Regional')?.detail;
      const methods=routes.filter(route=>['Wild','Eggs','Raids'].includes(route.name)).map(route=>route.name);
      let evolution='';
      if (evolutionIds.has(id)) {
        const from=routes.find(route=>route.name==='Evolution').detail;
        const [advice]=acquisition.recommendations([{row}],rows,false);
        const registration = advice.registered ? 'registered' : 'registration unconfirmed';
        evolution=[from+' ('+registration+')',...advice.requirements].join(' · ');
      }
      results.push({id,name:lookup(id).name,status,region,forms,methods,evolution});
    }
    return results.sort((a,b)=>a.id-b.id);
  }
  return {continents,countries,plan};
})();
if (typeof module !== 'undefined') module.exports=Travel;
